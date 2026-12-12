"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useMemo, useState } from "react";
import { ClockIcon, PackageIcon, ShieldCheckIcon } from "@/components/icons";
import { reserveCompartment } from "@/lib/engine";
import { useStore } from "@/lib/store";
import type { Order, Size } from "@/lib/types";

const SIZE_RANK: Record<Size, number> = { S: 0, M: 1, L: 2, XL: 3 };
const SIZES: Size[] = ["S", "M", "L", "XL"];
const SIZE_HINT: Record<Size, string> = {
  S: "Documents, earbuds, small gadgets",
  M: "Shoes, headphones, small appliances",
  L: "Backpack, blazer, large box",
  XL: "Bulky items",
};
const PIN_POSITIONS: [number, number][] = [
  [92, 52], [320, 42], [132, 150], [492, 58], [578, 142], [342, 152],
];

function useLockerOrder() {
  const searchParams = useSearchParams();
  const { state, hydrated, setState } = useStore();
  const orderId = searchParams.get("orderId");
  const passParam = searchParams.get("pass");
  const order = useMemo(
    () => state.orders.find((o) => o.id === orderId) ?? null,
    [state.orders, orderId],
  );
  return { state, hydrated, setState, order, passParam };
}

function hoursLeft(expiresAt: string | null): string {
  if (!expiresAt) return "—";
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h >= 1) return `${h}h ${m}m`;
  return `${Math.max(1, m)}m`;
}

function PassView({ order }: { order: Order }) {
  const { state } = useStore();
  const isReturn = order.flow === "RETURN";
  const comp = state.compartments.find((c) => c.id === order.compartmentId);
  const qrValue = order.customerQr ?? order.customerPin ?? "";
  const left = hoursLeft(order.expiresAt);

  return (
    <section className="max-w-xl mx-auto space-y-4">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
          {isReturn ? "Return drop-off pass" : "Pickup pass"}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#0F1E3D]">
          {isReturn ? "Show this at the locker" : "Collect your parcel"}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {isReturn
            ? "Hold this QR at the locker scanner — or type the PIN below. Only your assigned door opens."
            : "Hold this QR at the locker scanner — or type the PIN. Only your door opens."}
        </p>
      </div>

      <div className="rounded-3xl bg-white border-2 border-[#0F1E3D] p-5 shadow-sm flex flex-col items-center">
        <div className="bg-white p-3 rounded-2xl border border-slate-200">
          <QRCodeSVG value={qrValue} size={196} fgColor="#0F1E3D" bgColor="#FFFFFF" level="M" />
        </div>
        <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Your one-time PIN
        </p>
        <p className="font-mono text-4xl font-black tracking-[0.3em] text-[#0F1E3D]">
          {order.customerPin}
        </p>
        <p className="mt-2 text-[11px] text-slate-500 break-all text-center">{qrValue}</p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden text-sm">
        <div className="flex justify-between px-4 py-3 border-b border-slate-100"><span className="text-slate-500">Item</span><b className="text-slate-900 text-right">{order.item}</b></div>
        <div className="flex justify-between px-4 py-3 border-b border-slate-100"><span className="text-slate-500">Locker</span><b className="text-slate-900 text-right">{order.lockerName}</b></div>
        <div className="flex justify-between px-4 py-3 border-b border-slate-100"><span className="text-slate-500">Compartment</span><b className="text-slate-900">{comp?.code ?? "—"} (Size {order.size})</b></div>
        <div className="flex justify-between px-4 py-3"><span className="text-slate-500">{isReturn ? "Drop-off hold expires in" : "Collect within"}</span><b className="flex items-center gap-1 text-slate-900"><ClockIcon className="w-4 h-4" /> {left}</b></div>
      </div>

      <p className="flex items-start gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 min-h-[44px] py-2.5 text-[11px] leading-snug text-indigo-900">
        <ShieldCheckIcon className="w-4 h-4 shrink-0 mt-px" />
        <span>
          <b>Security:</b> this is your code only — the courier has a different, separate code.
          It works once, then expires. Don&apos;t share it.
        </span>
      </p>

      <div className="flex gap-2.5">
        <Link
          href={`/kiosk/${order.lockerId}`}
          className="flex-1 flex items-center justify-center py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold transition active:scale-[0.99]"
        >
          Go to kiosk terminal →
        </Link>
        <Link
          href="/customer"
          className="px-4 flex items-center justify-center py-3 rounded-xl bg-[#0F1E3D] hover:bg-slate-800 text-white text-sm font-extrabold transition active:scale-[0.99]"
        >
          My orders
        </Link>
      </div>
    </section>
  );
}

