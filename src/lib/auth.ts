import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | null;
  isDemo: boolean;
};

/**
 * Camada de acesso a dados (DAL): única porta de entrada para "quem está logado".
 * Valida o JWT com getClaims (não confia no cookie cru) e devolve só o necessário.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (error || !claims?.sub) redirect("/entrar");

  return {
    id: claims.sub,
    email: typeof claims.email === "string" && claims.email ? claims.email : null,
    isDemo: claims.is_anonymous === true,
  };
}
