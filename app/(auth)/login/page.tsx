"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginRequest } from "@/lib/auth";
import { AuthFrame } from "@/components/AuthFrame";

function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await loginRequest(username.trim(), password);
      // Navegación completa: arranca la app limpia con la sesión nueva.
      window.location.replace(safeNext(searchParams.get("next")) ?? "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <label htmlFor="username" className="mb-1.5 block text-[13px] font-medium text-ink-mute">
          Usuario
        </label>
        <input
          id="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="field"
        />
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="password" className="text-[13px] font-medium text-ink-mute">
            Contraseña
          </label>
          <Link href="/forgot-password" className="text-[13px] font-medium text-signal hover:underline">
            ¿La has olvidado?
          </Link>
        </div>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
        />
      </div>

      {searchParams.get("passwordUpdated") === "1" && (
        <p role="status" className="rounded-lg bg-success-soft px-3.5 py-3 text-[14px] text-success">
          Contraseña actualizada. Ya puedes iniciar sesión.
        </p>
      )}
      {searchParams.get("next") && !error && (
        <p className="rounded-lg bg-surface-3 px-3.5 py-3 text-[14px] text-ink-mute">
          Tu sesión ha caducado. Entra de nuevo y volverás a donde estabas.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-3 text-[14px] text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="button-primary mt-1 w-full">
        {loading ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthFrame title="Inicia sesión" description="Entra con tu usuario para seguir con tu plan.">
      <Suspense fallback={<div className="h-64" />}>
        <LoginForm />
      </Suspense>
    </AuthFrame>
  );
}
