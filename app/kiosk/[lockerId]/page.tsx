import { Suspense } from "react";
import KioskTerminal from "@/components/KioskTerminal";

async function KioskRoute({ params }: { params: Promise<{ lockerId: string }> }) {
  const { lockerId } = await params;
  return <KioskTerminal lockerId={lockerId} />;
}

export default function KioskTerminalPage({
  params,
}: {
  params: Promise<{ lockerId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <p className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-500">
          Loading kiosk…
        </p>
      }
    >
      <KioskRoute params={params} />
    </Suspense>
  );
}
