import { createClient } from "@/lib/supabase/client";

const FN = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1`;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

async function callFn(path: string, body: unknown) {
  let res: Response;
  try {
    res = await fetch(`${FN}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: ANON },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Sin conexión. Comprueba la red y vuelve a intentarlo.");
  }
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data } as { ok: boolean; data: any };
}

/** Registra un usuario nuevo (username + email + password). */
export async function signupRequest(
  username: string,
  email: string,
  password: string,
) {
  const { ok, data } = await callFn("signup", { username, email, password });
  if (!ok) throw new Error(data?.error || "No se pudo completar el registro");
  return data;
}

/** Inicia sesión por username y fija la sesión en el cliente (cookies). */
export async function loginRequest(username: string, password: string) {
  const { ok, data } = await callFn("login", { username, password });
  if (!ok || !data?.session) {
    throw new Error(data?.error || "Usuario o contraseña incorrectos");
  }
  const supabase = createClient();
  const { error } = await supabase.auth.setSession(data.session);
  if (error) throw new Error("No se pudo iniciar sesión. Vuelve a intentarlo.");
  return data;
}

/** Solicita un enlace de recuperación sin revelar el email del perfil. */
export async function passwordResetRequest(username: string) {
  const { ok, data } = await callFn("password-reset", { username });
  if (!ok) {
    throw new Error(
      data?.error || "No se pudo solicitar el cambio de contraseña",
    );
  }
  return data;
}

/**
 * Cierra la sesión en este dispositivo. `local` borra la sesión aunque no haya
 * red (en el gym pasa), y se limpian los borradores de entreno para que no
 * los vea otra cuenta en el mismo móvil.
 */
export async function logout() {
  const supabase = createClient();
  try {
    await supabase.auth.signOut({ scope: "local" });
  } finally {
    try {
      Object.keys(window.localStorage)
        .filter((key) => key.startsWith("gymapp:workout:"))
        .forEach((key) => window.localStorage.removeItem(key));
    } catch {
      /* almacenamiento no disponible */
    }
  }
}
