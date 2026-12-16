"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { AuthFrame } from "@/components/AuthFrame";

type RecoveryStatus = "checking" | "ready" | "invalid" | "done";

const inputClass = "field";

function getJwtSubject(token: string | null) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const parsed = JSON.parse(atob(padded)) as { sub?: unknown };
    return typeof parsed.sub === "string" ? parsed.sub : null;
  } catch {
    return null;
  }
}

export default function UpdatePasswordPage() {
  const clientRef = useRef<SupabaseClient | null>(null);
  const [status, setStatus] = useState<RecoveryStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    clientRef.current = supabase;

    // El enlace del email puede llegar de tres formas según la plantilla y el
    // flujo de Supabase. El cliente del navegador usa PKCE y no acepta solo el
    // formato antiguo (#access_token…), así que se procesa aquí a mano.
    async function validate() {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.slice(1));
      let ok = false;

      const tokenHash = query.get("token_hash");
      const code = query.get("code");
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");

      if (tokenHash && query.get("type") === "recovery") {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });
        ok = !error;
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        ok = !error;
      } else if (
        accessToken &&
        refreshToken &&
        hash.get("type") === "recovery"
      ) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        ok = !error && data.user?.id === getJwtSubject(accessToken);
      }

      // Quita los tokens de la barra de direcciones y del historial.
      if (tokenHash || code || accessToken) {
        window.history.replaceState(null, "", "/update-password");
      }
      if (active) setStatus(ok ? "ready" : "invalid");
    }

    validate().catch(() => {
      if (active) setStatus("invalid");
    });

    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    const supabase = clientRef.current;
    if (!supabase) {
      setError("El enlace no se ha podido validar. Solicita uno nuevo.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(
        updateError.message.toLowerCase().includes("same password")
          ? "La nueva contraseña debe ser distinta de la anterior."
          : "No se pudo cambiar la contraseña. Solicita un enlace nuevo.",
      );
      setLoading(false);
      return;
    }

    setStatus("done");
    await supabase.auth.signOut({ scope: "local" });
    window.location.replace("/login?passwordUpdated=1");
  }

  if (status === "checking") {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-bg p-6">
        <p role="status" className="text-[15px] text-ink-mute">Validando el enlace…</p>
      </main>
    );
  }

  if (status === "invalid") {
    return (
      <AuthFrame title="Enlace no válido" description="El enlace ha caducado, ya se ha usado o no contiene una sesión de recuperación válida.">
        <section>
          <Link
            href="/forgot-password"
            className="button-primary w-full"
          >
            Solicitar otro
          </Link>
        </section>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Nueva contraseña" description="Usa al menos 8 caracteres y no reutilices la contraseña anterior.">
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 border-t border-border pt-6"
      >
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-[13px] text-ink-mute"
          >
            Nueva contraseña
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block text-[13px] text-ink-mute"
          >
            Repite la contraseña
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            className={inputClass}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || status === "done"}
          className="button-primary w-full"
        >
          {loading ? "Guardando…" : "Guardar contraseña"}
        </button>
      </form>
    </AuthFrame>
  );
}
