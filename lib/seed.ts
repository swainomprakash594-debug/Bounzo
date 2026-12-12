import type { AppState, Compartment, Locker, Size } from "./types";

const LOCKER_DEFS: Omit<Locker, "id">[] = [
  {
    name: "Infocity Tech Park Gate 2",
    area: "Patia IT Corridor",
    kind: "office",
    walkTime: "2 min walk from Gate 2",
    hours: "24/7 Open • Security Gate",
  },
  {
    name: "KIIT Square Metro Station",
    area: "Concourse Level B",
    kind: "metro",
    walkTime: "On daily metro route",
    hours: "24/7 Open • Commute Hub",
  },
  {
    name: "Patia Hostel Hub (KP-7)",
    area: "Student Residential Block",
    kind: "hostel",
    walkTime: "50m from Hostel Gate",
    hours: "24/7 Open • Warden Lobby",
  },
  {
    name: "Esplanade Cafe Plaza",
    area: "Rasulgarh / Highway",
    kind: "cafe",
    walkTime: "Parking & Cafe entrance",
    hours: "24/7 Open • Covered Bay",
  },
  {
    name: "Bhubaneswar Railway Station Exit",
    area: "Platform 1 Concourse",
    kind: "station",
    walkTime: "Exit gate side",
    hours: "24/7 Open • Station Premises",
  },
  {
    name: "Saheed Nagar Apartment Lobby",
    area: "Residential Society",
    kind: "apartment",
    walkTime: "Inside society gate",
    hours: "24/7 Open • Residents + Guests",
  },
];

const LOCKER_IDS = [
  "LOC-INFOCITY",
  "LOC-KIIT",
  "LOC-HOSTEL",
  "LOC-ESPLANADE",
  "LOC-RAILWAY",
  "LOC-APARTMENT",
];

const COMPARTMENT_PLAN: { size: Size; count: number }[] = [
  { size: "S", count: 2 },
  { size: "M", count: 3 },
  { size: "L", count: 2 },
  { size: "XL", count: 1 },
]; // 8 compartments per locker

function buildCompartments(): Compartment[] {
  const all: Compartment[] = [];
  LOCKER_IDS.forEach((lockerId) => {
    const counters: Record<Size, number> = { S: 0, M: 0, L: 0, XL: 0 };
    COMPARTMENT_PLAN.forEach(({ size, count }) => {
      for (let i = 0; i < count; i++) {
        counters[size] += 1;
        const code = `${size}-${String(counters[size]).padStart(2, "0")}`;
        all.push({
          id: `${lockerId}-${code}`,
          lockerId,
          code,
          size,
          status: "free",
          orderId: null,
        });
      }
    });
  });
  return all;
}

