"use client";

import { useState } from "react";
import {
  AlertTriangleIcon,
  CheckIcon,
  ClockIcon,
  RefreshCwIcon,
} from "@/components/icons";
import { expireReservations, failDoorstepPickup } from "@/lib/engine";
import { useStore } from "@/lib/store";
import type { CompartmentStatus } from "@/lib/types";

const STATUS_DOT: Record<CompartmentStatus, string> = {
  free: "bg-emerald-500",
  reserved: "bg-amber-400",
  occupied_return: "bg-rose-400",
  occupied_delivery: "bg-indigo-400",
  opened: "bg-emerald-300",
};

const STATUS_PILL: Record<CompartmentStatus, string> = {
  free: "bg-emerald-50 text-emerald-800 border-emerald-200",
  reserved: "bg-amber-50 text-amber-800 border-amber-300",
  occupied_return: "bg-rose-50 text-rose-800 border-rose-200",
  occupied_delivery: "bg-indigo-50 text-indigo-800 border-indigo-200",
  opened: "bg-emerald-100 text-emerald-900 border-emerald-300",
};

/** Demo-only host economics (labelled estimates, not real revenue). */
const HOST_STATS: Record<string, { revSharePerParcel: number; monthlyFootfall: number; baseMonthlyParcels: number }> = {
  "LOC-INFOCITY": { revSharePerParcel: 12, monthlyFootfall: 4820, baseMonthlyParcels: 640 },
  "LOC-KIIT": { revSharePerParcel: 14, monthlyFootfall: 9150, baseMonthlyParcels: 980 },
  "LOC-HOSTEL": { revSharePerParcel: 10, monthlyFootfall: 3490, baseMonthlyParcels: 510 },
  "LOC-ESPLANADE": { revSharePerParcel: 15, monthlyFootfall: 6210, baseMonthlyParcels: 720 },
  "LOC-RAILWAY": { revSharePerParcel: 13, monthlyFootfall: 12400, baseMonthlyParcels: 890 },
  "LOC-APARTMENT": { revSharePerParcel: 10, monthlyFootfall: 2100, baseMonthlyParcels: 430 },
};

