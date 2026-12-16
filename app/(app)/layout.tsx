import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/components/icons";
import { BottomNav } from "@/components/BottomNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-bg/85 px-4 pb-2.5 pt-[calc(10px+env(safe-area-inset-top))] backdrop-blur-xl backdrop-saturate-150 sm:px-6">
        <Link
          href="/dashboard"
          className="flex min-h-11 items-center gap-2.5"
          aria-label="Training Log, inicio"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-ink text-white">
            <Icon name="technique" className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
            Training Log
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/exercises"
            aria-label="Técnica: biblioteca de ejercicios"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <Icon name="technique" className="h-[22px] w-[22px]" />
          </Link>
          <Link
            href="/profile"
            aria-label="Perfil"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <Icon name="profile" className="h-[22px] w-[22px]" />
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}
