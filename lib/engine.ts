import type {
  AppState,
  EngineResult,
  EventLog,
  Order,
  ParcelProof,
  Reservation,
  Size,
} from "./types";

const SIZE_RANK: Record<Size, number> = { S: 0, M: 1, L: 2, XL: 3 };

function clone(state: AppState): AppState {
  return structuredClone(state);
}

function nowIso(): string {
  return new Date().toISOString();
}

function hoursFromNow(h: number): string {
  return new Date(Date.now() + h * 3600000).toISOString();
}

export function generatePin(seed: string): string {
  const input = `${seed}-${Date.now()}-${Math.random()}`;
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = (h * 33) ^ input.charCodeAt(i);
  }
  const num = Math.abs(h) % 900000 + 100000;
  return String(num);
}

function pushEvent(
  state: AppState,
  e: Omit<EventLog, "id" | "timestamp"> & { timestamp?: string },
) {
  state.events.unshift({
    ...e,
    id: `EVT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`,
    timestamp: e.timestamp ?? nowIso(),
  });
}

function findOrder(state: AppState, orderId: string): Order | undefined {
  return state.orders.find((o) => o.id === orderId);
}

function lockerName(state: AppState, lockerId: string): string {
  return state.lockers.find((l) => l.id === lockerId)?.name ?? lockerId;
}

/**
 * Reserve a fitting compartment at one locker.
 * - RETURN orders: mints the customer's single-use DROP pin/QR now (4h hold).
 * - DELIVERY orders: records capacity + compartment assignment, but mints NO customer
 *   credential (JIT security: customer PIN appears only after courier door-close).
 */
export function reserveCompartment(
  input: AppState,
  orderId: string,
  lockerId: string,
  size: Size,
): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };

  // Changing your mind: release this order's previous hold before allocating a new one.
  if (order.compartmentId) {
    const prev = state.compartments.find((c) => c.id === order.compartmentId);
    if (prev && prev.status === "reserved" && prev.orderId === orderId) {
      prev.status = "free";
      prev.orderId = null;
    }
    order.compartmentId = null;
  }

  const free = state.compartments
    .filter(
      (c) =>
        c.lockerId === lockerId &&
        c.status === "free" &&
        SIZE_RANK[c.size] >= SIZE_RANK[size],
    )
    .sort((a, b) => SIZE_RANK[a.size] - SIZE_RANK[b.size]);

  const comp = free[0];
  if (!comp) {
    return {
      state: input,
      reservation: null,
      error: `No ${size} (or larger) compartment is free at ${lockerName(state, lockerId)} right now. Try another locker.`,
    };
  }

  const isReturn = order.flow === "RETURN";
  const expiresAt = hoursFromNow(isReturn ? 4 : 48);
  comp.status = "reserved";
  comp.orderId = orderId;
  order.lockerId = lockerId;
  order.lockerName = lockerName(state, lockerId);
  order.size = size;
  order.compartmentId = comp.id;
  order.expiresAt = expiresAt;

  let reservation: Reservation;
  if (isReturn) {
    const pin = generatePin(`DROP-${orderId}-${comp.id}`);
    const qr = `BZ-DROP-${comp.code}-${pin}`;
    order.status = "RETURN_DROP_RESERVED";
    order.customerPin = pin;
    order.customerQr = qr;
    reservation = {
      id: `RES-${Date.now().toString().slice(-6)}`,
      orderId,
      lockerId,
      compartmentId: comp.id,
      kind: "CUSTOMER_DROP",
      qrToken: qr,
      pin,
      expiresAt,
      used: false,
    };
    order.timeline.push({
      time: nowIso(),
      label: `Rescued/hold placed: compartment ${comp.code} held for 4h at ${order.lockerName}. Drop-off PIN issued.`,
      actor: "Customer",
    });
    pushEvent(state, {
      type: "RETURN_DROP_RESERVED",
      actorRole: "Customer",
      lockerId,
      compartmentId: comp.id,
      orderId,
      note: `Compartment ${comp.code} held for 4h. Customer drop-off PIN issued (single-use).`,
    });
  } else {
    order.status = "RESERVED_AT_CHECKOUT";
    order.customerPin = null;
    order.customerQr = null;
    order.courierPin = null;
    order.courierQr = null;
    reservation = {
      id: `RES-${Date.now().toString().slice(-6)}`,
      orderId,
      lockerId,
      compartmentId: comp.id,
      kind: "CAPACITY_HOLD",
      qrToken: null,
      pin: null,
      expiresAt,
      used: false,
    };
    order.timeline.push({
      time: nowIso(),
      label: `Capacity held: compartment ${comp.code} reserved at ${order.lockerName}. No PIN minted until dispatch.`,
      actor: "Customer",
    });
    pushEvent(state, {
      type: "CAPACITY_RESERVED",
      actorRole: "Customer",
      lockerId,
      compartmentId: comp.id,
      orderId,
      note: `Size ${size} capacity held (${comp.code}). Security rule: customer PIN NOT generated yet.`,
    });
  }

  state.reservations.unshift(reservation);
  return { state, reservation, error: null };
}

