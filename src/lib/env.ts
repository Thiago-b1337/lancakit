import { z } from "zod";

const SupabaseEnv = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
});

export type SupabaseEnv = z.infer<typeof SupabaseEnv>;

/**
 * Lê e valida as variáveis do Supabase na hora do uso (não no import),
 * para o build e as páginas estáticas funcionarem sem elas.
 * As variáveis NEXT_PUBLIC_* precisam ser referenciadas literalmente
 * para o Next embuti-las no bundle do navegador.
 */
export function getSupabaseEnv(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  },
): SupabaseEnv {
  const parsed = SupabaseEnv.safeParse(env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variáveis do Supabase ausentes ou inválidas: ${missing}. Veja o .env.example.`);
  }
  return parsed.data;
}

const PRODUCTION_URL = "https://funilize.vercel.app";

/**
 * URL pública do app, usada em links enviados por e-mail.
 * Nunca derivada de headers da requisição (Origin/Host podem ser forjados).
 */
export function getSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const candidate = env.SITE_URL ?? (env.VERCEL_ENV === "production" ? PRODUCTION_URL : "http://localhost:3000");
  const parsed = z.url({ protocol: /^https?$/ }).safeParse(candidate);
  if (!parsed.success) throw new Error("SITE_URL inválida. Use algo como https://seu-app.vercel.app");
  return parsed.data.replace(/\/+$/, "");
}
