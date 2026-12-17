"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";

export type SummaryExercise = {
  name: string;
  sets: { weight: number | null; reps: number | null }[];
  minutes: number | null;
  record: null | { kind: "weight" | "e1rm"; value: number; previous: number };
};

export type WorkoutSummaryData = {
  sessionId: string;
  dayName: string;
  routineName: string;
  durationSeconds: number;
  exercises: SummaryExercise[];
};

const fmt = (n: number, digits = 1) =>
  n.toLocaleString("es-ES", { maximumFractionDigits: digits });

function duration(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function WorkoutSummary({ data }: { data: WorkoutSummaryData }) {
  const strength = data.exercises.filter((e) => e.sets.length);
  const totalSets = strength.reduce((t, e) => t + e.sets.length, 0);
  const volume = strength.reduce(
    (t, e) => t + e.sets.reduce((v, s) => v + (s.weight ?? 0) * (s.reps ?? 0), 0),
    0,
  );
  const records = data.exercises.filter((e) => e.record);

  const stats = [
    { label: "Duración", value: duration(data.durationSeconds) },
    { label: "Series", value: String(totalSets) },
    { label: "Kilos movidos", value: volume >= 1000 ? `${fmt(volume / 1000)} t` : `${fmt(volume, 0)} kg` },
    { label: "Récords", value: String(records.length) },
  ];

  return (
    <div className="flex flex-col gap-6 pb-6">
      <div className="flex flex-col items-center pt-4 text-center animate-subir">
        <span className="flex h-14 w-14 items-center justify-center border-[1.5px] border-ink text-ink">
          <Icon name="check" className="h-8 w-8" strokeWidth={2.4} />
        </span>
        <h1 className="page-title mt-4">Entreno guardado</h1>
        <p className="mt-1 text-[15px] text-ink-mute">
          {data.dayName}
          {data.routineName ? ` · ${data.routineName}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 animate-subir [animation-delay:80ms] sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4">
            <div className="text-[13px] text-ink-mute">{s.label}</div>
            <div className="mt-1.5 text-[24px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {records.length > 0 && (
        <section className="panel p-4 animate-subir [animation-delay:160ms] sm:p-5">
          <h2 className="section-title flex items-center gap-2">
            <Icon name="trophy" className="h-5 w-5 text-warning" />
            Récords de hoy
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {records.map((e) => (
              <li key={e.name} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-[15px] text-ink">{e.name}</span>
                <span className="shrink-0 text-right text-[13px] text-ink-mute">
                  <span className="text-[15px] font-semibold tabular-nums text-ink">
                    {fmt(e.record!.value)} kg
                  </span>
                  <br />
                  {e.record!.kind === "weight" ? "peso máximo" : "fuerza estimada"} · antes {fmt(e.record!.previous)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel p-4 animate-subir [animation-delay:220ms] sm:p-5">
        <h2 className="section-title">Lo que has hecho</h2>
        <ul className="mt-2 divide-y divide-border">
          {data.exercises.map((e) => (
            <li key={e.name} className="py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] font-medium text-ink">{e.name}</span>
                {e.record && (
                  <span className="shrink-0 border border-signal px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-signal">
                    Récord
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[13px] tabular-nums text-ink-mute">
                {e.minutes != null
                  ? `${e.minutes} min`
                  : e.sets
                      .map((s) =>
                        s.weight != null && s.reps != null
                          ? `${fmt(s.weight)}×${s.reps}`
                          : s.reps != null
                            ? `${s.reps} reps`
                            : `${fmt(s.weight ?? 0)} kg`,
                      )
                      .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link href="/dashboard" replace className="button-primary flex-1">
          Volver al inicio
        </Link>
        <Link href={`/history/${data.sessionId}`} replace className="button-secondary flex-1">
          Ver en el diario
        </Link>
      </div>
    </div>
  );
}