/** Flow A dispatch: assign/keep compartment, mint the COURIER deposit code only. */
export function dispatchDelivery(input: AppState, orderId: string): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };
  if (order.status !== "RESERVED_AT_CHECKOUT") {
    return { state: input, reservation: null, error: "Order is not awaiting dispatch." };
  }
  if (!order.lockerId) {
    return { state: input, reservation: null, error: "No locker selected for this order." };
  }

  // JIT assignment: checkout held capacity only; pick the exact fitting compartment now.
  if (!order.compartmentId) {
    const fit = state.compartments
      .filter(
        (c) =>
          c.lockerId === order.lockerId &&
          c.status === "free" &&
          SIZE_RANK[c.size] >= SIZE_RANK[order.size],
      )
      .sort((a, b) => SIZE_RANK[a.size] - SIZE_RANK[b.size])[0];
    if (!fit) {
      return { state: input, reservation: null, error: `No ${order.size} (or larger) compartment is free at ${lockerName(state, order.lockerId)}.` };
    }
    fit.status = "reserved";
    fit.orderId = orderId;
    order.compartmentId = fit.id;
  }

  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  if (!comp) return { state: input, reservation: null, error: "Assigned compartment is missing." };

  const pin = generatePin(`COURIER-${orderId}-${comp.id}`);
  const qr = `BZ-COUR-${comp.code}-${pin}`;
  order.status = "OUT_FOR_DELIVERY";
  order.courierPin = pin;
  order.courierQr = qr;
  order.customerPin = null; // JIT rule: still null until door-close
  order.customerQr = null;
  order.timeline.push({
    time: nowIso(),
    label: `Out for delivery: compartment ${comp.code} assigned. Single-use courier deposit code issued.`,
    actor: "System",
  });
  pushEvent(state, {
    type: "COURIER_CODE_MINTED",
    actorRole: "System",
    lockerId: order.lockerId,
    compartmentId: comp.id,
    orderId,
    note: `Dispatch locked ${comp.code} to ${order.awb}. Courier token minted; customer PIN remains null.`,
  });

  const reservation: Reservation = {
    id: `RES-${Date.now().toString().slice(-6)}`,
    orderId,
    lockerId: order.lockerId,
    compartmentId: comp.id,
    kind: "COURIER_DEPOSIT",
    qrToken: qr,
    pin,
    expiresAt: hoursFromNow(12),
    used: false,
  };
  state.reservations.unshift(reservation);
  return { state, reservation, error: null };
}

