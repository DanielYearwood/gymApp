import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Icon, IconTile, type IconName } from "@/components/icons";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, username")
    .eq("id", user!.id)
    .single();

  const name = profile?.display_name || profile?.username || "Atleta";
  const { data: activeRoutine } = await supabase
    .from("routines")
    .select("id, name, routine_days(id, name, position)")
    .eq("owner_id", user!.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const days = [...((activeRoutine as any)?.routine_days ?? [])].sort(
    (a: any, b: any) => a.position - b.position,
  );
  const { data: latestSession } = await supabase
    .from("workout_sessions")
    .select("routine_day_id, performed_at")
    .eq("owner_id", user!.id)
    .order("performed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const previousIndex = days.findIndex(
    (day: any) => day.id === latestSession?.routine_day_id,
  );
  const nextDay = days.length
    ? days[previousIndex >= 0 ? (previousIndex + 1) % days.length : 0]
    : null;
  const trainHref = nextDay ? `/workout/${nextDay.id}` : "/routines";

  // Esta semana (lunes a domingo, hora local del servidor aproximada).
  const now = new Date();
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const { count: weekSessions } = await supabase
    .from("workout_sessions")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user!.id)
    .gte("performed_at", monday.toISOString());

  const { data: lastWeight } = await supabase
    .from("bodyweight_logs")
    .select("weight_kg, measured_at")
    .eq("owner_id", user!.id)
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const today = now.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Madrid",
  });
  const lastLabel = latestSession?.performed_at
    ? new Date(latestSession.performed_at).toLocaleDateString("es-ES", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "Europe/Madrid",
      })
    : "—";

  const shortcuts: { href: string; title: string; desc: string; icon: IconName; color: string }[] = [
    { href: "/routines", title: "Plan", desc: "Consulta y ajusta cada día", icon: "plan", color: "#0a72e8" },
    { href: "/progress", title: "Progreso", desc: "Cargas, récords y peso", icon: "progress", color: "#1f9d55" },
    { href: "/history", title: "Diario", desc: "Revisa y corrige sesiones", icon: "diary", color: "#e0701a" },
    { href: "/exercises", title: "Técnica", desc: "Cómo se hace cada ejercicio", icon: "technique", color: "#8e8e93" },
    { href: "/coach", title: "Coach", desc: "Pregunta sobre tu rutina", icon: "coach", color: "#5e5ce6" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="animate-subir">
        <p className="kicker first-letter:uppercase">{today}</p>
        <h1 className="page-title">Hola, {name}</h1>
      </div>

      <section className="panel overflow-hidden animate-subir [animation-delay:60ms]">
        <div className="p-5 sm:p-6">
          <p className="text-[13px] font-medium text-ink-mute">
            {nextDay ? "Toca hoy" : "Sin rutina activa"}
          </p>
          <h2 className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            {nextDay?.name ?? "Prepara tu plan"}
          </h2>
          <p className="mt-1 text-[15px] text-ink-mute">
            {activeRoutine?.name
              ? `${activeRoutine.name} · se guarda solo aunque salgas`
              : "Crea una rutina para empezar a registrar."}
          </p>
          <Link href={trainHref} className="button-primary mt-5 w-full sm:w-auto">
            <Icon name="play" className="h-4 w-4" />
            {nextDay ? "Empezar entreno" : "Ir al plan"}
          </Link>
        </div>
        {days.length > 1 && (
          <div className="flex gap-2 overflow-x-auto border-t border-border bg-surface-2 px-5 py-3 no-scrollbar sm:px-6">
            {days.map((d: any) => (
              <Link
                key={d.id}
                href={`/workout/${d.id}`}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  d.id === nextDay?.id
                    ? "bg-ink text-white"
                    : "bg-surface text-ink shadow-[inset_0_0_0_1px_var(--border)] hover:bg-surface-3"
                }`}
              >
                {d.name.replace(/^Día\s*(\d+)\s*[—-]\s*/i, "D$1 · ")}
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-3 gap-3 animate-subir [animation-delay:120ms]">
        <div className="panel p-4">
          <div className="text-[13px] text-ink-mute">Esta semana</div>
          <div className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums text-ink">
            {weekSessions ?? 0}
            <span className="ml-1 text-[13px] font-normal text-ink-mute">
              {weekSessions === 1 ? "sesión" : "sesiones"}
            </span>
          </div>
        </div>
        <div className="panel p-4">
          <div className="text-[13px] text-ink-mute">Último entreno</div>
          <div className="mt-1.5 text-[17px] font-semibold leading-tight text-ink first-letter:uppercase">
            {lastLabel}
          </div>
        </div>
        <Link href="/progress" className="panel p-4 transition-colors hover:bg-surface-2">
          <div className="text-[13px] text-ink-mute">Peso</div>
          <div className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums text-ink">
            {lastWeight
              ? Number(lastWeight.weight_kg).toLocaleString("es-ES", { maximumFractionDigits: 1 })
              : "—"}
            {lastWeight && <span className="ml-1 text-[13px] font-normal text-ink-mute">kg</span>}
          </div>
        </Link>
      </div>

      <nav aria-label="Secciones" className="panel overflow-hidden animate-subir [animation-delay:180ms]">
        <ul className="divide-y divide-border">
          {shortcuts.map((s) => (
            <li key={s.href}>
              <Link href={s.href} className="flex min-h-[60px] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-2 active:bg-surface-3">
                <IconTile name={s.icon} color={s.color} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-ink">{s.title}</span>
                  <span className="block truncate text-[13px] text-ink-mute">{s.desc}</span>
                </span>
                <Icon name="chevron" className="h-4 w-4 text-ink-faint" strokeWidth={2.2} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
