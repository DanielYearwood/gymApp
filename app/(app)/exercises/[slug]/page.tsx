import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ExerciseGif } from "@/components/ExerciseGif";
import { esMuscle, esEquipment, esLevel, esMechanic } from "@/lib/i18n";
import { returnLabel, safeReturnPath } from "@/lib/navigation";

export default async function ExerciseDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { from?: string | string[] };
}) {
  const supabase = createClient();
  const { data: ex } = await supabase
    .from("exercises")
    .select("*")
    .eq("slug", params.slug)
    .maybeSingle();

  if (!ex) notFound();

  const meta = [esEquipment(ex.equipment), esLevel(ex.level), esMechanic(ex.mechanic)]
    .filter(Boolean)
    .join(" · ");
  const primary: string[] = ex.primary_muscles ?? [];
  const secondary: string[] = ex.secondary_muscles ?? [];
  const title: string = ex.name_es ?? ex.name;
  const instructions: string[] =
    ex.instructions_es?.length ? ex.instructions_es : (ex.instructions ?? []);
  const returnTo = safeReturnPath(searchParams.from);

  return (
    <article className="flex flex-col gap-6">
      <BackLink href={returnTo} label={returnLabel(returnTo)} />

      <div className="grid gap-6 md:grid-cols-[1fr_0.92fr] md:items-end">
        <div className="order-2 md:order-1">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-ink">
            {title}
          </h1>
          {meta && (
            <p className="mt-1.5 text-[15px] text-ink-mute">
              {meta}
            </p>
          )}
          <a
        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
          `${title} técnica`,
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        className="button-secondary mt-6 w-full sm:w-auto"
      >
        Ver vídeo de técnica <span aria-hidden>↗</span>
          </a>
        </div>
        <div className="order-1 md:order-2"><ExerciseGif start={ex.image_start} end={ex.image_end} alt={ex.name} /></div>
      </div>

      {(primary.length > 0 || secondary.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {primary.map((m) => (
            <span
              key={`p-${m}`}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-accent px-3 text-xs font-semibold text-ink"
            >
              {esMuscle(m)}
            </span>
          ))}
          {secondary.map((m) => (
            <span
              key={`s-${m}`}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink-mute"
            >
              {esMuscle(m)}
            </span>
          ))}
        </div>
      )}

      {instructions.length > 0 && (
        <section className="flex flex-col gap-4 border-t border-border pt-5">
          <h2 className="rule-label">Ejecución</h2>
          <ol className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {instructions.map((step: string, i: number) => (
              <li key={i} className="grid grid-cols-[32px_1fr] gap-3 border-b border-border pb-4">
                <span className="text-xs font-bold tabular-nums text-ink-mute">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="pt-0.5 text-[15px] leading-relaxed text-ink">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {ex.tips && (
        <section className="rounded-xl bg-warning-soft p-5">
          <h2 className="text-[13px] font-semibold text-warning">Clave técnica</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-ink">{ex.tips}</p>
        </section>
      )}
    </article>
  );
}
