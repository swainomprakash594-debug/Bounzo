"use client";

import Link from "next/link";
import { useState } from "react";
import ParcelProofThumb from "@/components/ParcelProofThumb";
import { CheckIcon, QrCodeIcon, TruckIcon } from "@/components/icons";
import { dispatchDelivery, dispatchReturnPickup } from "@/lib/engine";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";

function compartmentCode(state: ReturnType<typeof useStore>["state"], order: Order): string {
  return state.compartments.find((c) => c.id === order.compartmentId)?.code ?? "—";
}

export default function CourierPage() {
  const { state, hydrated, setState } = useStore();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const deliveryOrders = state.orders.filter((o) => o.flow === "DELIVERY");
  const returnOrders = state.orders.filter((o) => o.flow === "RETURN");

  const stats = {
    returnsWaiting: returnOrders.filter((o) => o.status === "RETURN_DEPOSITED").length,
    toDeposit: deliveryOrders.filter(
      (o) => o.status === "RESERVED_AT_CHECKOUT" || o.status === "OUT_FOR_DELIVERY",
    ).length,
    refunds: returnOrders.filter((o) => o.status === "REFUND_INITIATED").length,
  };

  function run(result: ReturnType<typeof dispatchDelivery>) {
    if (result.error) {
      setError(result.error);
      setMessage(null);
      return false;
    }
    setState(result.state);
    setError(null);
    return true;
  }

  function handleDispatchDelivery(order: Order) {
    if (run(dispatchDelivery(state, order.id))) {
      setMessage(`Out for delivery: deposit code minted for Door ${compartmentCode(state, order)} at ${order.lockerName}.`);
    }
  }

  function handleDispatchReturn(order: Order) {
    if (run(dispatchReturnPickup(state, order.id))) {
      setMessage(`Evening pickup dispatched for Door ${compartmentCode(state, order)} — separate collection code minted.`);
    }
  }

  if (!hydrated) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-4">
        <h1 className="sr-only">Partner Courier Console</h1>
        <p className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600 shadow-sm">
          Loading courier console…
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      <div className="rounded-2xl bg-indigo-50 border border-indigo-200 text-slate-900 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#0F1E3D]">
            <TruckIcon className="w-4 h-4 text-indigo-700" /> Partner Courier Console
          </h1>
          <span className="px-2 py-0.5 rounded bg-white border border-indigo-200 text-[10px] font-bold text-indigo-800">
            Partner API Sim
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-indigo-950">
          <b>1 stop, many parcels:</b> you only ever see single-use deposit/collection codes.
          Customer pickup codes are never shown here.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white border border-indigo-100 shadow-sm p-2.5">
            <p className="text-lg font-black text-amber-700">{stats.returnsWaiting}</p>
            <p className="text-[9px] font-bold text-indigo-700 leading-tight">RETURNS WAITING</p>
          </div>
          <div className="rounded-xl bg-white border border-indigo-100 shadow-sm p-2.5">
            <p className="text-lg font-black text-sky-700">{stats.toDeposit}</p>
            <p className="text-[9px] font-bold text-indigo-700 leading-tight">DELIVERIES TO LOCKER</p>
          </div>
          <div className="rounded-xl bg-white border border-indigo-100 shadow-sm p-2.5">
            <p className="text-lg font-black text-emerald-700">{stats.refunds}</p>
            <p className="text-[9px] font-bold text-indigo-700 leading-tight">REFUNDS INITIATED</p>
          </div>
        </div>
      </div>

      {message && (
        <p role="status" className="flex items-start gap-1.5 rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-semibold text-emerald-900">
          <CheckIcon className="w-4 h-4 shrink-0 mt-0.5" /> <span>{message}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 border border-rose-300 px-4 py-3 text-sm font-semibold text-rose-800">
          {error}
        </p>
      )}

      {/* Forward deliveries */}
      <div className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Forward delivery manifest — deposit at locker
        </h2>
        {deliveryOrders.length === 0 && (
          <p className="rounded-2xl bg-white border border-dashed border-slate-300 p-5 text-sm text-slate-500">No delivery orders in this demo right now.</p>
        )}
        {deliveryOrders.map((order) => (
          <article key={order.id} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold text-indigo-600">{order.awb} • {order.marketplace}</p>
                <h3 className="font-bold text-slate-900 leading-snug">{order.item}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">Hub: {order.lockerName ?? "Not selected yet"} · Size {order.size}</p>
              </div>
              <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                order.status === "READY_FOR_PICKUP"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : order.status === "OUT_FOR_DELIVERY"
                    ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                    : order.status === "COLLECTED_BY_CUSTOMER"
                      ? "bg-slate-200 text-slate-600 border-slate-300"
                      : "bg-slate-100 text-slate-700 border-slate-200"
              }`}>
                {order.status.replaceAll("_", " ")}
              </span>
            </div>

            {order.status === "RESERVED_AT_CHECKOUT" && (
              <button
                type="button"
                onClick={() => handleDispatchDelivery(order)}
                className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.99]"
              >
                <TruckIcon className="w-4 h-4" /> Mark out for delivery (mint deposit PIN)
              </button>
            )}

            {order.status === "OUT_FOR_DELIVERY" && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-indigo-700">
                    Assigned Door {compartmentCode(state, order)} • Your deposit PIN
                  </p>
                  <p className="font-mono text-xl font-black tracking-[0.2em] text-indigo-950">{order.courierPin}</p>
                </div>
                <Link
                  href={`/kiosk/${order.lockerId}`}
                  className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center transition active:scale-[0.97]"
                >
                  Deposit at kiosk →
                </Link>
              </div>
            )}

            {order.status === "READY_FOR_PICKUP" && (
              <p className="flex items-start gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-semibold text-emerald-900">
                <CheckIcon className="w-4 h-4 shrink-0 mt-px" />
                <span>Deposited in Door {compartmentCode(state, order)}. Deposit token destroyed; customer notified with their private pickup code.</span>
              </p>
            )}

            {order.status === "COLLECTED_BY_CUSTOMER" && (
              <p className="text-[11px] text-slate-500">Customer collected this parcel from the locker.</p>
            )}
          </article>
        ))}
      </div>

      {/* Evening return collections */}
      <div className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Evening return collections — 1 stop, many brands
        </h2>
        {returnOrders.filter((o) => ["RETURN_DEPOSITED", "RETURN_PICKUP_DISPATCHED", "REFUND_INITIATED"].includes(o.status)).length === 0 && (
          <p className="rounded-2xl bg-white border border-dashed border-slate-300 p-5 text-sm text-slate-500">
            No returns in lockers yet. When a customer drops a return, it appears here for evening pickup.
          </p>
        )}
        {returnOrders
          .filter((o) => ["RETURN_DEPOSITED", "RETURN_PICKUP_DISPATCHED", "REFUND_INITIATED"].includes(o.status))
          .map((order) => (
            <article key={order.id} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold text-rose-700">{order.awb} • {order.marketplace}</p>
                  <h3 className="font-bold text-slate-900 leading-snug">{order.item}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {order.lockerName} • Door {compartmentCode(state, order)}
                  </p>
                </div>
                <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                  order.status === "REFUND_INITIATED"
                    ? "bg-emerald-700 text-white border-emerald-800"
                    : order.status === "RETURN_PICKUP_DISPATCHED"
                      ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                      : "bg-amber-100 text-amber-800 border-amber-300"
                }`}>
                  {order.status.replaceAll("_", " ")}
                </span>
              </div>

              {order.returnPhotoProof && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-slate-500 mb-1.5">Customer drop-off photo proof</p>
                  <ParcelProofThumb proof={order.returnPhotoProof} />
                </div>
              )}

              {order.status === "RETURN_DEPOSITED" && (
                <button
                  type="button"
                  onClick={() => handleDispatchReturn(order)}
                  className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.99]"
                >
                  <QrCodeIcon className="w-4 h-4" /> Dispatch evening pickup (mint collection PIN)
                </button>
              )}

              {order.status === "RETURN_PICKUP_DISPATCHED" && (
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-indigo-700">
                      Door {compartmentCode(state, order)} • Your collection PIN
                    </p>
                    <p className="font-mono text-xl font-black tracking-[0.2em] text-indigo-950">{order.courierPin}</p>
                  </div>
                  <Link
                    href={`/kiosk/${order.lockerId}`}
                    className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center transition active:scale-[0.97]"
                  >
                    Collect at kiosk →
                  </Link>
                </div>
              )}

              {order.status === "REFUND_INITIATED" && (
                <p className="flex items-start gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-semibold text-emerald-900">
                  <CheckIcon className="w-4 h-4 shrink-0 mt-px" />
                  <span>Collected, QC approved, refund initiated to the customer.</span>
                </p>
              )}
            </article>
          ))}

        {returnOrders.some((o) => o.status === "RETURN_RESCUE_NEEDED" || o.status === "AWAITING_PICKUP" || o.status === "RETURN_DROP_RESERVED") && (
          <p className="text-[11px] text-slate-600 px-1">
            Returns still at customers&apos; homes (rescue-needed / awaiting pickup / drop reserved) appear here only after they&apos;re deposited in a locker.
          </p>
        )}
      </div>
    </section>
  );
}