/** Courier deposits a delivery parcel and closes the door -> mint CUSTOMER pickup code. */
export function depositDelivery(input: AppState, orderId: string): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };
  if (order.status !== "OUT_FOR_DELIVERY" || !order.compartmentId) {
    return { state: input, reservation: null, error: "Order is not out for delivery to a locker." };
  }

  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  if (!comp) return { state: input, reservation: null, error: "Compartment missing." };

  const pin = generatePin(`CUST-${orderId}-${comp.id}`);
  const qr = `BZ-CUST-${comp.code}-${pin}`;
  const expiresAt = hoursFromNow(48);

  comp.status = "occupied_delivery";
  order.status = "READY_FOR_PICKUP";
  order.courierPin = null; // burned
  order.courierQr = null;
  order.customerPin = pin;
  order.customerQr = qr;
  order.expiresAt = expiresAt;
  order.timeline.push({
    time: nowIso(),
    label: `Courier deposited parcel in ${comp.code}. Door sensor confirmed SHUT — customer pickup PIN minted.`,
    actor: "Kiosk Sensor",
  });
  pushEvent(state, {
    type: "DOOR_CLOSED_DELIVERY",
    actorRole: "Kiosk Sensor",
    lockerId: order.lockerId,
    compartmentId: comp.id,
    orderId,
    note: `Door ${comp.code} closed -> occupied_delivery. Courier token burned; fresh customer PIN minted (48h).`,
  });

  state.reservations = state.reservations.map((r) =>
    r.orderId === orderId && r.kind === "COURIER_DEPOSIT" ? { ...r, used: true } : r,
  );
  const reservation: Reservation = {
    id: `RES-${Date.now().toString().slice(-6)}`,
    orderId,
    lockerId: order.lockerId ?? "",
    compartmentId: comp.id,
    kind: "CUSTOMER_PICKUP",
    qrToken: qr,
    pin,
    expiresAt,
    used: false,
  };
  state.reservations.unshift(reservation);
  return { state, reservation, error: null };
}

/** Customer collects a delivered parcel. */
export function collectDelivery(input: AppState, orderId: string): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };
  if (order.status !== "READY_FOR_PICKUP" || !order.compartmentId) {
    return { state: input, reservation: null, error: "No parcel is waiting for pickup in a locker." };
  }
  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  if (comp) {
    comp.status = "free";
    comp.orderId = null;
  }
  order.status = "COLLECTED_BY_CUSTOMER";
  order.customerPin = null;
  order.customerQr = null;
  order.expiresAt = null;
  order.timeline.push({
    time: nowIso(),
    label: `Parcel collected by customer from ${comp?.code ?? "locker"}. Compartment freed.`,
    actor: "Customer",
  });
  pushEvent(state, {
    type: "COLLECTED_BY_CUSTOMER",
    actorRole: "Customer",
    lockerId: order.lockerId,
    compartmentId: comp?.id ?? null,
    orderId,
    note: `Customer collected from ${comp?.code ?? "compartment"}. Single-use PIN burned; compartment FREE.`,
  });
  state.reservations = state.reservations.map((r) =>
    r.orderId === orderId && r.kind === "CUSTOMER_PICKUP" ? { ...r, used: true } : r,
  );
  return { state, reservation: null, error: null };
}

/** Customer deposits a return parcel (checklist must be fully ticked). */
export function depositReturn(
  input: AppState,
  orderId: string,
  checklist: boolean[],
  photoProof?: ParcelProof | null,
): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };
  if (order.status !== "RETURN_DROP_RESERVED" || !order.compartmentId) {
    return { state: input, reservation: null, error: "No return drop-off is reserved for this order." };
  }
  if (!checklist.every(Boolean)) {
    return { state: input, reservation: null, error: "Tick every seal/condition check before depositing." };
  }
  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  if (!comp) return { state: input, reservation: null, error: "Compartment missing." };

  const timeLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  comp.status = "occupied_return";
  order.status = "RETURN_DEPOSITED";
  order.customerPin = null; // drop credential burned on deposit
  order.customerQr = null;
  order.expiresAt = null;
  order.returnPhotoProof = photoProof ?? null;
  order.refundStatus = `Refund clock started at ${timeLabel} • Awaiting evening courier pickup${photoProof ? ` • Photo proof #${photoProof.hash.slice(0, 8)}` : ""}`;
  order.timeline.push({
    time: nowIso(),
    label: `RETURN DEPOSITED ${timeLabel} in ${comp.code} with seal checklist. Refund clock started!`,
    actor: "Customer",
  });
  pushEvent(state, {
    type: "RETURN_DEPOSITED",
    actorRole: "Customer",
    lockerId: order.lockerId,
    compartmentId: comp.id,
    orderId,
    note: `Customer sealed return in ${comp.code} -> occupied_return. Refund clock started.`,
  });
  state.reservations = state.reservations.map((r) =>
    r.orderId === orderId && r.kind === "CUSTOMER_DROP" ? { ...r, used: true } : r,
  );
  return { state, reservation: null, error: null };
}

