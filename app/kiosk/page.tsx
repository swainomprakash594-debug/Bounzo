"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

export default function KioskPage() {
  const { state, hydrated } = useStore();

  return (
    <section className="mx-auto w-full max-w-5xl">
      <h1 className="text-3xl font-extrabold text-[#0F1E3D]">Kiosk</h1>
      <p className="mt-2 text-slate-600">
        Choose a locker terminal to simulate its touchscreen kiosk.
      </p>

      {!hydrated ? (
        <p className="mt-6 text-sm text-slate-500">Loading lockers…</p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.lockers.map((locker) => {
            const comps = state.compartments.filter((c) => c.lockerId === locker.id);
            const free = comps.filter((c) => c.status === "free").length;
            const busy = comps.length - free;
            return (
              <Link
                key={locker.id}
                href={`/kiosk/${locker.id}`}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-amber-400 hover:-translate-y-0.5 transition active:scale-[0.99]"
              >
                <p className="font-extrabold text-[#0F1E3D]">{locker.name}</p>
                <p className="mt-1 text-sm text-slate-500">{locker.area}</p>
                <p className="mt-3 text-xs font-bold text-slate-600">
                  {free} free · {busy} in use · {comps.length} doors
                </p>
                <p className="mt-2 text-xs font-bold text-amber-600">Open terminal →</p>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
