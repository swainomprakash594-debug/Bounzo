"use client";

import { useStore } from "@/lib/store";

export default function OpsPage() {
  const { state, hydrated, resetDemo } = useStore();

  return (
    <section>
      <h1 className="text-3xl font-extrabold text-[#0F1E3D]">Ops</h1>
      <p className="mt-2 text-slate-600">
        Step 2 check: the data layer is loaded. The full dashboard arrives in a later step.
      </p>

      {!hydrated ? (
        <p className="mt-6 text-sm text-slate-500">Loading demo state…</p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Lockers</p>
            <p className="mt-1 text-3xl font-black text-[#0F1E3D]">{state.lockers.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Compartments</p>
            <p className="mt-1 text-3xl font-black text-[#0F1E3D]">{state.compartments.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Orders</p>
            <p className="mt-1 text-3xl font-black text-[#0F1E3D]">{state.orders.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Events</p>
            <p className="mt-1 text-3xl font-black text-emerald-600">{state.events.length}</p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={resetDemo}
        className="mt-6 px-4 py-2.5 rounded-xl bg-[#0F1E3D] text-white text-sm font-bold hover:bg-slate-800 active:scale-[0.98] transition"
      >
        Reset demo data
      </button>
      <p className="mt-3 text-xs text-slate-500">
        Reset restores the seeded lockers, orders and event log (stored locally in your browser).
      </p>
    </section>
  );
}
