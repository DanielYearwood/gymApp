import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { ProfileEditor } from "@/components/profile/ProfileEditor";
import { LogoutButton } from "@/components/LogoutButton";

export default async function ProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, email, unit_system")
    .eq("id", user!.id)
    .single();
  const { data: latestWeight } = await supabase
    .from("bodyweight_logs")
    .select("weight_kg")
    .eq("owner_id", user!.id)
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const name = profile?.display_name || profile?.username || "Atleta";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 animate-subir">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#dbe8fb] text-2xl font-semibold text-[#1e3a6e]">
          {initial}
        </div>
        <div className="min-w-0">
          <h1 className="page-title truncate">{name}</h1>
          <p className="truncate text-[13px] text-ink-mute">
            @{profile?.username ?? "usuario"} · {profile?.email ?? "sin email"}
          </p>
        </div>
      </div>

      <ProfileEditor
        userId={user!.id}
        initialName={name}
        initialUnits={profile?.unit_system === "imperial" ? "imperial" : "metric"}
        initialWeight={latestWeight?.weight_kg ?? null}
      />

      <Link
        href="/exercises"
        className="panel flex min-h-14 items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-2"
      >
        <span>
          <span className="block text-[15px] font-medium text-ink">Técnica</span>
          <span className="block text-[13px] text-ink-mute">Biblioteca de ejercicios</span>
        </span>
        <span className="text-ink-mute" aria-hidden>›</span>
      </Link>

      <LogoutButton />
    </div>
  );
}
