import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Destino do link de confirmação de e-mail (fluxo PKCE):
 * troca o `code` pela sessão e manda o usuário para o painel.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const target = request.nextUrl.clone();
  target.search = "";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      target.pathname = "/painel";
      return NextResponse.redirect(target);
    }
  }

  target.pathname = "/entrar";
  target.searchParams.set("erro", "link-invalido");
  return NextResponse.redirect(target);
}
