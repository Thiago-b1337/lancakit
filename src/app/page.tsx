import Link from "next/link";
import { roadmap, site, type RoadmapStatus } from "@/lib/site";

const pilares = [
  {
    titulo: "Checkout e webhooks",
    texto: "Pagamento com Stripe e Pix, confirmado por webhook com assinatura verificada e idempotência.",
  },
  {
    titulo: "Agente de IA",
    texto: "Pergunte “quanto vendi essa semana e de qual campanha?” e o agente consulta o banco com tool use.",
  },
  {
    titulo: "Tracking de funil",
    texto: "UTMs, eventos de visita → checkout → compra e recuperação de carrinho abandonado.",
  },
  {
    titulo: "Feito com Claude Code",
    texto: "CLAUDE.md, subagentes, skills, hooks e MCP versionados na pasta .claude/ do repositório.",
  },
];

const statusStyle: Record<RoadmapStatus, string> = {
  pronto: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "em andamento": "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  planejado: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400",
};

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-20 px-6 py-16 sm:py-24">
      <section className="flex flex-col gap-6">
        <span className="w-fit rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Projeto demonstrativo · em construção
        </span>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{site.name}</h1>
        <p className="max-w-2xl text-lg leading-8 text-pretty text-zinc-600 dark:text-zinc-400">{site.tagline}</p>
        <div className="flex flex-wrap gap-3 text-sm font-medium">
          <Link href="/entrar" className="rounded-lg bg-[#2a78d6] px-4 py-2.5 text-white hover:bg-[#1f63b8]">
            Ver demo do painel
          </Link>
          {site.repoUrl ? (
            <a
              href={site.repoUrl}
              className="rounded-lg border border-zinc-300 px-4 py-2.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Ver código no GitHub
            </a>
          ) : null}
          <a
            href="/api/health"
            className="rounded-lg border border-zinc-300 px-4 py-2.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Health check
          </a>
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-2xl font-semibold tracking-tight">O que este projeto demonstra</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {pilares.map((p) => (
            <article key={p.titulo} className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
              <h3 className="font-medium">{p.titulo}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{p.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-2xl font-semibold tracking-tight">Roadmap</h2>
        <ol className="flex flex-col divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {roadmap.map((r) => (
            <li key={r.fase} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">
                  <span className="text-zinc-500 tabular-nums">Fase {r.fase} · </span>
                  {r.titulo}
                </p>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{r.itens.join(" · ")}</p>
              </div>
              <span className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle[r.status]}`}>
                {r.status}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="text-sm text-zinc-500">
        Projeto de portfólio. Pagamentos em modo de teste: nenhuma cobrança real é feita.
      </footer>
    </main>
  );
}
