import Link from "next/link";
import { createClient } from "@/lib/supabase/server";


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

  const rawName = profile?.display_name || profile?.username || "Atleta";
  const name = rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();
  const { data: activeRoutine } = await supabase
    .from("routines")
    .select("id, name, routine_days(id, name, position, routine_exercises(count))")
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
  const { data: weekRows } = await supabase
    .from("workout_sessions")
    .select("performed_at")
    .eq("owner_id", user!.id)
    .gte("performed_at", monday.toISOString());
  const weekSessions = weekRows?.length ?? 0;
  const dayIndex = (iso: string) => {
    const d = new Date(
      new Date(iso).toLocaleString("en-US", { timeZone: "Europe/Madrid" }),
    );
    return (d.getDay() + 6) % 7;
  };
  const trainedDays = new Set((weekRows ?? []).map((r: any) => dayIndex(r.performed_at)));
  const todayIndex = dayIndex(now.toISOString());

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

  const weekLetters = ["L", "M", "X", "J", "V", "S", "D"];
  const fmtKg = (n: number) =>
    n.toLocaleString("es-ES", { maximumFractionDigits: 1 });

  return (
    <div className="flex flex-col gap-8 pt-2">
      <div className="animate-subir">
        <p className="kicker">{today}</p>
        <h1 className="page-title mt-2">Hola, {name}.</h1>
      </div>

      <section className="animate-subir border-t-[1.5px] border-ink pt-4 [animation-delay:60ms]">
        <p className="kicker-accent">{nextDay ? "Hoy toca" : "Sin rutina activa"}</p>
        <h2 className="mt-2 font-display text-[30px] leading-[1.05] tracking-[-0.015em] text-ink">
          {nextDay?.name?.replace(/^Día\s*\w+\s*[—-]\s*/i, "") ?? "Prepara tu plan"}
        </h2>
        <p className="mt-1.5 text-[15px] text-ink-mute">
          {nextDay
            ? `${nextDay.name.match(/^Día\s*\w+/i)?.[0] ?? "Siguiente"} · ${activeRoutine?.name ?? ""}`
            : "Crea una rutina para empezar a registrar."}
        </p>
        <Link
          href={trainHref}
          className="mt-5 flex min-h-[54px] w-full items-center justify-between bg-ink px-5 text-[13px] font-semibold uppercase tracking-[0.12em] text-accent-ink transition-colors active:bg-accent-press"
        >
          <span>{nextDay ? "Empezar entreno" : "Ir al plan"}</span>
          <span aria-hidden className="text-[18px]">→</span>
        </Link>
      </section>

      {days.length > 1 && (
        <section aria-label="Días de la rutina" className="animate-subir [animation-delay:90ms]">
          <p className="rule-label">Días</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {days.map((d: any) => {
              const isNext = d.id === nextDay?.id;
              const num = d.name.match(/^Día\s*(\w+)/i)?.[1];
              const title = d.name.replace(/^Día\s*\w+\s*[—-]\s*/i, "").replace(/\s*\(.*\)\s*$/, "");
              const count = d.routine_exercises?.[0]?.count ?? 0;
              return (
                <li key={d.id}>
                  <Link
                    href={`/workout/${d.id}`}
                    aria-current={isNext ? "true" : undefined}
                    className={`flex h-full min-h-[88px] flex-col justify-between border p-3 transition-colors active:bg-surface-3 ${
                      isNext ? "border-[1.5px] border-ink bg-surface" : "border-border-strong bg-surface hover:border-ink"
                    }`}
                  >
                    <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-mute">
                      <span>{num ? `Día ${num}` : "Opcional"}</span>
                      {isNext && <span className="text-signal">Hoy</span>}
                    </span>
                    <span className="mt-1 font-display text-[18px] leading-tight text-ink">{title}</span>
                    <span className="mt-1 text-[13px] text-ink-mute">
                      {count} {count === 1 ? "ejercicio" : "ejercicios"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-label="Esta semana" className="animate-subir [animation-delay:120ms]">
        <div className="flex items-baseline justify-between">
          <p className="rule-label">Esta semana</p>
          <p className="text-[14px] text-ink-mute">
            {weekSessions} {weekSessions === 1 ? "entreno" : "entrenos"}
          </p>
        </div>
        <ol className="mt-3 grid grid-cols-7 border-y border-border py-3 text-center">
          {weekLetters.map((l, i) => (
            <li key={l} className="flex flex-col items-center gap-1.5">
              <span
                className={`text-[14px] font-semibold ${
                  i === todayIndex
                    ? "border-b-2 border-signal text-ink"
                    : trainedDays.has(i)
                      ? "text-ink"
                      : "text-ink-faint"
                }`}
              >
                {l}
              </span>
              <span
                aria-label={trainedDays.has(i) ? "entrenado" : undefined}
                className={`h-1.5 w-1.5 rounded-full ${trainedDays.has(i) ? "bg-ink" : "bg-transparent"}`}
              />
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-2 animate-subir [animation-delay:150ms]">
        <div className="border-r border-border pr-4">
          <p className="rule-label">Último entreno</p>
          <p className="mt-1.5 font-display text-[24px] leading-tight text-ink first-letter:uppercase">
            {lastLabel}
          </p>
        </div>
        <Link href="/progress" className="pl-4">
          <p className="rule-label">Peso</p>
          <p className="mt-1.5 font-display text-[24px] leading-tight tabular-nums text-ink">
            {lastWeight ? fmtKg(Number(lastWeight.weight_kg)) : "—"}
            {lastWeight && <span className="ml-1 font-sans text-[14px] text-ink-mute">kg</span>}
          </p>
        </Link>
      </div>

    </div>
  );
}