/** Evening dispatch: mint a SEPARATE courier collection code for a deposited return. */
export function dispatchReturnPickup(input: AppState, orderId: string): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };
  if (order.status !== "RETURN_DEPOSITED" || !order.compartmentId) {
    return { state: input, reservation: null, error: "No deposited return is waiting for courier pickup." };
  }
  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  if (!comp) return { state: input, reservation: null, error: "Compartment missing." };

  const pin = generatePin(`COLLECT-${orderId}-${comp.id}`);
  const qr = `BZ-COLL-${comp.code}-${pin}`;
  order.status = "RETURN_PICKUP_DISPATCHED";
  order.courierPin = pin;
  order.courierQr = qr;
  order.timeline.push({
    time: nowIso(),
    label: `Evening pickup dispatched for ${comp.code}. Separate courier collection code minted.`,
    actor: "System",
  });
  pushEvent(state, {
    type: "COURIER_COLLECT_MINTED",
    actorRole: "System",
    lockerId: order.lockerId,
    compartmentId: comp.id,
    orderId,
    note: `Single-use courier collection code minted for ${comp.code} (never shared with customer).`,
  });

  const reservation: Reservation = {
    id: `RES-${Date.now().toString().slice(-6)}`,
    orderId,
    lockerId: order.lockerId ?? "",
    compartmentId: comp.id,
    kind: "COURIER_COLLECT",
    qrToken: qr,
    pin,
    expiresAt: hoursFromNow(12),
    used: false,
  };
  state.reservations.unshift(reservation);
  return { state, reservation, error: null };
}

/** Courier collects a deposited return + QC pass -> refund initiated, compartment freed. */
export function courierPickup(input: AppState, orderOrCompartmentId: string): EngineResult {
  const state = clone(input);
  const order =
    findOrder(state, orderOrCompartmentId) ??
    state.orders.find((o) => o.compartmentId === orderOrCompartmentId);
  if (!order) return { state: input, reservation: null, error: "Return order not found." };
  if (order.status !== "RETURN_PICKUP_DISPATCHED" || !order.compartmentId) {
    return { state: input, reservation: null, error: "Courier collection has not been dispatched for this return." };
  }
  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  if (comp) {
    comp.status = "free";
    comp.orderId = null;
  }
  order.status = "REFUND_INITIATED";
  order.courierPin = null;
  order.courierQr = null;
  order.refundStatus = "REFUND INITIATED • Crediting to original payment method";
  order.timeline.push({
    time: nowIso(),
    label: `Courier collected return from ${comp?.code ?? "locker"} and passed QC — REFUND INITIATED.`,
    actor: "Courier",
  });
  pushEvent(state, {
    type: "REFUND_INITIATED",
    actorRole: "Courier",
    lockerId: order.lockerId,
    compartmentId: comp?.id ?? null,
    orderId: order.id,
    note: `Courier QC passed and collected from ${comp?.code ?? "compartment"} -> FREE. Refund initiated.`,
  });
  state.reservations = state.reservations.map((r) =>
    r.orderId === order.id && r.kind === "COURIER_COLLECT" ? { ...r, used: true } : r,
  );
  return { state, reservation: null, error: null };
}

/** Validate a typed/scanned code against the order whose current status expects it. */
export function openByCode(
  state: AppState,
  code: string,
): { ok: boolean; orderId: string | null; compartmentId: string | null; role: string | null; error: string | null } {
  const clean = code.trim();
  if (!clean) return { ok: false, orderId: null, compartmentId: null, role: null, error: "Enter a code first." };

  for (const order of state.orders) {
    const activeCustomerCode =
      (order.status === "READY_FOR_PICKUP" || order.status === "RETURN_DROP_RESERVED") &&
      order.customerPin === clean;
    const activeCourierCode =
      ((order.status === "OUT_FOR_DELIVERY" || order.status === "RETURN_PICKUP_DISPATCHED") &&
        order.courierPin === clean);

    if (order.expiresAt && (activeCustomerCode || activeCourierCode)) {
      if (new Date(order.expiresAt).getTime() < Date.now()) {
        return { ok: false, orderId: order.id, compartmentId: order.compartmentId, role: null, error: "This code has expired. Reserve again or ask ops for help." };
      }
    }
    if (activeCourierCode) {
      return {
        ok: true,
        orderId: order.id,
        compartmentId: order.compartmentId,
        role: order.status === "OUT_FOR_DELIVERY" ? "COURIER_DEPOSIT" : "COURIER_RETURN_COLLECT",
        error: null,
      };
    }
    if (activeCustomerCode) {
      return {
        ok: true,
        orderId: order.id,
        compartmentId: order.compartmentId,
        role: order.status === "READY_FOR_PICKUP" ? "CUSTOMER_PICKUP" : "CUSTOMER_RETURN_DROP",
        error: null,
      };
    }
  }
  return { ok: false, orderId: null, compartmentId: null, role: null, error: "Invalid, expired, or already-used code." };
}

