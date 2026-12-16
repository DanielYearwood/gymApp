import { Icon } from "./icons";

export function AuthFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-[100dvh] items-start justify-center bg-bg px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(48px+env(safe-area-inset-top))] sm:items-center sm:py-12">
      <div className="w-full max-w-[400px] animate-subir">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-white shadow-card">
            <Icon name="technique" className="h-8 w-8" strokeWidth={2.2} />
          </span>
          <p className="mt-3 text-[13px] font-medium text-ink-mute">Training Log</p>
        </div>
        <div className="panel p-6 sm:p-8">
          {eyebrow && <p className="kicker">{eyebrow}</p>}
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-ink-mute">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
