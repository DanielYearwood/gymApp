import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refresca la sesión de Supabase en cada request y protege las rutas privadas.
 * Necesario con @supabase/ssr: el token solo se puede reescribir en cookies
 * desde el middleware (no desde un Server Component).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isEntryPage =
    path.startsWith("/login") ||
    path.startsWith("/register") ||
    path.startsWith("/forgot-password");
  const isPasswordUpdate = path.startsWith("/update-password");
  const isPublic = isEntryPage || isPasswordUpdate || path === "/";

  // sin sesión y ruta privada -> a login
  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    // Volver a donde estaba tras iniciar sesión (p. ej. un entreno a medias).
    if (path !== "/dashboard") {
      url.searchParams.set("next", path + request.nextUrl.search);
    }
    return redirectWithCookies(url, response);
  }
  // con sesión y en una pantalla de entrada -> al dashboard. La pantalla de
  // cambio de contraseña se mantiene accesible para procesar el enlace.
  if (user && isEntryPage) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.searchParams.get("next");
    url.pathname = safeNext(next) ?? "/dashboard";
    url.search = "";
    return redirectWithCookies(url, response);
  }

  return response;
}

/** Solo rutas internas: evita redirecciones abiertas a otros dominios. */
export function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next.split("?")[0];
}

/** Una redirección debe conservar las cookies de sesión que se acaban de refrescar. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
