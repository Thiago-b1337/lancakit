import type { Metadata } from "next";
import { Suspense } from "react";
import { formatBRL, formatPercent } from "@/lib/dashboard";
import { getDashboard } from "@/lib/data";
import { maskEmail } from "@/lib/products";
import { RevenueChart } from "./revenue-chart";

export const metadata: Metadata = { title: "Painel · LançaKit" };

const STATUS_LABEL = { paid: "Pago", pending: "Pendente", refunded: "Reembolsado", failed: "Falhou" } as const;

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
      <p className="text-sm text-[var(--text-muted)]">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--text-muted)]">{hint}</p> : null}
    </div>
  );
}

async function Dashboard() {
  const { days, summary, campaigns, recentOrders } = await getDashboard();

  if (summary.visits === 0 && summary.orders === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
        <p className="font-medium">Nenhuma venda nos últimos 30 dias</p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Cadastre um produto e compartilhe a página de vendas. As métricas aparecem aqui.
        </p>
      </div>
    );
  }

  return (
    <>
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Faturamento" value={formatBRL(summary.revenueCents)} hint="pedidos pagos, 30 dias" />
        <Kpi label="Vendas" value={String(summary.orders)} />
        <Kpi label="Ticket médio" value={formatBRL(summary.avgTicketCents)} />
        <Kpi label="Conversão" value={formatPercent(summary.conversionRate)} hint={`${summary.visits} visitas`} />
      </section>

      <section className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <RevenueChart data={days} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Funil por campanha</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-normal">Campanha</th>
                <th className="px-4 py-3 font-normal">Origem</th>
                <th className="px-4 py-3 text-right font-normal">Visitas</th>
                <th className="px-4 py-3 text-right font-normal">Checkouts</th>
                <th className="px-4 py-3 text-right font-normal">Vendas</th>
                <th className="px-4 py-3 text-right font-normal">Conversão</th>
                <th className="px-4 py-3 text-right font-normal">Faturamento</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={`${c.utm_source}/${c.utm_campaign}`} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="px-4 py-3 font-medium">{c.label}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{c.utm_source}</td>
                  <td className="px-4 py-3 text-right">{c.visits}</td>
                  <td className="px-4 py-3 text-right">{c.checkouts}</td>
                  <td className="px-4 py-3 text-right">{c.purchases}</td>
                  <td className="px-4 py-3 text-right">{formatPercent(c.conversionRate)}</td>
                  <td className="px-4 py-3 text-right">{formatBRL(c.revenue_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Últimos pedidos</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-normal">Comprador</th>
                <th className="px-4 py-3 font-normal">Produto</th>
                <th className="px-4 py-3 font-normal">Campanha</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 text-right font-normal">Valor</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="px-4 py-3">{maskEmail(o.buyer_email)}</td>
                  <td className="px-4 py-3">{o.products?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{o.utm_campaign ?? "direto"}</td>
                  <td className="px-4 py-3">{STATUS_LABEL[o.status]}</td>
                  <td className="px-4 py-3 text-right">{formatBRL(o.amount_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Carregando painel">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
    </div>
  );
}

export default function PainelPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Visão geral</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
