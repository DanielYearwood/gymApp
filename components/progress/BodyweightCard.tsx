"use client";

import { useEffect, useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  useBodyweight,
  useDeleteBodyweight,
  useSaveBodyweight,
} from "@/lib/queries/bodyweight";

const fmtDay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const fmtKg = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 1 });

function today() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function BodyweightCard() {
  const { data, isLoading } = useBodyweight();
  const save = useSaveBodyweight();
  const remove = useDeleteBodyweight();
  const [weight, setWeight] = useState("");
  const [date, setDate] = useState(today);
  const [message, setMessage] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const entries = data ?? [];
  const latest = entries.at(-1);
  const first = entries[0];
  const change = latest && first && entries.length > 1 ? latest.weight_kg - first.weight_kg : null;
  const recent = [...entries].reverse();

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    const kg = Number.parseFloat(weight.replace(",", "."));
    if (!Number.isFinite(kg) || kg < 20 || kg > 400) {
      setMessage("Escribe un peso entre 20 y 400 kg.");
      return;
    }
    if (!date || date > today()) {
      setMessage("La fecha no puede ser futura.");
      return;
    }
    setMessage("");
    try {
      await save.mutateAsync({ date, kg });
      setWeight("");
      setDate(today());
      setMessage("Peso guardado.");
    } catch {
      setMessage("No se pudo guardar. Comprueba la conexión y vuelve a intentarlo.");
    }
  }

  return (
    <section className="panel p-4 sm:p-6" aria-labelledby="bw-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="bw-title" className="section-title">
            Peso corporal
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-mute">
            Una medición por día. Mejor en ayunas y a la misma hora.
          </p>
        </div>
        {latest && (
          <div className="text-right">
            <div className="text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink">
              {fmtKg(latest.weight_kg)}
              <span className="ml-1 text-[13px] font-normal text-ink-mute">kg</span>
            </div>
            {change !== null && (
              <div className="mt-1 text-[13px] tabular-nums text-ink-mute">
                {change > 0 ? "+" : ""}
                {fmtKg(change)} kg desde {fmtDay(first!.measured_at)}
              </div>
            )}
          </div>
        )}
      </div>

      {mounted && entries.length > 1 && (
        <div className="mt-4">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={entries} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
              <XAxis
                dataKey="measured_at"
                tickFormatter={fmtDay}
                stroke="#736d62"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#161513" }}
                minTickGap={24}
              />
              <YAxis
                stroke="#736d62"
                fontSize={11}
                width={44}
                tickLine={false}
                axisLine={false}
                domain={["dataMin - 1", "dataMax + 1"]}
                tickFormatter={(v: number) => fmtKg(v)}
              />
              <Tooltip
                contentStyle={{
                  background: "#fff",
                  border: "1px solid #161513",
                  borderRadius: 10,
                  fontSize: 12,
                }}
                labelFormatter={(d: string) => fmtDay(d)}
                formatter={(v: number) => [`${fmtKg(v)} kg`, "Peso"]}
              />
              <Line
                type="monotone"
                dataKey="weight_kg"
                stroke="#161513"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: "#161513", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <form onSubmit={onSave} className="mt-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <label className="text-[13px] font-medium text-ink-mute">
          Peso (kg)
          <input
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder={latest ? fmtKg(latest.weight_kg) : "75,5"}
            className="field mt-1"
          />
        </label>
        <label className="text-[13px] font-medium text-ink-mute">
          Fecha
          <input
            type="date"
            value={date}
            max={today()}
            onChange={(e) => setDate(e.target.value)}
            className="field mt-1"
          />
        </label>
        <button type="submit" disabled={save.isPending} className="button-primary col-span-2 sm:col-span-1">
          {save.isPending ? "Guardando…" : "Guardar peso"}
        </button>
      </form>
      {message && (
        <p className="mt-2 text-[13px] text-ink-mute" role="status">
          {message}
        </p>
      )}

      {isLoading ? (
        <div className="mt-4 h-24 animate-pulse rounded-lg bg-surface-3" />
      ) : recent.length === 0 ? (
        <p className="mt-4 text-[13px] text-ink-mute">
          Todavía no hay mediciones. Añade la de hoy para empezar.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {(showAll ? recent : recent.slice(0, 5)).map((e) => (
            <li key={e.id} className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
              <span className="text-ink-mute tabular-nums">
                {new Date(e.measured_at + "T12:00:00").toLocaleDateString("es-ES", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </span>
              <span className="ml-auto font-medium tabular-nums text-ink">{fmtKg(e.weight_kg)} kg</span>
              <button
                onClick={() => {
                  if (window.confirm("¿Borrar esta medición?")) remove.mutate(e.id);
                }}
                className="h-9 rounded-md px-2 text-[13px] text-ink-mute transition-colors hover:bg-danger-soft hover:text-danger"
                aria-label={`Borrar medición del ${fmtDay(e.measured_at)}`}
              >
                Borrar
              </button>
            </li>
          ))}
        </ul>
      )}
      {recent.length > 5 && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="mt-2 min-h-10 text-[13px] font-medium text-signal"
        >
          {showAll ? "Ver menos" : `Ver las ${recent.length} mediciones`}
        </button>
      )}
    </section>
  );
}
