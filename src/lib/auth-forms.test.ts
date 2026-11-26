import { describe, expect, it } from "vitest";
import { authErrorMessage, parseCredentials } from "./auth-forms";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

describe("parseCredentials", () => {
  it("aceita e-mail e senha válidos", () => {
    const res = parseCredentials(form({ email: "ana@exemplo.com", password: "12345678" }));
    expect(res.success).toBe(true);
  });

  it("rejeita e-mail inválido com mensagem em português", () => {
    const res = parseCredentials(form({ email: "ana", password: "12345678" }));
    expect(res.success).toBe(false);
    expect(res.error?.issues[0].message).toBe("Informe um e-mail válido.");
  });

  it("rejeita senha curta", () => {
    const res = parseCredentials(form({ email: "ana@exemplo.com", password: "123" }));
    expect(res.error?.issues[0].message).toMatch(/8 caracteres/);
  });

  it("rejeita campos ausentes", () => {
    expect(parseCredentials(new FormData()).success).toBe(false);
  });
});

describe("authErrorMessage", () => {
  it("traduz códigos conhecidos", () => {
    expect(authErrorMessage("invalid_credentials")).toBe("E-mail ou senha incorretos.");
  });

  it("usa mensagem genérica para códigos desconhecidos ou ausentes", () => {
    expect(authErrorMessage("algo_novo")).toMatch(/Tente novamente/);
    expect(authErrorMessage(undefined)).toMatch(/Tente novamente/);
  });
});
