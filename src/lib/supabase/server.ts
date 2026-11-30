import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 * Crie um por requisição: ele carrega a sessão do usuário via cookies,
 * então toda consulta passa pelo RLS como esse usuário.
 */
export async function createClient() {
  // cookies() e connection() primeiro: marcam o trecho como dinâmico. Sem isso o prerender
  // tentaria validar as variáveis em tempo de build, e o Date.now() que o supabase-js usa
  // para checar a expiração do JWT dispararia erro no render que segue uma Server Action.
  const cookieStore = await cookies();
  await connection();
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } = getSupabaseEnv();

  return createServerClient<Database>(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Components não podem escrever cookies. O proxy já renova
          // a sessão a cada navegação, então é seguro ignorar aqui.
        }
      },
    },
  });
}
