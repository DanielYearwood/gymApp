export function ComingSoon({
  title,
  desc,
  phase,
}: {
  title: string;
  desc: string;
  phase: string;
}) {
  return (
    <div className="flex min-h-[55vh] flex-col items-start justify-center gap-4">
      <span className="inline-flex items-center gap-2 rounded-lg border border-accent-press/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-press">
        Pronto · {phase}
      </span>
      <h1 className="text-3xl font-semibold leading-none tracking-tightd text-ink">
        {title}
      </h1>
      <p className="max-w-sm text-ink-mute">{desc}</p>

      <div className="mt-2 flex gap-8">
        {["—", "—", "—"].map((v, i) => (
          <div key={i} className="flex flex-col">
            <span className="text-2xl font-semibold tabular-nums text-ink-faint">
              {v}
            </span>
            <span className="mt-1 text-xs text-ink-faint">
              {["Series", "Récords", "Días"][i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
