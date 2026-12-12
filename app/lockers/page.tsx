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
  return { state, hydrated, setState, order, passParam, orderId };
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

const ZONE_BY_LOCKER: Record<string, string> = {
  "LOC-INFOCITY": "Patia",
  "LOC-KIIT": "Patia",
  "LOC-HOSTEL": "Patia",
  "LOC-ESPLANADE": "Rasulgarh",
  "LOC-RAILWAY": "Station Area",
  "LOC-APARTMENT": "Saheed Nagar",
};

function zoneOf(lockerId: string): string {
  return ZONE_BY_LOCKER[lockerId] ?? "Bhubaneswar";
}

function lockerMatches(locker: { id: string; name: string; area: string; kind: string }, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${locker.name} ${locker.area} ${locker.kind} ${zoneOf(locker.id)}`.toLowerCase();
  return q.split(/\s+/).every((tok) => hay.includes(tok));
}

const PIN_POSITIONS_BY_ID: Record<string, [number, number]> = {
  "LOC-INFOCITY": [150, 92],
  "LOC-KIIT": [330, 66],
  "LOC-HOSTEL": [168, 232],
  "LOC-ESPLANADE": [508, 210],
  "LOC-RAILWAY": [452, 282],
  "LOC-APARTMENT": [318, 272],
};

function LockerMap({
  lockers,
  compartments,
  selectedId,
  onSelect,
  size,
  matchedIds,
}: {
  lockers: { id: string; name: string }[];
  compartments: { lockerId: string; status: string; size: Size }[];
  selectedId: string;
  onSelect: (id: string) => void;
  size: Size;
  matchedIds: Set<string> | null;
}) {
  const freeFitting = (lockerId: string) =>
    compartments.filter(
      (c) => c.lockerId === lockerId && c.status === "free" && SIZE_RANK[c.size] >= SIZE_RANK[size],
    ).length;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
        <span>Bhubaneswar locker map (schematic)</span>
        <span className="text-slate-400 normal-case tracking-normal">Tap a pin</span>
      </div>
      <svg viewBox="0 0 640 320" className="w-full block select-none" role="img" aria-label="Schematic map of Bounzo locker locations in Bhubaneswar">
        <rect width="640" height="320" fill="#EFF6FF" />
        <rect x="24" y="24" width="220" height="120" rx="14" fill="#FFFFFF" fillOpacity="0.65" stroke="#BFDBFE" />
        <text x="40" y="44" fill="#1D4ED8" fontSize="12" fontWeight="700">PATIA · IT + HOSTELS</text>
        <rect x="392" y="150" width="220" height="96" rx="14" fill="#FFFFFF" fillOpacity="0.65" stroke="#FDE68A" />
        <text x="408" y="170" fill="#B45309" fontSize="12" fontWeight="700">RASULGARH</text>
        <rect x="238" y="228" width="180" height="76" rx="14" fill="#FFFFFF" fillOpacity="0.65" stroke="#A7F3D0" />
        <text x="254" y="248" fill="#047857" fontSize="12" fontWeight="700">SAHEED NAGAR</text>
        <path d="M16 158 L624 158" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
        <path d="M16 158 L624 158" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="8 6" />
        <path d="M300 12 L300 308" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" />
        <path d="M300 12 L300 308" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="8 6" />
        <path d="M24 52 Q 320 30 616 76" fill="none" stroke="#6366F1" strokeWidth="3" strokeDasharray="6 5" />
        <text x="320" y="38" textAnchor="middle" fill="#4F46E5" fontSize="11" fontWeight="700">METRO LINE</text>
        {lockers.map((locker) => {
          const [x, y] = PIN_POSITIONS_BY_ID[locker.id] ?? [320, 160];
          const fits = freeFitting(locker.id);
          const selected = locker.id === selectedId;
          const dimmed = matchedIds !== null && !matchedIds.has(locker.id);
          return (
            <g key={locker.id} onClick={() => onSelect(locker.id)} className="cursor-pointer" opacity={dimmed ? 0.3 : 1}>
              {selected && <circle cx={x} cy={y} r="24" fill="#10B981" fillOpacity="0.22" />}
              <circle cx={x} cy={y} r={selected ? 17 : 14} fill={selected ? "#059669" : fits > 0 ? "#0F1E3D" : "#94A3B8"} stroke="#FFFFFF" strokeWidth="3" />
              <text x={x} y={y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">{fits}</text>
              <text x={x} y={y + 36} textAnchor="middle" fill={selected ? "#047857" : "#334155"} fontSize="11" fontWeight="700">
                {fits} {size} free
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function LockerSearch({
  query,
  onQueryChange,
  lockers,
  compartments,
  size,
}: {
  query: string;
  onQueryChange: (q: string) => void;
  lockers: { id: string; area: string }[];
  compartments: { lockerId: string; status: string; size: Size }[];
  size: Size;
}) {
  const zones = useMemo(() => {
    const map = new Map<string, { count: number; free: number }>();
    for (const l of lockers) {
      const zone = zoneOf(l.id);
      const cur = map.get(zone) ?? { count: 0, free: 0 };
      cur.count += 1;
      cur.free += compartments.filter(
        (c) => c.lockerId === l.id && c.status === "free" && SIZE_RANK[c.size] >= SIZE_RANK[size],
      ).length;
      map.set(zone, cur);
    }
    return [...map.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockers, compartments, size]);

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          type="search"
          placeholder="Search your area — Patia, Infocity, Station, Saheed Nagar…"
          aria-label="Search locker locations by area"
          className="w-full min-h-[48px] rounded-xl border-2 border-slate-200 bg-white px-4 py-3 pr-10 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-black"
          >
            ×
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {zones.map(([zone, info]) => (
          <button
            key={zone}
            type="button"
            onClick={() => onQueryChange(query === zone ? "" : zone)}
            className={`min-h-[36px] px-3 rounded-full border text-[11px] font-extrabold transition active:scale-[0.97] ${
              query === zone
                ? "bg-[#0F1E3D] text-white border-[#0F1E3D]"
                : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
            }`}
          >
            {zone} · {info.count} locker{info.count === 1 ? "" : "s"} · {info.free} {size} free
          </button>
        ))}
      </div>
    </div>
  );
}

function ExplorerView() {
  const { state } = useStore();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(state.lockers[0]?.id ?? "");
  const size: Size = "M";

  const matched = useMemo(
    () => state.lockers.filter((l) => lockerMatches(l, query)),
    [state.lockers, query],
  );
  const matchedIds = query.trim() ? new Set(matched.map((l) => l.id)) : null;
  const freeBySize = (lockerId: string, s: Size) =>
    state.compartments.filter((c) => c.lockerId === lockerId && c.status === "free" && c.size === s).length;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
          Find a Bounzo locker
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#0F1E3D]">Lockers near you</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {query.trim()
            ? `${matched.length} locker${matched.length === 1 ? "" : "s"} match “${query.trim()}”`
            : `${state.lockers.length} lockers across Bhubaneswar — search your area to see what is near you.`}
        </p>
      </div>

      <LockerSearch query={query} onQueryChange={setQuery} lockers={state.lockers} compartments={state.compartments} size={size} />
      <LockerMap lockers={state.lockers} compartments={state.compartments} selectedId={selectedId} onSelect={setSelectedId} size={size} matchedIds={matchedIds} />

      {matched.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-6 text-center shadow-sm">
          <p className="font-bold text-slate-800">No lockers match “{query.trim()}” yet</p>
          <p className="mt-1 text-sm text-slate-500">Try Patia, Infocity, Station or Saheed Nagar — or clear the search to see all lockers.</p>
          <button type="button" onClick={() => setQuery("")} className="mt-3 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F1E3D] text-white text-sm font-bold">
            Show all lockers
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {matched.map((locker) => (
            <button
              key={locker.id}
              type="button"
              onClick={() => setSelectedId(locker.id)}
              className={`w-full text-left rounded-2xl border-2 p-4 bg-white transition active:scale-[0.99] ${
                locker.id === selectedId ? "border-[#0F1E3D] shadow-sm" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-extrabold text-slate-900">{locker.name}</span>
                  <span className="block mt-0.5 text-xs text-slate-500">{locker.area} · {zoneOf(locker.id)} · {locker.walkTime}</span>
                  <span className="block mt-0.5 text-xs text-slate-500">{locker.hours}</span>
                </span>
                <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-extrabold ${locker.id === selectedId ? "bg-[#0F1E3D] text-white" : "bg-slate-100 text-slate-600"}`}>
                  {locker.id === selectedId ? "SELECTED" : "VIEW"}
                </span>
              </span>
              <span className="mt-2 block text-xs font-bold text-emerald-700">
                Free now — S {freeBySize(locker.id, "S")} · M {freeBySize(locker.id, "M")} · L {freeBySize(locker.id, "L")} · XL {freeBySize(locker.id, "XL")}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-xs leading-snug text-indigo-900">
        To deliver or return with a locker, pick the order first —{" "}
        <Link href="/customer" className="font-extrabold underline">go to My Orders</Link>, tap
        “Deliver to locker” or the rescue banner, then choose your locker there.
      </p>
    </section>
  );
}

function LockerPicker() {
  const { state, hydrated, setState, order, passParam, orderId: orderIdParam } = useLockerOrder();
  const [selectedLockerId, setSelectedLockerId] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<Size>("M");
  const [sizeTouched, setSizeTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justReserved, setJustReserved] = useState(false);
  const [query, setQuery] = useState("");

  // Effective selections (fall back to the order's own locker/size until the user changes them)
  const effectiveLockerId = selectedLockerId || order?.lockerId || state.lockers[0]?.id || "";
  const effectiveSize: Size = sizeTouched ? selectedSize : (order?.size ?? selectedSize);

  const freeFitting = (lockerId: string, size: Size) =>
    state.compartments.filter(
      (c) => c.lockerId === lockerId && c.status === "free" && SIZE_RANK[c.size] >= SIZE_RANK[size],
    ).length;

  const filteredLockers = useMemo(
    () => state.lockers.filter((l) => lockerMatches(l, query)),
    [state.lockers, query],
  );
  const matchedIds = useMemo(
    () => (query.trim() ? new Set(filteredLockers.map((l) => l.id)) : null),
    [filteredLockers, query],
  );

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
    if (!orderIdParam) return <ExplorerView />;
    return (
      <section className="max-w-xl mx-auto rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center shadow-sm">
        <div className="flex justify-center">
          <PackageIcon className="w-10 h-10 text-slate-400" />
        </div>
        <h1 className="mt-2 text-xl font-extrabold text-[#0F1E3D]">Order not found</h1>
        <p className="mt-1 text-sm text-slate-500">
          This order link is invalid or the demo was reset. Pick a parcel or return from your orders instead.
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

          <LockerSearch query={query} onQueryChange={setQuery} lockers={state.lockers} compartments={state.compartments} size={effectiveSize} />

          {/* Schematic map */}
          <LockerMap lockers={state.lockers} compartments={state.compartments} selectedId={effectiveLockerId} onSelect={(id) => { setSelectedLockerId(id); setError(null); }} size={effectiveSize} matchedIds={matchedIds} />

          {/* Locker cards */}
          <div className="space-y-2.5">
            {filteredLockers.length === 0 && (
              <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-5 text-center shadow-sm">
                <p className="font-bold text-slate-800">No lockers match “{query.trim()}”</p>
                <p className="mt-1 text-sm text-slate-500">Try Patia, Infocity, Station or Saheed Nagar.</p>
                <button type="button" onClick={() => setQuery("")} className="mt-3 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F1E3D] text-white text-sm font-bold">
                  Show all lockers
                </button>
              </div>
            )}
            {filteredLockers.map((locker) => {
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