function LockerPicker() {
  const { state, hydrated, setState, order, passParam } = useLockerOrder();
  const [selectedLockerId, setSelectedLockerId] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<Size>("M");
  const [sizeTouched, setSizeTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justReserved, setJustReserved] = useState(false);

  // Effective selections (fall back to the order's own locker/size until the user changes them)
  const effectiveLockerId = selectedLockerId || order?.lockerId || state.lockers[0]?.id || "";
  const effectiveSize: Size = sizeTouched ? selectedSize : (order?.size ?? selectedSize);

  const freeFitting = (lockerId: string, size: Size) =>
    state.compartments.filter(
      (c) => c.lockerId === lockerId && c.status === "free" && SIZE_RANK[c.size] >= SIZE_RANK[size],
    ).length;

  const suggestedLocker = useMemo(() => {
    if (!order) return null;
    return (
      state.lockers.find(
        (l) => l.id !== effectiveLockerId && freeFitting(l.id, effectiveSize) > 0,
      ) ?? null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.compartments, effectiveLockerId, effectiveSize, order]);

  if (!hydrated) {
    return (
      <section className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500 shadow-sm">
        Loading lockers…
      </section>
    );
  }

  if (!order) {
    return (
      <section className="max-w-xl mx-auto rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center shadow-sm">
        <div className="flex justify-center">
          <PackageIcon className="w-10 h-10 text-slate-400" />
        </div>
        <h1 className="mt-2 text-xl font-extrabold text-[#0F1E3D]">No order selected</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pick a parcel or return from your orders first, then choose its locker here.
        </p>
        <Link
          href="/customer"
          className="mt-4 inline-flex px-4 min-h-[44px] py-2.5 rounded-xl bg-[#0F1E3D] text-white text-sm font-bold"
        >
          Go to my orders →
        </Link>
      </section>
    );
  }

  const hasPass =
    Boolean(order.customerPin) &&
    (order.status === "RETURN_DROP_RESERVED" || order.status === "READY_FOR_PICKUP");
  if ((passParam === "1" || justReserved || hasPass) && hasPass) {
    return <PassView order={order} />;
  }

  const isReturn = order.flow === "RETURN";
  const selectedFits = freeFitting(effectiveLockerId, effectiveSize);
  const selectedLocker = state.lockers.find((l) => l.id === effectiveLockerId);

  const handleReserve = () => {
    setError(null);
    const result = reserveCompartment(state, order.id, effectiveLockerId, effectiveSize);
    if (result.error || !result.reservation) {
      setError(result.error ?? "Could not reserve a compartment. Try another locker.");
      return;
    }
    setState(result.state);
    setJustReserved(true);
  };

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
          {isReturn ? "Return rescue · Choose your drop locker" : "Deliver to locker"}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#0F1E3D]">
          {isReturn ? "Drop it tonight, no waiting" : "Pick your locker near you"}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {order.marketplace} · {order.item} · ₹{order.price.toLocaleString("en-IN")} ·{" "}
          <span className={`font-bold ${isReturn ? "text-rose-600" : "text-indigo-600"}`}>
            {isReturn ? "RETURN" : "DELIVERY"}
          </span>
        </p>
      </div>

      {order.status === "OUT_FOR_DELIVERY" ? (
        <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-5 text-sm text-indigo-950">
          <b>On its way to the locker.</b> The courier has a separate deposit code right now —{" "}
          <b>your pickup PIN is created only after the courier closes the locker door.</b>{" "}
          You&apos;ll see your pass here as soon as it&apos;s deposited.
          <div className="mt-3">
            <Link href="/customer" className="font-bold underline">← Back to my orders</Link>
          </div>
        </div>
      ) : order.status === "COLLECTED_BY_CUSTOMER" || order.status === "REFUND_INITIATED" || order.status === "RETURN_DEPOSITED" || order.status === "EXPIRED_RETURNED_TO_HUB" ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 text-sm text-slate-700 shadow-sm">
          <b>This order is already {order.status.replaceAll("_", " ").toLowerCase()}.</b>{" "}
          {order.refundStatus ? <span>{order.refundStatus}.</span> : null}{" "}
          <span className="block mt-2">
            <Link href="/customer" className="font-bold text-[#0F1E3D] underline">← Back to my orders</Link>
          </span>
        </div>
      ) : (
        <>
          {/* Size selector */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
              Compartment size — fits <span className="text-[#0F1E3D]">{order.item}</span>
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { setSelectedSize(s); setSizeTouched(true); setError(null); }}
                  className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-extrabold transition active:scale-[0.97] ${
                    effectiveSize === s
                      ? "bg-[#0F1E3D] text-white border-[#0F1E3D]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {s}
                  <span className="block text-[9px] font-semibold opacity-70 mt-0.5">
                    {SIZE_HINT[s].split(",")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Schematic map */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-300">
              <span>Bhubaneswar commute schematic</span>
              <span className="text-slate-400 normal-case tracking-normal">Tap a pin</span>
            </div>
            <svg viewBox="0 0 640 210" className="w-full block select-none" role="img" aria-label="Schematic map of Bounzo lockers">
              <rect width="640" height="210" fill="#0f172a" />
              <path d="M16 104 L624 104" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
              <path d="M16 104 L624 104" stroke="#64748b" strokeWidth="1.5" strokeDasharray="8 6" />
              <path d="M300 12 L300 198" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
              <path d="M24 40 Q320 26 616 54" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeDasharray="5 4" />
              <text x="320" y="24" textAnchor="middle" fill="#818cf8" fontSize="11" fontWeight="700">METRO LINE</text>
              {state.lockers.map((locker, i) => {
                const [x, y] = PIN_POSITIONS[i] ?? [320, 100];
                const fits = freeFitting(locker.id, effectiveSize);
                const selected = locker.id === effectiveLockerId;
                return (
                  <g key={locker.id} onClick={() => { setSelectedLockerId(locker.id); setError(null); }} className="cursor-pointer">
                    {selected && <circle cx={x} cy={y} r="22" fill="#10b981" fillOpacity="0.25" />}
                    <circle cx={x} cy={y} r={selected ? 15 : 12} fill={selected ? "#10b981" : fits > 0 ? "#334155" : "#1e293b"} stroke={selected ? "#ecfdf5" : "#94a3b8"} strokeWidth="2.5" />
                    <text x={x} y={y + 4} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="800">{fits}</text>
                    <text x={x} y={y + 34} textAnchor="middle" fill={selected ? "#6ee7b7" : "#94a3b8"} fontSize="10" fontWeight="700">
                      {fits} {effectiveSize} free
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Locker cards */}
          <div className="space-y-2.5">
            {state.lockers.map((locker) => {
              const fits = freeFitting(locker.id, effectiveSize);
              const selected = locker.id === effectiveLockerId;
              return (
                <button
                  key={locker.id}
                  type="button"
                  onClick={() => { setSelectedLockerId(locker.id); setError(null); }}
                  className={`w-full text-left rounded-2xl border-2 p-4 bg-white transition active:scale-[0.99] ${
                    selected ? "border-[#0F1E3D] shadow-sm" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="block font-extrabold text-slate-900">{locker.name}</span>
                      <span className="block mt-0.5 text-xs text-slate-500">
                        {locker.area} · {locker.walkTime} · {locker.hours}
                      </span>
                    </span>
                    <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-extrabold ${selected ? "bg-[#0F1E3D] text-white" : "bg-slate-100 text-slate-600"}`}>
                      {selected ? "SELECTED" : "SELECT"}
                    </span>
                  </span>
                  <span className="mt-2 flex items-center gap-1.5 text-xs font-bold">
                    {Array.from({ length: Math.min(6, fits) }).map((_, di) => (
                      <span key={di} className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                    ))}
                    {fits > 0 ? (
                      <span className="text-emerald-700 ml-1">{fits} fitting compartment{fits === 1 ? "" : "s"} free</span>
                    ) : (
                      <span className="text-rose-600 ml-1">No {effectiveSize}-or-larger compartment free</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 border border-rose-300 px-4 py-3 text-sm font-semibold text-rose-800">
              {error}
              {suggestedLocker && (
                <> Try <button type="button" className="underline font-extrabold" onClick={() => { setSelectedLockerId(suggestedLocker.id); setError(null); }}>{suggestedLocker.name}</button> instead.</>
              )}
            </p>
          )}

          {selectedFits === 0 ? (
            <p className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm font-semibold text-amber-900">
              No {effectiveSize}-or-larger compartment is free at {selectedLocker?.name ?? "this locker"}.
              {suggestedLocker ? <> Pick {suggestedLocker.name} — it has space.</> : " Try a smaller parcel box or another locker."}
            </p>
          ) : null}

          <button
            type="button"
            onClick={handleReserve}
            disabled={selectedFits === 0}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-extrabold transition active:scale-[0.99]"
          >
            {isReturn
              ? `Hold Size ${effectiveSize} for 4h & get my drop-off PIN`
              : `Reserve Size ${effectiveSize} compartment at ${selectedLocker?.name ?? "locker"}`}
          </button>
          <p className="text-center text-[11px] text-slate-500">
            {isReturn
              ? "Your PIN appears right after reserving. Drop anytime within 4 hours."
              : "Capacity held now. Your pickup PIN is created only after the courier deposits the parcel."}
          </p>
        </>
      )}
    </section>
  );
}

export default function LockersPage() {
  return (
    <Suspense
      fallback={
        <section className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500 shadow-sm">
          Loading lockers…
        </section>
      }
    >
      <LockerPicker />
    </Suspense>
  );
}
