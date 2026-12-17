"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppHeader() {
  const pathname = usePathname();
  // El modo entreno tiene su propia cabecera con el cronómetro.
  if (pathname.startsWith("/workout/")) return null;

  return (
    <header className="sticky top-0 z-20 bg-bg px-4 pt-[env(safe-area-inset-top)] sm:px-6">
      <div className="flex min-h-[52px] items-center justify-between border-b border-border">
        <Link
          href="/dashboard"
          className="flex min-h-11 items-center font-display text-[21px] tracking-[-0.01em] text-ink"
          aria-label="Training Log, inicio"
        >
          Training Log
        </Link>
        <div className="flex items-center gap-5 text-[12px] font-semibold uppercase tracking-[0.08em]">
          <Link
            href="/exercises"
            className={`flex min-h-11 items-center transition-colors hover:text-ink ${
              pathname.startsWith("/exercises") ? "text-ink" : "text-ink-mute"
            }`}
          >
            Técnica
          </Link>
          <Link
            href="/profile"
            className={`flex min-h-11 items-center transition-colors hover:text-ink ${
              pathname.startsWith("/profile") ? "text-ink" : "text-ink-mute"
            }`}
          >
            Perfil
          </Link>
        </div>
      </div>
    </header>
  );
}
