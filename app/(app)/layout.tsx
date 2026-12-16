import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "@/components/AppHeader";
import { NavTracker } from "@/components/BackLink";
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
      <AppHeader />

      <main className="flex-1 px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 [&:has([data-session])]:pb-0 [&:has([data-session])]:pt-0">
        {children}
      </main>

      <BottomNav />
      <NavTracker />
    </div>
  );
}
