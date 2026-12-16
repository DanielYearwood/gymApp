"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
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
  const { data: exercises, isLoading } = useExercisesWithLogs();
  const [selected, setSelected] = useState("");
  const [days, setDays] = useState(90);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (exercises && exercises.length && !selected)
      setSelected(exercises[0].exercise_id);
  }, [exercises, selected]);

  const { data: prog } = useExerciseProgress(selected, days);

  if (!isLoading && exercises && exercises.length === 0) {
    return (
      <div className="flex flex-col gap-8">
        <PageIntro title="Progreso" description="Tu evolución aparece cuando registras sesiones." />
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
    { label: "PR e1RM", value: prog ? `${prog.prE1rm}` : "—", unit: "kg" },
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
      <PageIntro title="Progreso" description="Cargas, récords y peso corporal." />

      <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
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
        <div className="flex gap-0.5 rounded-lg bg-surface-3 p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={
                days === r.days
                  ? "min-h-9 rounded-md bg-surface px-3 text-[13px] font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                  : "min-h-9 rounded-md px-3 text-[13px] font-medium text-ink-mute"
              }
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4">
            <div className="text-[13px] text-ink-mute">{s.label}</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-ink">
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

      <div className="panel p-4 sm:p-6">
        <p className="mb-4 section-title">Fuerza estimada (e1RM)</p>
        {mounted && prog && prog.points.length > 1 ? (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart
              data={prog.points}
              margin={{ top: 5, right: 8, bottom: 0, left: -16 }}
            >
              <CartesianGrid stroke="#ececf0" vertical={false} />
              <XAxis
                dataKey="day"
                tickFormatter={(d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`}
                stroke="#6e6e73"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: "#e3e3e8" }}
              />
              <YAxis
                stroke="#6e6e73"
                fontSize={10}
                width={40}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #e3e3e8",
                  borderRadius: 10,
                  boxShadow: "0 10px 15px -3px rgba(0,0,0,0.08)",
                  fontSize: 12,
                }}
                labelStyle={{ color: "#6e6e73" }}
                itemStyle={{ color: "#1d2430" }}
                formatter={(v: number) => [`${v} kg`, "e1RM"]}
              />
              <Line
                type="monotone"
                dataKey="e1rm"
                stroke="#0066cc"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#0066cc", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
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
