export function PageIntro({
  eyebrow,
  title,
  count,
  countLabel,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  count?: number | string;
  countLabel?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 animate-subir">
      <div className="min-w-0">
        {eyebrow && <p className="kicker">{eyebrow}</p>}
        <h1 className="page-title mt-0.5">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-[52ch] text-[15px] leading-6 text-ink-mute">
            {description}
          </p>
        )}
      </div>
      {(count !== undefined || action) && (
        <div className="flex items-center gap-4">
          {count !== undefined && (
            <p className="text-[13px] text-ink-mute">
              <span className="text-[17px] font-semibold tabular-nums text-ink">
                {count}
              </span>
              {countLabel && <span className="ml-1">{countLabel}</span>}
            </p>
          )}
          {action}
        </div>
      )}
    </header>
  );
}
