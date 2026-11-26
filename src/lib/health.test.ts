import { describe, expect, it } from "vitest";
import { getHealth } from "./health";

describe("getHealth", () => {
  const now = new Date("2026-01-01T12:00:00.000Z");

  it("retorna status ok com timestamp ISO", () => {
    const health = getHealth({ env: {}, now });
    expect(health.status).toBe("ok");
    expect(health.service).toBe("lancakit");
    expect(health.timestamp).toBe("2026-01-01T12:00:00.000Z");
  });

  it("encurta o SHA do commit da Vercel para 7 caracteres", () => {
    const health = getHealth({
      env: { VERCEL_GIT_COMMIT_SHA: "abc1234def5678", VERCEL_ENV: "production" },
      now,
    });
    expect(health.commit).toBe("abc1234");
    expect(health.environment).toBe("production");
  });

  it("usa commit null e ambiente development quando nada é informado", () => {
    const health = getHealth({ env: {}, now });
    expect(health.commit).toBeNull();
    expect(health.environment).toBe("development");
  });
});
