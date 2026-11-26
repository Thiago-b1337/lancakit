import { describe, expect, it } from "vitest";
import { campaignViews, fillDays, formatBRL, formatPercent, localDate, summarize, type CampaignRow } from "./dashboard";

const campaigns: CampaignRow[] = [
  { utm_source: "google", utm_campaign: "busca", visits: 100, checkouts: 20, purchases: 8, revenue_cents: 80000 },
  {
    utm_source: "(direto)",
    utm_campaign: "(sem campanha)",
    visits: 50,
    checkouts: 5,
    purchases: 2,
    revenue_cents: 20000,
  },
];

describe("localDate", () => {
  it("usa o fuso de São Paulo (01:00 UTC ainda é o dia anterior)", () => {
    expect(localDate(new Date("2026-03-10T01:00:00Z"))).toBe("2026-03-09");
  });
});

describe("fillDays", () => {
  const now = new Date("2026-03-10T15:00:00Z");

  it("gera um ponto por dia, terminando hoje", () => {
    const points = fillDays([], 7, now);
    expect(points).toHaveLength(7);
    expect(points[0].day).toBe("2026-03-04");
    expect(points.at(-1)?.day).toBe("2026-03-10");
  });

  it("preenche dias sem venda com zero e mantém os valores existentes", () => {
    const points = fillDays([{ day: "2026-03-09", revenue_cents: 19700, orders: 1 }], 3, now);
    expect(points.map((p) => p.revenueCents)).toEqual([0, 19700, 0]);
  });

  it("atravessa a virada de mês", () => {
    const points = fillDays([], 3, new Date("2026-03-01T15:00:00Z"));
    expect(points.map((p) => p.day)).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"]);
  });

  it("aceita revenue_cents vindo como string (bigint do Postgres)", () => {
    const points = fillDays([{ day: "2026-03-10", revenue_cents: "500" as unknown as number, orders: 1 }], 1, now);
    expect(points[0].revenueCents).toBe(500);
  });
});

describe("summarize", () => {
  it("soma faturamento, vendas e calcula ticket médio e conversão", () => {
    expect(summarize(campaigns)).toEqual({
      revenueCents: 100000,
      orders: 10,
      avgTicketCents: 10000,
      visits: 150,
      conversionRate: 10 / 150,
    });
  });

  it("não divide por zero quando não há dados", () => {
    expect(summarize([])).toEqual({ revenueCents: 0, orders: 0, avgTicketCents: 0, visits: 0, conversionRate: 0 });
  });
});

describe("campaignViews", () => {
  it("calcula conversão por campanha e nomeia o tráfego direto", () => {
    const views = campaignViews(campaigns);
    expect(views[0].conversionRate).toBeCloseTo(0.08);
    expect(views[1].label).toBe("Tráfego direto");
  });
});

describe("formatação", () => {
  it("formata reais e porcentagem em pt-BR", () => {
    expect(formatBRL(19700).replace(/\s/g, " ")).toBe("R$ 197,00");
    expect(formatPercent(0.0667)).toBe("6,7%");
  });
});
