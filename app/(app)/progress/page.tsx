"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  useActiveRoutineDays,
  useExerciseProgress,
  useExercisesWithLogs,
} from "@/lib/queries/progress";
import { PageIntro } from "@/components/PageIntro";
import { BodyweightCard } from "@/components/progress/BodyweightCard";

const RANGES = [
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "Todo", days: 0 },
];

export default function ProgressPage() {
  const { data: allExercises, isLoading } = useExercisesWithLogs();
  const { data: routineDays } = useActiveRoutineDays();
  const [dayId, setDayId] = useState("all");
  const [selected, setSelected] = useState("");
  // Solo los días con algún ejercicio registrado tienen sentido como filtro.
  const dayFilters = (routineDays ?? []).filter((d) =>
    (allExercises ?? []).some((e) => d.exerciseIds.includes(e.exercise_id)),
  );
  const activeDay = dayFilters.find((d) => d.id === dayId);
  const exercises = activeDay
    ? (allExercises ?? [])
        .filter((e) => activeDay.exerciseIds.includes(e.exercise_id))
        .sort(
          (a, b) =>
            activeDay.exerciseIds.indexOf(a.exercise_id) -
            activeDay.exerciseIds.indexOf(b.exercise_id),
        )
    : allExercises;
  const [days, setDays] = useState(90);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (
      exercises &&
      exercises.length &&
      !exercises.some((e) => e.exercise_id === selected)
    )
      setSelected(exercises[0].exercise_id);
  }, [exercises, selected]);

  const { data: prog } = useExerciseProgress(selected, days);

  if (!isLoading && allExercises && allExercises.length === 0) {
    return (
      <div className="flex flex-col gap-8">
        <PageIntro title="Datos" description="Tu evolución aparece cuando registras sesiones." />
        <div className="panel p-8 text-center">
          <p className="text-ink-mute">Aún no hay datos.</p>
          <p className="mt-1 text-sm text-ink-faint">
            Registra una sesión de entreno y tu progreso aparecerá aquí.
          </p>
        </div>
        <BodyweightCard />
      </div>
    );
  }

  const stats = [
    { label: "Máx. estimado", value: prog ? `${prog.prE1rm}` : "—", unit: "kg" },
    { label: "Mejor peso", value: prog ? `${prog.bestWeight}` : "—", unit: "kg" },
    { label: "Sesiones", value: prog ? `${prog.sessions}` : "—", unit: "" },
    {
      label: "Tonelaje",
      value: prog ? `${(prog.totalVolume / 1000).toFixed(1)}` : "—",
      unit: "t",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageIntro title="Datos" description="Cargas, récords y peso corporal." />

      {dayFilters.length > 1 && (
        <div>
          <p className="rule-label">Entreno</p>
          <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar">
            {[{ id: "all", label: "Todos" }, ...dayFilters].map((d) => (
              <button
                key={d.id}
                onClick={() => setDayId(d.id)}
                aria-pressed={dayId === d.id}
                className={`min-h-10 shrink-0 border px-4 text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  dayId === d.id
                    ? "border-ink bg-ink text-accent-ink"
                    : "border-border-strong text-ink-mute hover:border-ink hover:text-ink"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="field sm:max-w-md"
        >
          {(exercises ?? []).map((ex) => (
            <option key={ex.exercise_id} value={ex.exercise_id}>
              {ex.name}
            </option>
          ))}
        </select>
        <div className="flex border border-ink">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={
                days === r.days
                  ? "min-h-10 flex-1 bg-ink px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-ink"
                  : "min-h-10 flex-1 px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-mute"
              }
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="border-b border-border py-3 pr-3 [&:nth-child(odd)]:border-r [&:nth-child(even)]:pl-4">
            <div className="rule-label">{s.label}</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-[30px] tabular-nums tracking-[-0.01em] text-ink">
                {s.value}
              </span>
              {s.unit && (
                <span className="text-[13px] text-ink-faint">
                  {s.unit}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t-[1.5px] border-ink pt-4">
        <p className="section-title">Máximo estimado a 1 repetición</p>
        <p className="mb-4 mt-1 text-[14px] text-ink-mute">
          Lo que podrías levantar una sola vez, calculado con tu mejor serie de cada día.
        </p>
        {mounted && prog && prog.points.length > 1 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={prog.points}
              margin={{ top: 5, right: 8, bottom: 0, left: -16 }}
            >
              <CartesianGrid stroke="#e2dccf" vertical={false} />
              <XAxis
                dataKey="day"
                tickFormatter={(d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`}
                stroke="#736d62"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#161513" }}
              />
              <YAxis
                stroke="#736d62"
                fontSize={11}
                width={40}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#faf8f3",
                  border: "1px solid #161513",
                  borderRadius: 0,
                  boxShadow: "none",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(22,21,19,0.05)" }}
                labelStyle={{ color: "#736d62" }}
                itemStyle={{ color: "#161513" }}
                formatter={(v: number) => [`${v} kg`, "Máx. estimado"]}
              />
              <Bar dataKey="e1rm" maxBarSize={22} isAnimationActive={false}>
                {prog.points.map((_: unknown, i: number) => (
                  <Cell
                    key={i}
                    fill={i === prog.points.length - 1 ? "#b8321f" : "#161513"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-[180px] items-center justify-center text-center text-[13px] text-ink-faint">
            {prog && prog.points.length === 1
              ? "Solo una sesión todavía"
              : "Sin datos en este rango"}
          </div>
        )}
      </div>
      <BodyweightCard />
    </div>
  );
}
