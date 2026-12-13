"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangleIcon,
  CheckIcon,
  ClockIcon,
  MapPinIcon,
  PackageIcon,
  PlusIcon,
  ShoppingBagIcon,
  XIcon,
} from "@/components/icons";
import DemoGuide from "@/components/DemoGuide";
import StatusTimeline from "@/components/StatusTimeline";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";

interface CheckoutItem {
  marketplace: string;
  brandClass: string;
  item: string;
  price: number;
  suggestedSize: Order["size"];
  awb: string;
}

/** Simulated partner-checkout catalogue (Prompt 7 entry to the locker flow). */
const CHECKOUT_CATALOG: CheckoutItem[] = [
  { marketplace: "Amazon.in", brandClass: "bg-amber-500", item: "Sony WH-CH720N Wireless Headphones", price: 8990, suggestedSize: "M", awb: "AMZ-8841209" },
  { marketplace: "Flipkart", brandClass: "bg-blue-600", item: "Nike Revolution 7 Running Shoes (UK 9)", price: 3695, suggestedSize: "L", awb: "FKT-5519034" },
  { marketplace: "Meesho", brandClass: "bg-pink-600", item: "Cotton Handloom Kurta Set", price: 749, suggestedSize: "S", awb: "MSH-3310982" },
  { marketplace: "Myntra", brandClass: "bg-rose-500", item: "H&M Oversized Linen Blazer", price: 2999, suggestedSize: "M", awb: "MYN-7741290" },
];

const STATUS_META: Record<OrderStatus, { pill: string; human: string }> = {
  RESERVED_AT_CHECKOUT: {
    pill: "bg-slate-100 text-slate-700 border-slate-200",
    human: "Locker capacity held — your pickup code appears only after the courier deposits the parcel.",
  },
  OUT_FOR_DELIVERY: {
    pill: "bg-indigo-100 text-indigo-800 border-indigo-200",
    human: "Out for delivery to your locker. The courier has a separate deposit code.",
  },
  READY_FOR_PICKUP: {
    pill: "bg-emerald-100 text-emerald-800 border-emerald-200",
    human: "Parcel is in your locker. Collect anytime in the next 48 hours.",
  },
  COLLECTED_BY_CUSTOMER: {
    pill: "bg-slate-200 text-slate-600 border-slate-300",
    human: "Collected from the locker. Compartment is free again.",
  },
  EXPIRED_RETURNED_TO_HUB: {
    pill: "bg-amber-100 text-amber-800 border-amber-300",
    human: "Pickup window expired — parcel flagged for return to hub.",
  },
  AWAITING_PICKUP: {
    pill: "bg-sky-100 text-sky-800 border-sky-200",
    human: "Return approved. You can wait for doorstep pickup — or drop it at a locker tonight.",
  },
  RETURN_RESCUE_NEEDED: {
    pill: "bg-rose-100 text-rose-800 border-rose-200",
    human: "Doorstep pickup keeps failing. Rescue it to a locker — no waiting at home.",
  },
  RETURN_DROP_RESERVED: {
    pill: "bg-amber-100 text-amber-800 border-amber-300",
    human: "Compartment held for 4 hours. Show your QR/PIN at the locker to drop the return.",
  },
  RETURN_DEPOSITED: {
    pill: "bg-emerald-100 text-emerald-800 border-emerald-200",
    human: "Return is in the locker. Evening courier will collect it — refund clock is running.",
  },
  RETURN_PICKUP_DISPATCHED: {
    pill: "bg-indigo-100 text-indigo-800 border-indigo-200",
    human: "Courier is on the way to collect your return from the locker.",
  },
  REFUND_INITIATED: {
    pill: "bg-emerald-700 text-white border-emerald-800",
    human: "Courier collected and QC passed. Refund has been initiated.",
  },
};

const SHORT_STATUS: Record<OrderStatus, string> = {
  RESERVED_AT_CHECKOUT: "Capacity held",
  OUT_FOR_DELIVERY: "Out for delivery",
  READY_FOR_PICKUP: "Ready for pickup",
  COLLECTED_BY_CUSTOMER: "Collected",
  EXPIRED_RETURNED_TO_HUB: "Expired → hub",
  AWAITING_PICKUP: "Awaiting pickup",
  RETURN_RESCUE_NEEDED: "Rescue needed",
  RETURN_DROP_RESERVED: "Drop hold active",
  RETURN_DEPOSITED: "Deposited",
  RETURN_PICKUP_DISPATCHED: "Courier en route",
  REFUND_INITIATED: "Refund initiated",
};

