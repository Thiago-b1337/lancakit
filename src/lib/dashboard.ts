// Regras de apresentação do painel: funções puras sobre o que o banco devolve.

export type DailyRow = { day: string; revenue_cents: number; orders: number };
export type CampaignRow = {
  utm_source: string;
  utm_campaign: string;
  visits: number;
  checkouts: number;
  purchases: number;
  revenue_cents: number;
};

export type DayPoint = { day: string; revenueCents: number; orders: number };

const TIME_ZONE = "America/Sao_Paulo";

/** Data local (YYYY-MM-DD) no fuso de São Paulo, igual ao agrupamento feito no banco. */
export function localDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

/** Série contínua dos últimos `days` dias (inclui hoje), com zero nos dias sem venda. */
export function fillDays(rows: DailyRow[], days: number, now: Date = new Date()): DayPoint[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const today = localDate(now);
  const [y, m, d] = today.split("-").map(Number);
  const points: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10);
    const row = byDay.get(day);
    points.push({ day, revenueCents: Number(row?.revenue_cents ?? 0), orders: Number(row?.orders ?? 0) });
  }
  return points;
}

export type Summary = {
  revenueCents: number;
  orders: number;
  avgTicketCents: number;
  visits: number;
  conversionRate: number;
};

export function summarize(campaigns: CampaignRow[]): Summary {
  const revenueCents = campaigns.reduce((acc, c) => acc + Number(c.revenue_cents), 0);
  const orders = campaigns.reduce((acc, c) => acc + c.purchases, 0);
  const visits = campaigns.reduce((acc, c) => acc + c.visits, 0);
  return {
    revenueCents,
    orders,
    avgTicketCents: orders > 0 ? Math.round(revenueCents / orders) : 0,
    visits,
    conversionRate: visits > 0 ? orders / visits : 0,
  };
}

export type CampaignView = CampaignRow & { conversionRate: number; label: string };

export function campaignViews(campaigns: CampaignRow[]): CampaignView[] {
  return campaigns.map((c) => ({
    ...c,
    revenue_cents: Number(c.revenue_cents),
    conversionRate: c.visits > 0 ? c.purchases / c.visits : 0,
    label: c.utm_campaign === "(sem campanha)" ? "Tráfego direto" : c.utm_campaign,
  }));
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlCompact = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const pct = new Intl.NumberFormat("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatBRL = (cents: number) => brl.format(cents / 100);
export const formatBRLCompact = (cents: number) => brlCompact.format(cents / 100);
export const formatPercent = (ratio: number) => pct.format(ratio);

export function formatShortDate(day: string) {
  const [, m, d] = day.split("-");
  return `${d}/${m}`;
}
