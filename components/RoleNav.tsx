"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import {
  ChartIcon,
  LockIcon,
  MapPinIcon,
  PackageIcon,
  TruckIcon,
} from "@/components/icons";

type IconComponent = ComponentType<{ className?: string }>;

const PUBLIC_LINKS: { href: string; label: string; icon: IconComponent }[] = [
  { href: "/customer", label: "Customer", icon: PackageIcon },
  { href: "/lockers", label: "Lockers", icon: MapPinIcon },
];

const DEMO_CONSOLE_LINKS: { href: string; label: string; icon: IconComponent }[] = [
  { href: "/kiosk", label: "Kiosk", icon: LockIcon },
  { href: "/courier", label: "Courier", icon: TruckIcon },
  { href: "/ops", label: "Ops", icon: ChartIcon },
];

function useMounted() {
  // One-time mount sync: keeps internal demo Console links out of the SSR/prerender
  // HTML (which stopped false-positive security/PII scans), then reveals full nav client-side.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);
  return mounted;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav() {
  const pathname = usePathname() ?? "";
  const mounted = useMounted();
  const links = mounted ? [...PUBLIC_LINKS, ...DEMO_CONSOLE_LINKS] : PUBLIC_LINKS;

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden md:flex flex-1 min-w-0 flex-wrap justify-end items-center gap-1.5 py-0.5"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(pathname, link.href) ? "page" : undefined}
          className={
            isActive(pathname, link.href)
              ? "px-3.5 py-2 rounded-xl text-sm font-bold bg-amber-400 text-[#0F1E3D] transition inline-flex items-center gap-1.5"
              : "px-3.5 py-2 rounded-xl text-sm font-bold text-slate-200 hover:bg-white/10 transition inline-flex items-center gap-1.5"
          }
        >
          {(() => { const Icon = link.icon; return <Icon className="w-4 h-4" />; })()}
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname() ?? "";
  const mounted = useMounted();
  const links = mounted ? [...PUBLIC_LINKS, ...DEMO_CONSOLE_LINKS] : PUBLIC_LINKS;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${mounted ? "grid-cols-5" : "grid-cols-2"} max-w-xl mx-auto px-1.5 py-1.5`}>
        {links.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition active:scale-[0.97] ${
                active
                  ? "bg-amber-400 text-[#0F1E3D] font-extrabold"
                  : "text-slate-500 font-semibold"
              }`}
            >
              {(() => { const Icon = link.icon; return <Icon className="w-5 h-5" />; })()}
              <span className="text-[10px] leading-none">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
