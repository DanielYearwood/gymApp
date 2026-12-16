"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Inicio", icon: "home" },
  { href: "/routines", label: "Plan", icon: "plan" },
  { href: "/progress", label: "Progreso", icon: "progress" },
  { href: "/history", label: "Diario", icon: "diary" },
  { href: "/coach", label: "Coach", icon: "coach" },
];

export function BottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/workout/")) return null;

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {items.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 pt-1.5 text-[11px] font-medium transition-colors ${
                active ? "text-ink" : "text-ink-mute hover:text-ink"
              }`}
            >
              <Icon
                name={item.icon}
                className="h-6 w-6"
                strokeWidth={active ? 2.2 : 1.7}
              />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
