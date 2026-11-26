import { describe, expect, it } from "vitest";
import { maskEmail, NewProduct, parsePriceToCents, slugify } from "./products";

describe("slugify", () => {
  it("remove acentos, pontuação e espaços", () => {
    expect(slugify("Curso de Excel Avançado!")).toBe("curso-de-excel-avancado");
    expect(slugify("  Lançamento — 30 dias  ")).toBe("lancamento-30-dias");
  });

  it("limita a 80 caracteres sem terminar em hífen", () => {
    const slug = slugify("a".repeat(79) + " bbbb");
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("parsePriceToCents", () => {
  it.each([
    ["197", 19700],
    ["197,00", 19700],
    ["47,5", 4750],
    ["1.997,90", 199790],
    ["R$ 49,90", 4990],
  ])("%s → %i centavos", (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "19.7", "1,999", "-10"])("rejeita %j", (input) => {
    expect(parsePriceToCents(input)).toBeNull();
  });
});

describe("NewProduct", () => {
  it("valida e converte o preço", () => {
    const res = NewProduct.safeParse({ name: "Meu curso", description: "", price: "97,00" });
    expect(res.success && res.data.price).toBe(9700);
  });

  it("rejeita preço abaixo de R$ 1,00", () => {
    const res = NewProduct.safeParse({ name: "Meu curso", price: "0,50" });
    expect(res.error?.issues[0].message).toMatch(/mínimo/);
  });

  it("rejeita preço em formato inválido", () => {
    const res = NewProduct.safeParse({ name: "Meu curso", price: "abc" });
    expect(res.error?.issues[0].message).toMatch(/Preço inválido/);
  });
});

describe("maskEmail", () => {
  it("esconde parte do usuário e mantém o domínio", () => {
    expect(maskEmail("comprador123@exemplo.com")).toBe("co******@exemplo.com");
    expect(maskEmail("ab@x.com")).toBe("ab*@x.com");
  });

  it("não quebra com valor sem @", () => {
    expect(maskEmail("invalido")).toBe("***");
  });
});
