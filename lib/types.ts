export type Size = "S" | "M" | "L" | "XL";

export type LockerKind =
  | "office"
  | "hostel"
  | "metro"
  | "cafe"
  | "station"
  | "apartment";

export interface Locker {
  id: string;
  name: string;
  area: string;
  kind: LockerKind;
  walkTime: string;
  hours: string;
}

export type CompartmentStatus =
  | "free"
  | "reserved"
  | "occupied_return"
  | "occupied_delivery"
  | "opened";

export interface Compartment {
  id: string;
  lockerId: string;
  /** Short code shown on the physical door, e.g. "M-04". Unique within its locker. */
  code: string;
  size: Size;
  status: CompartmentStatus;
  orderId: string | null;
}

export type OrderFlow = "DELIVERY" | "RETURN";

export type OrderStatus =
  | "RESERVED_AT_CHECKOUT"
  | "OUT_FOR_DELIVERY"
  | "READY_FOR_PICKUP"
  | "COLLECTED_BY_CUSTOMER"
  | "EXPIRED_RETURNED_TO_HUB"
  | "AWAITING_PICKUP"
  | "RETURN_RESCUE_NEEDED"
  | "RETURN_DROP_RESERVED"
  | "RETURN_DEPOSITED"
  | "RETURN_PICKUP_DISPATCHED"
  | "REFUND_INITIATED";

export interface TimelineEntry {
  time: string; // ISO timestamp
  label: string;
  actor: string;
  alert?: boolean;
}

export interface ParcelProof {
  compartmentId: string;
  timestampLabel: string;
  hash: string;
}

export interface Order {
  id: string;
  awb: string;
  marketplace: string;
  item: string;
  price: number;
  flow: OrderFlow;
  status: OrderStatus;
  lockerId: string | null;
  lockerName: string | null;
  size: Size;
  compartmentId: string | null;
  failedAttempts: number;
  failureReason: string | null;
  /** Customer credential. NULL until the correct lifecycle moment (see engine rules). */
  customerPin: string | null;
  customerQr: string | null;
  /** Courier credential. Separate from the customer's — never shared with the customer. */
  courierPin: string | null;
  courierQr: string | null;
  expiresAt: string | null;
  refundStatus: string | null;
  returnPhotoProof?: ParcelProof | null;
  timeline: TimelineEntry[];
}

export type ReservationKind =
  | "CAPACITY_HOLD"
  | "CUSTOMER_DROP"
  | "COURIER_DEPOSIT"
  | "CUSTOMER_PICKUP"
  | "COURIER_COLLECT";

export interface Reservation {
  id: string;
  orderId: string;
  lockerId: string;
  compartmentId: string;
  kind: ReservationKind;
  qrToken: string | null;
  pin: string | null;
  expiresAt: string;
  used: boolean;
}

export interface EventLog {
  id: string;
  type: string;
  actorRole: string;
  timestamp: string; // ISO timestamp
  lockerId: string | null;
  compartmentId: string | null;
  orderId: string | null;
  note: string;
}

export interface AppState {
  lockers: Locker[];
  compartments: Compartment[];
  orders: Order[];
  reservations: Reservation[];
  events: EventLog[];
}

export interface EngineResult {
  state: AppState;
  reservation: Reservation | null;
  error: string | null;
}
