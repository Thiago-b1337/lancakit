import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/env";

/**
 * Renova a sessão do Supabase a cada navegação e faz a checagem otimista
 * de acesso ao painel. A autorização de verdade acontece perto dos dados
 * (getCurrentUser + RLS); isto só evita renderizar o painel para quem não tem sessão.
 */
export async function proxy(request: NextRequest) {
  let supabaseEnv;
  try {
    supabaseEnv = getSupabaseEnv();
  } catch (error) {
    // Sem Supabase configurado: o painel fica inacessível, mas o resto do site funciona.
    console.error(error instanceof Error ? error.message : error);
    if (request.nextUrl.pathname.startsWith("/painel")) return NextResponse.redirect(new URL("/entrar", request.url));
    return NextResponse.next();
  }
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } = supabaseEnv;
  let response = NextResponse.next({ request });

  const supabase = createServerClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Impede CDN de cachear uma resposta com o token de outro usuário.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // getClaims valida o JWT; precisa rodar antes de qualquer resposta ser gerada.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  if (!isLoggedIn && pathname.startsWith("/painel")) return redirectKeepingSession(request, response, "/entrar");
  if (isLoggedIn && pathname === "/entrar") return redirectKeepingSession(request, response, "/painel");

  return response;
}

/**
 * Redirect que preserva os cookies renovados pelo getClaims (senão o refresh
 * token já rotacionado se perderia e o usuário seria deslogado à toa).
 */
function redirectKeepingSession(request: NextRequest, sessionResponse: NextResponse, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  for (const cookie of sessionResponse.cookies.getAll()) redirect.cookies.set(cookie);
  const cacheControl = sessionResponse.headers.get("Cache-Control");
  if (cacheControl) redirect.headers.set("Cache-Control", cacheControl);
  return redirect;
}

export const config = {
  // Só onde há sessão envolvida; página inicial e health continuam estáticas/baratas.
  matcher: ["/painel/:path*", "/entrar", "/auth/:path*"],
};
