import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { DesktopNav, MobileBottomNav } from "@/components/RoleNav";

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full flex flex-col bg-slate-50">
      <header className="bg-[#0F1E3D] text-white sticky top-0 z-40 shadow">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link href="/customer" className="flex items-center gap-2.5 shrink-0">
            <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 p-0.5 shadow">
              <Image
                src="/logo-mark.png"
                alt="Bounzo logo"
                width={42}
                height={38}
                className="h-full w-auto object-contain"
                priority
              />
            </span>
            <span className="leading-none">
              <span className="block font-extrabold text-lg tracking-tight">
                Bounzo{" "}
                <span className="align-middle text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/15 text-amber-300">
                  24/7
                </span>
              </span>
              <span className="block text-[11px] text-slate-300 mt-0.5">
                Smart lockers for delivery &amp; returns
              </span>
            </span>
          </Link>

          <Suspense fallback={<div className="hidden md:block flex-1 min-w-0 h-10" aria-hidden />}>
            <DesktopNav />
          </Suspense>

          <span className="hidden md:inline-flex shrink-0 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wide">
            Demo Sim
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 pt-8 pb-28 md:pb-8">{children}</main>

      <footer className="border-t border-slate-200 bg-white mb-16 md:mb-0">
        <p className="max-w-6xl mx-auto px-4 py-3 text-[11px] text-slate-500">
          Bounzo — HackOdisha 6.0 · Team 404_DUO · Simulated demo data
        </p>
      </footer>

      <Suspense fallback={<div className="fixed bottom-0 inset-x-0 h-[64px] bg-white border-t border-slate-200 md:hidden" aria-hidden />}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}
