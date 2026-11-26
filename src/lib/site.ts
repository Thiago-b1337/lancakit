export const site = {
  name: "LançaKit",
  tagline: "Venda infoprodutos com checkout, tracking e um agente de IA que entende suas vendas.",
  // Preencher após criar o repositório público no GitHub.
  repoUrl: process.env.NEXT_PUBLIC_REPO_URL ?? "",
};

export type RoadmapStatus = "pronto" | "em andamento" | "planejado";

export const roadmap: { fase: string; titulo: string; itens: string[]; status: RoadmapStatus }[] = [
  {
    fase: "1",
    titulo: "Base e esteira",
    itens: ["Next.js + TypeScript", "CI no GitHub Actions", "Health check", "Claude Code configurado"],
    status: "pronto",
  },
  {
    fase: "2",
    titulo: "Banco e login",
    itens: ["Postgres (Supabase)", "RLS por vendedor", "Modo demo para avaliadores"],
    status: "planejado",
  },
  {
    fase: "3",
    titulo: "Checkout e webhook",
    itens: ["Stripe (modo teste)", "Webhook idempotente", "Liberação de acesso + e-mail"],
    status: "planejado",
  },
  {
    fase: "4",
    titulo: "Agente de IA",
    itens: ["Agente de vendas com tool use", "Gerador de página de vendas", "Anthropic e OpenAI"],
    status: "planejado",
  },
  {
    fase: "5",
    titulo: "Tracking e automação",
    itens: ["UTM e funil", "Carrinho abandonado (cron)", "Eventos de pixel"],
    status: "planejado",
  },
];
