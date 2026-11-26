import { describe, expect, it } from "vitest";
import { getSiteUrl, getSupabaseEnv } from "./env";

describe("getSupabaseEnv", () => {
  it("aceita URL e chave válidas", () => {
    const env = getSupabaseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_1234567890abcdef",
    });
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://abc.supabase.co");
  });

  it("explica quais variáveis faltam", () => {
    expect(() => getSupabaseEnv({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL.*NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  it("rejeita URL inválida", () => {
    expect(() =>
      getSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "não é url",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_1234567890abcdef",
      }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});

describe("getSiteUrl", () => {
  it("usa SITE_URL quando definida, sem barra final", () => {
    expect(getSiteUrl({ SITE_URL: "https://meu-app.com/" })).toBe("https://meu-app.com");
  });

  it("usa o domínio de produção na Vercel e localhost fora dela", () => {
    expect(getSiteUrl({ VERCEL_ENV: "production" })).toBe("https://lancakit.vercel.app");
    expect(getSiteUrl({})).toBe("http://localhost:3000");
  });

  it("rejeita URL que não seja http(s)", () => {
    expect(() => getSiteUrl({ SITE_URL: "javascript:alert(1)" })).toThrow(/SITE_URL/);
  });
});
