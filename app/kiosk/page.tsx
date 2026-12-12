import Link from "next/link";

const LOCKERS = [
  { id: "locker-1", name: "Office Gate Locker", area: "Tech Park Main Gate" },
  { id: "locker-2", name: "Hostel Main Gate Locker", area: "Near Block C" },
  { id: "locker-3", name: "Metro Station Exit 2 Locker", area: "Concourse level" },
];

export default function KioskPage() {
  return (
    <section>
      <h1 className="text-3xl font-extrabold text-[#0F1E3D]">Kiosk</h1>
      <p className="mt-2 text-slate-600">
        Choose a locker terminal to simulate the physical kiosk.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {LOCKERS.map((locker) => (
          <Link
            key={locker.id}
            href={`/kiosk/${locker.id}`}
            className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-amber-400 hover:-translate-y-0.5 transition"
          >
            <p className="font-extrabold text-[#0F1E3D]">{locker.name}</p>
            <p className="mt-1 text-sm text-slate-500">{locker.area}</p>
            <p className="mt-3 text-xs font-bold text-amber-600">
              Open kiosk terminal →
            </p>
          </Link>
        ))}
      </div>
      <p className="mt-4 inline-flex px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
        Terminal screens coming in a later step
      </p>
    </section>
  );
}
