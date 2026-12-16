// Iconos de línea redondeada (estilo SF Symbols). Decorativos: la etiqueta va
// siempre en texto o aria-label.
type IconName =
  | "home"
  | "plan"
  | "coach"
  | "technique"
  | "diary"
  | "profile"
  | "progress"
  | "chevron"
  | "back"
  | "play"
  | "scale"
  | "trophy"
  | "check"
  | "clock";

const paths: Record<IconName, React.ReactNode> = {
  home: (
    <>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9v10.5h13V9" />
      <path d="M10 19.5v-5h4v5" />
    </>
  ),
  plan: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 12.5h8M8 16h5" />
    </>
  ),
  coach: (
    <>
      <path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4 3.5v-3.5h0a2 2 0 0 1-1.5-2Z" />
      <path d="M8.5 9.5h7M8.5 12.5h4.5" />
    </>
  ),
  technique: (
    <>
      <path d="M3.5 9.5v5M6.5 7.5v9M17.5 7.5v9M20.5 9.5v5" />
      <path d="M6.5 12h11" />
    </>
  ),
  diary: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  progress: <path d="M4 18 9.5 12l3.5 3.5L20 7.5M15 7.5h5v5" />,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  back: <path d="m14.5 6-6 6 6 6" />,
  play: <path d="M8 5.5v13l10.5-6.5Z" />,
  scale: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M9 9.5a4 4 0 0 1 6 0l-2 2" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4.5h8v5a4 4 0 0 1-8 0Z" />
      <path d="M8 6.5H5.5a2.5 2.5 0 0 0 2.5 3.5M16 6.5h2.5a2.5 2.5 0 0 1-2.5 3.5" />
      <path d="M12 13.5V17M8.5 19.5h7" />
    </>
  ),
  check: <path d="m5.5 12.5 4 4 9-9" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12h4" />
    </>
  ),
};

export function Icon({
  name,
  className = "h-5 w-5",
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
}

// Cuadro de color al estilo de Ajustes de iOS, con el icono en blanco.
export function IconTile({
  name,
  color,
}: {
  name: IconName;
  color: string;
}) {
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),inset_0_0_0_0.5px_rgba(0,0,0,0.12)]"
      style={{ backgroundColor: color }}
    >
      <Icon name={name} className="h-[19px] w-[19px]" strokeWidth={2} />
    </span>
  );
}

export type { IconName };