export function seedState(): AppState {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60000).toISOString();
  const hoursAhead = (h: number) => new Date(now + h * 3600000).toISOString();

  const lockers: Locker[] = LOCKER_DEFS.map((def, i) => ({
    ...def,
    id: LOCKER_IDS[i],
  }));

  const compartments = buildCompartments();
  const setCompartment = (
    lockerId: string,
    code: string,
    patch: Partial<Compartment>,
  ) => {
    const c = compartments.find(
      (x) => x.lockerId === lockerId && x.code === code,
    );
    if (c) Object.assign(c, patch);
  };

  // Seed occupancy: one delivery parcel waiting, one return already deposited.
  setCompartment("LOC-INFOCITY", "S-01", {
    status: "occupied_delivery",
    orderId: "ORD-AMZ-4091",
  });
  setCompartment("LOC-HOSTEL", "M-01", {
    status: "occupied_return",
    orderId: "ORD-FKT-6104",
  });

  return {
    lockers,
    compartments,
    reservations: [],
    orders: [
      {
        id: "ORD-MYN-9021",
        awb: "MYN-RTN-9021",
        marketplace: "Myntra",
        item: "Zara Structured Trench Coat (Size M)",
        price: 4590,
        flow: "RETURN",
        status: "RETURN_RESCUE_NEEDED",
        lockerId: "LOC-INFOCITY",
        lockerName: "Infocity Tech Park Gate 2",
        size: "M",
        compartmentId: null,
        failedAttempts: 1,
        failureReason:
          'Doorstep pickup attempt 1 failed — agent no-show ("customer unavailable")',
        customerPin: null,
        customerQr: null,
        courierPin: null,
        courierQr: null,
        expiresAt: null,
        refundStatus: null,
        timeline: [
          { time: minsAgo(140), label: "Return approved on Myntra", actor: "Seller" },
          {
            time: minsAgo(22),
            label: "Attempt 1 doorstep pickup failed (agent no-show)",
            actor: "Courier",
            alert: true,
          },
        ],
      },
      {
        id: "ORD-AMZ-7718",
        awb: "AMZ-RTN-7718",
        marketplace: "Amazon.in",
        item: "Sony WH-CH720N Wireless Headphones",
        price: 8990,
        flow: "RETURN",
        status: "RETURN_RESCUE_NEEDED",
        lockerId: null,
        lockerName: null,
        size: "M",
        compartmentId: null,
        failedAttempts: 2,
        failureReason:
          "Two doorstep pickup attempts failed — refund blocked while customer waits at home",
        customerPin: null,
        customerQr: null,
        courierPin: null,
        courierQr: null,
        expiresAt: null,
        refundStatus: null,
        timeline: [
          { time: minsAgo(2880), label: "Return approved on Amazon", actor: "Seller" },
          {
            time: minsAgo(900),
            label: "Attempt 1 failed — rescheduled by support",
            actor: "Courier",
            alert: true,
          },
          {
            time: minsAgo(180),
            label: "Attempt 2 failed — marked 'customer unavailable' with no call",
            actor: "Courier",
            alert: true,
          },
        ],
      },
      {
        id: "ORD-MSH-3310",
        awb: "MSH-RTN-3310",
        marketplace: "Meesho",
        item: "Cotton Handloom Kurta Set",
        price: 749,
        flow: "RETURN",
        status: "AWAITING_PICKUP",
        lockerId: null,
        lockerName: null,
        size: "S",
        compartmentId: null,
        failedAttempts: 0,
        failureReason: null,
        customerPin: null,
        customerQr: null,
        courierPin: null,
        courierQr: null,
        expiresAt: null,
        refundStatus: null,
        timeline: [
          { time: minsAgo(65), label: "Return approved — doorstep pickup scheduled", actor: "Seller" },
        ],
      },
      {
        id: "ORD-FKT-6104",
        awb: "FKT-RTN-6104",
        marketplace: "Flipkart",
        item: "Nike Revolution 7 Running Shoes (UK 9)",
        price: 3695,
        flow: "RETURN",
        status: "RETURN_DEPOSITED",
        lockerId: "LOC-HOSTEL",
        lockerName: "Patia Hostel Hub (KP-7)",
        size: "M",
        compartmentId: "LOC-HOSTEL-M-01",
        failedAttempts: 1,
        failureReason: "Doorstep pickup failed once — customer rescued to locker",
        customerPin: null,
        customerQr: null,
        courierPin: null,
        courierQr: null,
        expiresAt: null,
        refundStatus: "Refund clock started • Deposited at Patia Hostel Hub (KP-7)",
        timeline: [
          { time: minsAgo(720), label: "Return approved on Flipkart", actor: "Seller" },
          {
            time: minsAgo(400),
            label: "Doorstep attempt 1 failed",
            actor: "Courier",
            alert: true,
          },
          {
            time: minsAgo(95),
            label: "Return deposited in M-01 with seal checklist — refund clock started",
            actor: "Customer",
          },
        ],
      },
      {
        id: "ORD-NYK-2044",
        awb: "NYK-RTN-2044",
        marketplace: "Nykaa",
        item: "Minimalist Leather Wallet — Tan",
        price: 1499,
        flow: "RETURN",
        status: "REFUND_INITIATED",
        lockerId: "LOC-ESPLANADE",
        lockerName: "Esplanade Cafe Plaza",
        size: "S",
        compartmentId: "LOC-ESPLANADE-S-01",
        failedAttempts: 0,
        failureReason: null,
        customerPin: null,
        customerQr: null,
        courierPin: null,
        courierQr: null,
        expiresAt: null,
        refundStatus: "REFUND INITIATED • Crediting to original payment method",
        timeline: [
          { time: minsAgo(3000), label: "Return approved on Nykaa", actor: "Seller" },
          { time: minsAgo(2880), label: "Return deposited at Esplanade Cafe Plaza", actor: "Customer" },
          { time: minsAgo(2700), label: "Courier collected + QC passed — refund initiated", actor: "Courier" },
        ],
      },
      {
        id: "ORD-AMZ-4091",
        awb: "AMZ-DLV-4091",
        marketplace: "Amazon.in",
        item: "Logitech MX Master 3S Wireless Mouse",
        price: 9495,
        flow: "DELIVERY",
        status: "READY_FOR_PICKUP",
        lockerId: "LOC-INFOCITY",
        lockerName: "Infocity Tech Park Gate 2",
        size: "S",
        compartmentId: "LOC-INFOCITY-S-01",
        failedAttempts: 0,
        failureReason: null,
        customerPin: "482910",
        customerQr: "BZ-CUST-S-01-482910",
        courierPin: null,
        courierQr: null,
        expiresAt: hoursAhead(46),
        refundStatus: null,
        timeline: [
          { time: minsAgo(310), label: "Reserved size S at Infocity Tech Park Gate 2", actor: "Customer" },
          { time: minsAgo(120), label: "Dispatched — compartment S-01 assigned, courier code minted", actor: "System" },
          {
            time: minsAgo(45),
            label: "Courier deposited parcel, door sensor confirmed shut — customer PIN minted",
            actor: "Kiosk Sensor",
          },
        ],
      },
      {
        id: "ORD-FKT-5519",
        awb: "FKT-DLV-5519",
        marketplace: "Flipkart",
        item: "Nothing Ear (a) Wireless Earbuds",
        price: 5999,
        flow: "DELIVERY",
        status: "RESERVED_AT_CHECKOUT",
        lockerId: "LOC-KIIT",
        lockerName: "KIIT Square Metro Station",
        size: "S",
        compartmentId: null,
        failedAttempts: 0,
        failureReason: null,
        customerPin: null,
        customerQr: null,
        courierPin: null,
        courierQr: null,
        expiresAt: null,
        refundStatus: null,
        timeline: [
          {
            time: minsAgo(18),
            label: "Checkout redirect: size S capacity held at KIIT Square Metro — awaiting dispatch, no PIN minted yet",
            actor: "Customer",
          },
        ],
      },
      {
        id: "ORD-MYN-7741",
        awb: "MYN-DLV-7741",
        marketplace: "Myntra",
        item: "H&M Oversized Linen Blazer",
        price: 2999,
        flow: "DELIVERY",
        status: "OUT_FOR_DELIVERY",
        lockerId: "LOC-ESPLANADE",
        lockerName: "Esplanade Cafe Plaza",
        size: "M",
        compartmentId: "LOC-ESPLANADE-M-01",
        failedAttempts: 0,
        failureReason: null,
        customerPin: null,
        customerQr: null,
        courierPin: "731904",
        courierQr: "BZ-COUR-M-01-731904",
        expiresAt: null,
        refundStatus: null,
        timeline: [
          { time: minsAgo(200), label: "Checkout: size M capacity held at Esplanade Cafe Plaza", actor: "Customer" },
          {
            time: minsAgo(35),
            label: "Out for delivery — compartment M-01 assigned, courier deposit code minted (customer PIN still null)",
            actor: "System",
          },
        ],
      },
    ],
    events: [
      {
        id: "EVT-105",
        type: "CAPACITY_RESERVED",
        actorRole: "Customer",
        timestamp: minsAgo(18),
        lockerId: "LOC-KIIT",
        compartmentId: null,
        orderId: "ORD-FKT-5519",
        note: "Size S capacity held at KIIT Square Metro. Security rule: no customer PIN before dispatch.",
      },
      {
        id: "EVT-104",
        type: "COURIER_CODE_MINTED",
        actorRole: "System",
        timestamp: minsAgo(35),
        lockerId: "LOC-ESPLANADE",
        compartmentId: "LOC-ESPLANADE-M-01",
        orderId: "ORD-MYN-7741",
        note: "Dispatch assigned M-01 and minted courier deposit code. Customer PIN remains null.",
      },
      {
        id: "EVT-103",
        type: "DOOR_CLOSED_DELIVERY",
        actorRole: "Kiosk Sensor",
        timestamp: minsAgo(45),
        lockerId: "LOC-INFOCITY",
        compartmentId: "LOC-INFOCITY-S-01",
        orderId: "ORD-AMZ-4091",
        note: "Door shut confirmed. Courier token burned; fresh customer pickup PIN minted; 48h window started.",
      },
      {
        id: "EVT-102",
        type: "RETURN_DEPOSITED",
        actorRole: "Customer",
        timestamp: minsAgo(95),
        lockerId: "LOC-HOSTEL",
        compartmentId: "LOC-HOSTEL-M-01",
        orderId: "ORD-FKT-6104",
        note: "Return deposited in M-01 with seal checklist. Refund clock started.",
      },
      {
        id: "EVT-101",
        type: "RESCUE_TRIGGERED",
        actorRole: "Courier",
        timestamp: minsAgo(180),
        lockerId: null,
        compartmentId: null,
        orderId: "ORD-AMZ-7718",
        note: "Second failed doorstep attempt on Sony headphones return. Locker rescue is the fastest safe path now.",
      },
    ],
  };
}