export default function OpsPage() {
  const { state, hydrated, setState, resetDemo } = useStore();
  const [subView, setSubView] = useState<"audit" | "host">("audit");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <section className="space-y-4">
        <h1 className="text-3xl font-extrabold text-[#0F1E3D]">Ops &amp; Audit Log</h1>
        <p className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600 shadow-sm">
          Loading ops…
        </p>
      </section>
    );
  }

  const freeCount = state.compartments.filter((c) => c.status === "free").length;
  const returnsWaiting = state.orders.filter((o) => o.status === "RETURN_DEPOSITED").length;
  const refundsInitiated = state.orders.filter((o) => o.status === "REFUND_INITIATED").length;
  const rescues = state.orders.filter(
    (o) =>
      o.failedAttempts > 0 &&
      ["RETURN_DROP_RESERVED", "RETURN_DEPOSITED", "RETURN_PICKUP_DISPATCHED", "REFUND_INITIATED"].includes(o.status),
  ).length;

  function handleTriggerFailedPickup() {
    setError(null);
    const target =
      state.orders.find((o) => o.status === "AWAITING_PICKUP") ??
      state.orders.find((o) => o.status === "RETURN_RESCUE_NEEDED");
    if (!target) {
      setError("No return order available to simulate a failed pickup. Reset the demo first.");
      setMessage(null);
      return;
    }
    const result = failDoorstepPickup(state, target.id);
    if (result.error) {
      setError(result.error);
      setMessage(null);
      return;
    }
    setState(result.state);
    setMessage(
      `Simulated doorstep failure on ${target.item} — rescue banner is now live on the Customer tab.`,
    );
  }

  function handleSimulateExpiry() {
    setError(null);
    const ready = state.orders.find((o) => o.status === "READY_FOR_PICKUP");
    if (!ready) {
      setError("No parcel is waiting for pickup right now, so there is nothing to expire.");
      setMessage(null);
      return;
    }
    const patched = structuredClone(state);
    const target = patched.orders.find((o) => o.id === ready.id);
    if (target) target.expiresAt = new Date(Date.now() - 1000).toISOString();
    setState(expireReservations(patched));
    setMessage(`Simulated 48h expiry for ${ready.item} — PIN revoked, parcel flagged for hub return.`);
  }

  function handleReset() {
    resetDemo();
    setError(null);
    setMessage("Demo state reset to the seeded HackOdisha scenario.");
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">Bounzo control room</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#0F1E3D]">Ops &amp; Audit Log</h1>
          <p className="mt-1 text-sm text-slate-600">
            Every locker handover, timestamped. Live from the same demo state as Customer/Kiosk/Courier.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
          Simulated demo metrics
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/80 border border-slate-200 max-w-md">
        <button
          type="button"
          onClick={() => setSubView("audit")}
          aria-pressed={subView === "audit"}
          className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-extrabold transition active:scale-[0.98] ${
            subView === "audit" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          }`}
        >
          Ops &amp; Audit Ledger
        </button>
        <button
          type="button"
          onClick={() => setSubView("host")}
          aria-pressed={subView === "host"}
          className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-extrabold transition active:scale-[0.98] ${
            subView === "host" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600"
          }`}
        >
          Host Partner View
        </button>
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

      {subView === "host" ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 shadow-sm">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-800">
              Site host revenue &amp; footfall (demo estimates)
            </h2>
            <p className="mt-1.5 text-[11px] leading-snug text-indigo-900/80">
              Premises partners (tech parks, metro, hostels, cafes) provide space + power and earn per-parcel
              revenue share plus walk-in footfall. Figures below are illustrative demo estimates computed from
              seeded base volumes — not real earnings.
            </p>
            <p className="mt-3 text-2xl font-black text-[#0F1E3D]">
              ₹{state.lockers.reduce((acc, l) => acc + (HOST_STATS[l.id]?.baseMonthlyParcels ?? 0) * (HOST_STATS[l.id]?.revSharePerParcel ?? 0), 0).toLocaleString("en-IN")}
              <span className="ml-2 text-xs font-bold text-slate-500">est. monthly host payouts (6 hubs)</span>
            </p>
          </div>

          {state.lockers.map((locker) => {
            const stats = HOST_STATS[locker.id] ?? { revSharePerParcel: 10, monthlyFootfall: 0, baseMonthlyParcels: 0 };
            const live = state.orders.filter((o) => o.lockerId === locker.id).length;
            const parcels = stats.baseMonthlyParcels + live;
            return (
              <article key={locker.id} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-900 leading-snug">{locker.name}</h3>
                    <p className="text-[11px] text-slate-500">{locker.area} · {locker.kind} · {state.compartments.filter((c) => c.lockerId === locker.id).length} doors</p>
                  </div>
                  <span className="shrink-0 px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-700">
                    {locker.hours.includes("24/7") ? "24/7 LIVE" : "LIVE"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2">
                    <p className="text-xs font-black text-slate-900">₹{(parcels * stats.revSharePerParcel).toLocaleString("en-IN")}</p>
                    <p className="text-[9px] font-bold text-slate-500">₹{stats.revSharePerParcel}/parcel est.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2">
                    <p className="text-xs font-black text-indigo-700">{stats.monthlyFootfall.toLocaleString("en-IN")}</p>
                    <p className="text-[9px] font-bold text-slate-500">Monthly footfall</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-2">
                    <p className="text-xs font-black text-emerald-700">{parcels.toLocaleString("en-IN")}</p>
                    <p className="text-[9px] font-bold text-slate-500">Parcels handled</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-600">Free compartments</p>
              <p className="mt-1 text-2xl font-black text-emerald-700">{freeCount}<span className="text-sm text-slate-600 font-bold">/{state.compartments.length}</span></p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-600">Returns waiting</p>
              <p className="mt-1 text-2xl font-black text-amber-700">{returnsWaiting}</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-600">Rescues in motion</p>
              <p className="mt-1 text-2xl font-black text-rose-700">{rescues}</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-600">Refunds initiated</p>
              <p className="mt-1 text-2xl font-black text-emerald-700">{refundsInitiated}</p>
            </div>
          </div>

          {/* Occupancy per locker */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Occupancy by locker</h2>
            {state.lockers.map((locker) => {
              const comps = state.compartments.filter((c) => c.lockerId === locker.id);
              return (
                <article key={locker.id} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 leading-snug">{locker.name}</h3>
                      <p className="text-[11px] text-slate-500">{locker.area} · {comps.filter((c) => c.status === "free").length} free of {comps.length}</p>
                    </div>
                    <span className="shrink-0 px-2 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
                      {locker.kind.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {comps.map((c) => (
                      <span
                        key={c.id}
                        title={`${c.code} • ${c.status.replaceAll("_", " ")}`}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-bold ${STATUS_PILL[c.status]}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[c.status]}`} />
                        {c.code}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Demo controls */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Live demo controls</p>
            <button
              type="button"
              onClick={handleTriggerFailedPickup}
              className="w-full min-h-[48px] py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 border border-rose-600 text-white text-xs font-extrabold flex items-center justify-between gap-2 transition active:scale-[0.99]"
            >
              <span>1 · Trigger failed doorstep pickup (rescue demo)</span>
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleSimulateExpiry}
              className="w-full min-h-[48px] py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-500 border border-amber-500 text-[#0F1E3D] text-xs font-extrabold flex items-center justify-between gap-2 transition active:scale-[0.99]"
            >
              <span>2 · Simulate 48h pickup expiry</span>
              <ClockIcon className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-full min-h-[48px] py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-extrabold flex items-center justify-between gap-2 transition active:scale-[0.99]"
            >
              <span>3 · Reset demo state (bounzo-v1)</span>
              <RefreshCwIcon className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Append-only audit log */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">Append-only chain-of-custody log</h2>
              <span className="text-[10px] font-mono text-slate-600">{state.events.length} events</span>
            </div>
            <div className="space-y-2">
              {state.events.slice(0, 50).map((ev) => {
                const locker = state.lockers.find((l) => l.id === ev.lockerId);
                const comp = state.compartments.find((c) => c.id === ev.compartmentId);
                return (
                  <article key={ev.id} className="rounded-xl bg-white border border-slate-200 p-3 shadow-sm space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="font-mono font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">{ev.type}</span>
                      <span className="font-mono text-slate-600 shrink-0">
                        {new Date(ev.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        {comp ? ` • ${comp.code}` : ""}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug text-slate-700">{ev.note}</p>
                    <p className="text-[10px] text-slate-600">
                      Order: {ev.orderId ?? "—"} • Actor: {ev.actorRole}{locker ? ` • ${locker.name}` : ""}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