/** Free expired holds: return drops fall back to rescue-needed; deliveries return to hub. */
export function expireReservations(input: AppState, now: Date = new Date()): AppState {
  const state = clone(input);
  const nowMs = now.getTime();
  let changed = false;

  for (const order of state.orders) {
    if (!order.expiresAt || new Date(order.expiresAt).getTime() >= nowMs) continue;

    if (order.status === "RETURN_DROP_RESERVED" && order.compartmentId) {
      const comp = state.compartments.find((c) => c.id === order.compartmentId);
      if (comp) { comp.status = "free"; comp.orderId = null; }
      order.status = "RETURN_RESCUE_NEEDED";
      order.failedAttempts += 1;
      order.customerPin = null;
      order.customerQr = null;
      order.expiresAt = null;
      const missed = order.compartmentId;
      order.compartmentId = null;
      order.timeline.push({ time: nowIso(), label: "4h drop-off hold expired — compartment released. Rescue again anytime.", actor: "System", alert: true });
      pushEvent(state, { type: "RESERVATION_EXPIRED", actorRole: "System", lockerId: order.lockerId, compartmentId: missed, orderId: order.id, note: "Return hold expired; compartment freed and order returned to rescue-needed." });
      changed = true;
    }

    if (order.status === "READY_FOR_PICKUP" && order.compartmentId) {
      const comp = state.compartments.find((c) => c.id === order.compartmentId);
      if (comp) { comp.status = "free"; comp.orderId = null; }
      order.status = "EXPIRED_RETURNED_TO_HUB";
      order.customerPin = null;
      order.customerQr = null;
      order.expiresAt = null;
      const missed = order.compartmentId;
      order.compartmentId = null;
      order.timeline.push({ time: nowIso(), label: "48h pickup window elapsed — PIN revoked, parcel flagged for hub return.", actor: "System", alert: true });
      pushEvent(state, { type: "RESERVATION_EXPIRED", actorRole: "System", lockerId: order.lockerId, compartmentId: missed, orderId: order.id, note: "48h pickup window expired; PIN invalidated and compartment freed." });
      changed = true;
    }
  }

  if (changed) {
    state.reservations = state.reservations.map((r) =>
      !r.used && new Date(r.expiresAt).getTime() < nowMs ? { ...r, used: true } : r,
    );
  }
  return state;
}

/** Demo helper (Prompt 8): simulate one more failed doorstep attempt on a return. */
export function failDoorstepPickup(input: AppState, orderId: string): EngineResult {
  const state = clone(input);
  const order = findOrder(state, orderId);
  if (!order) return { state: input, reservation: null, error: "Order not found." };
  order.failedAttempts += 1;
  order.status = "RETURN_RESCUE_NEEDED";
  order.failureReason = `Doorstep pickup attempt ${order.failedAttempts} failed — simulated for demo`;
  order.timeline.push({
    time: nowIso(),
    label: `Doorstep attempt ${order.failedAttempts} failed (simulated). Locker rescue offered immediately.`,
    actor: "Courier",
    alert: true,
  });
  pushEvent(state, {
    type: "DOORSTEP_FAILED_RESCUE",
    actorRole: "Courier",
    lockerId: order.lockerId,
    compartmentId: null,
    orderId,
    note: `Simulated failed attempt ${order.failedAttempts}. Rescue banner activated before attempt-cap damage.`,
  });
  return { state, reservation: null, error: null };
}