function hoursLeft(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const h = Math.floor(ms / 3600000);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h left`;
  if (h >= 1) return `${h}h left`;
  return `${Math.max(1, Math.floor(ms / 60000))}m left`;
}

function OrderCard({ order }: { order: Order }) {
  const meta = STATUS_META[order.status];
  const isReturn = order.flow === "RETURN";
  const needsRescue = order.status === "RETURN_RESCUE_NEEDED";
  const left = hoursLeft(order.expiresAt);
  const lockerLabel = order.lockerName ?? "No locker selected yet";

  return (
    <article className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-slate-500">
            {order.marketplace} <span className="font-mono font-medium">• {order.awb}</span>
          </p>
          <h2 className="mt-0.5 font-bold text-slate-900 leading-snug">{order.item}</h2>
          <p className="mt-1 text-sm font-extrabold text-slate-700">
            ₹{order.price.toLocaleString("en-IN")}
            <span className="ml-2 inline-flex px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
              Size {order.size}
            </span>
            <span
              className={`ml-1.5 inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold ${
                isReturn ? "bg-rose-600 text-white" : "bg-indigo-600 text-white"
              }`}
            >
              {isReturn ? "RETURN" : "DELIVERY"}
            </span>
          </p>
        </div>
        <span
          className={`shrink-0 inline-flex whitespace-nowrap px-2 py-1 rounded-full text-[10px] font-bold border ${meta.pill}`}
        >
          {SHORT_STATUS[order.status]}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
        <span className="flex items-center gap-1.5 text-slate-700 font-medium min-w-0">
          <MapPinIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">{lockerLabel}</span>
        </span>
        <span className="shrink-0 font-mono font-bold text-[11px] text-slate-600">
          {order.compartmentId ? "Door assigned" : `Fits size ${order.size}`}
        </span>
      </div>

      <p className="text-xs text-slate-600 leading-snug">{meta.human}</p>

      {order.refundStatus && (
        <p className="flex items-start gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">
          <CheckIcon className="w-4 h-4 shrink-0 mt-px" />
          <span>{order.refundStatus}</span>
        </p>
      )}

      {/* FAILED-PICKUP RESCUE BANNER */}
      {needsRescue && (
        <div className="rounded-xl bg-amber-50 border-2 border-amber-300 px-3.5 py-3">
          <p className="flex items-start gap-1.5 text-[13px] font-extrabold text-amber-900">
            <AlertTriangleIcon className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Doorstep pickup failed {order.failedAttempts}× — money stuck at home?</span>
          </p>
          <p className="mt-1 text-xs text-amber-800 leading-snug">
            Don&apos;t wait for attempt 3. Drop this return at a Bounzo locker tonight —
            on your way home, in 20 seconds. Refund clock starts at drop-off.
          </p>
          <Link
            href={`/lockers?orderId=${order.id}&type=return`}
            className="mt-2.5 flex w-full items-center justify-center min-h-[44px] py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0F1E3D] text-xs font-extrabold transition active:scale-[0.99]"
          >
            Switch to locker drop-off →
          </Link>
        </div>
      )}

      {left && !needsRescue && (
        <p className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
          <ClockIcon className="w-3.5 h-3.5" /> {left}
        </p>
      )}

      {/* Actions */}
      {order.flow === "DELIVERY" && order.status === "RESERVED_AT_CHECKOUT" && (
        <Link
          href={`/lockers?orderId=${order.id}&type=delivery`}
          className="flex w-full items-center justify-center min-h-[44px] py-2.5 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-xs font-extrabold transition active:scale-[0.99]"
        >
          Deliver to Bounzo Locker →
        </Link>
      )}

      {order.flow === "DELIVERY" && order.status === "READY_FOR_PICKUP" && (
        <Link
          href={`/lockers?orderId=${order.id}&type=delivery&pass=1`}
          className="flex w-full items-center justify-center min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold transition active:scale-[0.99]"
        >
          Show pickup QR &amp; PIN →
        </Link>
      )}

      {order.flow === "DELIVERY" && order.status === "OUT_FOR_DELIVERY" && (
        <p className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-[11px] font-semibold text-indigo-900">
          Courier is on the way to your locker. Your pickup code appears the moment the door closes.
        </p>
      )}

      {order.flow === "RETURN" && order.status === "AWAITING_PICKUP" && (
        <Link
          href={`/lockers?orderId=${order.id}&type=return`}
          className="flex w-full items-center justify-center min-h-[44px] py-2.5 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-xs font-extrabold transition active:scale-[0.99]"
        >
          Return via locker instead →
        </Link>
      )}

      {order.flow === "RETURN" && order.status === "RETURN_DROP_RESERVED" && (
        <Link
          href={`/lockers?orderId=${order.id}&type=return&pass=1`}
          className="flex w-full items-center justify-center min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold transition active:scale-[0.99]"
        >
          Show drop-off QR &amp; PIN →
        </Link>
      )}

      <div className="pt-2 border-t border-slate-100">
        <StatusTimeline entries={order.timeline} />
      </div>
    </article>
  );
}

export default function CustomerPage() {
  const { state, hydrated, setState } = useStore();
  const router = useRouter();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  function startCheckout() {
    const item = CHECKOUT_CATALOG[selectedIdx];
    const now = new Date().toISOString();
    const newId = `ORD-${item.awb.slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: newId,
      awb: item.awb,
      marketplace: item.marketplace,
      item: item.item,
      price: item.price,
      flow: "DELIVERY",
      status: "RESERVED_AT_CHECKOUT",
      lockerId: null,
      lockerName: null,
      size: item.suggestedSize,
      compartmentId: null,
      failedAttempts: 0,
      failureReason: null,
      customerPin: null,
      customerQr: null,
      courierPin: null,
      courierQr: null,
      expiresAt: null,
      refundStatus: null,
      returnPhotoProof: null,
      timeline: [
        {
          time: now,
          label: "Checkout redirect: order placed — pick your Bounzo locker next. No PIN minted yet.",
          actor: "Customer",
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
      events: [
        {
          id: `EVT-${Date.now().toString().slice(-6)}`,
          type: "CHECKOUT_REDIRECT",
          actorRole: "Customer",
          timestamp: now,
          lockerId: null,
          compartmentId: null,
          orderId: newId,
          note: `${item.marketplace} checkout chose Bounzo (simulated). Awaiting locker selection — no codes minted.`,
        },
        ...prev.events,
      ],
    }));
    setCheckoutOpen(false);
    router.push(`/lockers?orderId=${newId}&type=delivery`);
  }

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4">
      <DemoGuide />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F1E3D]">Welcome back</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Your locker deliveries &amp; returns — collect or drop anytime, 24/7.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
          Demo data
        </span>
      </div>

      {hydrated && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <ShoppingBagIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900">Shopping on Amazon / Flipkart?</p>
              <p className="text-[11px] text-slate-500 leading-snug">
                Test the checkout redirect — choose Bounzo instead of your home address.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 transition active:scale-[0.97]"
          >
            <PlusIcon className="w-4 h-4" /> Checkout
          </button>
        </div>
      )}

      {!hydrated ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500 shadow-sm">
          Loading your parcels…
        </div>
      ) : state.orders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center shadow-sm">
          <div className="flex justify-center">
            <PackageIcon className="w-10 h-10 text-slate-400" />
          </div>
          <p className="mt-2 font-bold text-slate-800">No orders yet</p>
          <p className="mt-1 text-sm text-slate-500">
            When you choose Bounzo at checkout, your parcel will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {state.orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}

      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Simulated partner checkout">
          <div className="w-full max-w-xl bg-white rounded-t-3xl p-4 space-y-3.5 shadow-2xl max-h-[92%] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                  Partner checkout simulation
                </p>
                <h2 className="text-base font-extrabold text-slate-900">Choose a sample order</h2>
                <p className="text-[11px] text-slate-500">Then deliver it to a Bounzo Locker instead of home.</p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close checkout simulation"
                className="min-w-[44px] min-h-[44px] rounded-full bg-slate-100 text-slate-600 inline-flex items-center justify-center shrink-0 active:scale-95 transition"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {CHECKOUT_CATALOG.map((item, idx) => (
                <button
                  key={item.awb}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  aria-pressed={idx === selectedIdx}
                  className={`w-full min-h-[52px] text-left p-3 rounded-2xl border-2 transition flex items-center justify-between gap-2 active:scale-[0.99] ${
                    idx === selectedIdx
                      ? "border-emerald-500 bg-emerald-50/70"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <span className="min-w-0">
                    <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white ${item.brandClass}`}>
                      {item.marketplace}
                    </span>
                    <span className="block mt-1 text-xs font-extrabold text-slate-900 leading-snug">{item.item}</span>
                    <span className="block text-[10px] font-bold text-slate-500 mt-0.5">
                      Suggested size {item.suggestedSize} · {item.awb}
                    </span>
                  </span>
                  <span className="text-xs font-black text-slate-800 shrink-0">₹{item.price.toLocaleString("en-IN")}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={startCheckout}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.99]"
            >
              <MapPinIcon className="w-4 h-4" /> Deliver to Bounzo Locker (pick hub)
            </button>
            <p className="text-center text-[10px] text-slate-600">
              Simulation only — no real Amazon/Flipkart order is created or charged.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
