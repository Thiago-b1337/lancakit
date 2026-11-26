import { z } from "zod";

/** "Curso de Excel Avançado!" → "curso-de-excel-avancado" */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** "197", "197,00", "1.997,90" ou "R$ 47,5" → centavos. */
export function parsePriceToCents(input: string): number | null {
  const cleaned = input.replace(/[R$\s]/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(cleaned)) return null;
  const [reais, centavos = ""] = cleaned.replace(/\./g, "").split(",");
  return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
}

export const NewProduct = z.object({
  name: z.string().trim().min(2, "O nome precisa ter pelo menos 2 caracteres.").max(120),
  description: z.string().trim().max(2000).default(""),
  price: z
    .string()
    .transform((v, ctx) => {
      const cents = parsePriceToCents(v);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: "Preço inválido. Use o formato 197,00." });
        return z.NEVER;
      }
      return cents;
    })
    .pipe(z.number().min(100, "O preço mínimo é R$ 1,00.").max(10_000_000, "O preço máximo é R$ 100.000,00.")),
});

export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  return `${user.slice(0, 2)}${"*".repeat(Math.max(1, Math.min(user.length - 2, 6)))}@${domain}`;
}
