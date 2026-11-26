# LançaKit

Plataforma demonstrativa para vender infoprodutos: página de vendas, checkout com Stripe e Pix, webhook que libera o acesso, tracking de funil e um agente de IA que responde perguntas sobre as vendas.

> Projeto de portfólio, em construção. Pagamentos rodam em modo de teste: nenhuma cobrança real é feita.

**Demo:** https://lancakit.vercel.app · **Painel:** [Entrar como avaliador](https://lancakit.vercel.app/entrar) (sem cadastro) · **Health check:** [/api/health](https://lancakit.vercel.app/api/health)

## O que já funciona e o que vem

| Fase | Entrega                                                                  | Status       |
| ---- | ------------------------------------------------------------------------ | ------------ |
| 1    | Next.js 16 + TypeScript, CI no GitHub Actions, health check, Claude Code | ✅ pronto    |
| 2    | Supabase (Postgres + Auth), RLS por vendedor, modo avaliador, painel     | ✅ pronto    |
| 3    | Checkout Stripe, webhook idempotente, liberação de acesso + e-mail       | ⏳ planejado |
| 4    | Agente de vendas com tool use (Anthropic, com adaptador OpenAI)          | ⏳ planejado |
| 5    | UTMs, funil de conversão, carrinho abandonado via cron                   | ⏳ planejado |

## Stack

| Camada        | Escolha                                          | Por quê                                                 |
| ------------- | ------------------------------------------------ | ------------------------------------------------------- |
| Front e back  | Next.js 16 (App Router), React 19, TypeScript    | Um deploy só para páginas e API; tipos de ponta a ponta |
| Estilo        | Tailwind CSS 4                                   | Rápido de iterar                                        |
| Validação     | Zod                                              | Toda entrada externa é validada (body, env, webhooks)   |
| Banco e login | Supabase (Postgres + Auth + RLS)                 | Isolamento de dados por vendedor direto no banco        |
| Pagamentos    | Stripe (modo teste), Mercado Pago (Pix, sandbox) | Webhooks assinados, ambiente de teste completo          |
| IA            | API da Anthropic (Claude)                        | Tool use para o agente consultar dados reais            |
| Hospedagem    | Vercel                                           | Deploy a cada push, preview por PR                      |
| Qualidade     | Vitest, PGlite, ESLint, Prettier, GitHub Actions | RLS testado em Postgres real (WASM), sem banco externo  |

## Isolamento de dados e modo avaliador

- **RLS em todas as tabelas.** Cada vendedor só lê e escreve os próprios produtos; pedidos e eventos de funil só são escritos pelo servidor (webhook), nunca pelo navegador.
- **Modo avaliador sem cadastro.** O botão "Entrar como avaliador" faz um login anônimo no Supabase e chama `seed_demo_data()`, que cria 3 produtos e 30 dias de visitas, checkouts e vendas **para aquele usuário**. Dois avaliadores ao mesmo tempo não veem os dados um do outro, porque é o mesmo RLS que protege vendedores reais. Um job `pg_cron` apaga avaliadores com mais de 48 horas.
- **Proteção contra abuso.** O login anônimo também é acessível direto pela API pública do Supabase, então o seed tem teto global (200 avaliadores novos por hora), volume pequeno por avaliador, limite de 50 produtos por vendedor e limpeza horária em lotes.
- **Métricas calculadas no banco.** `dashboard_daily` e `dashboard_campaigns` são funções `security invoker`: rodam com as permissões de quem chama, então o RLS também vale para elas. Na fase 4 elas viram ferramentas do agente de IA.
- **Testado.** `supabase/tests/rls.test.ts` sobe as migrations num Postgres em WASM (PGlite) e verifica, entre outros casos, que um avaliador não enxerga os dados do outro, que ninguém cria produto em nome de terceiros e que visitantes sem login não leem nada.
- **Autorização em camadas.** O `proxy.ts` só redireciona quem não tem sessão (otimização); toda Server Action e leitura chama `getCurrentUser()`, que valida o JWT com `getClaims()`, e o banco aplica o RLS por último.

## Como este projeto é construído com Claude Code

O fluxo de desenvolvimento com IA está versionado no repositório:

```
CLAUDE.md                      # contexto do projeto: stack, comandos, convenções, definição de pronto
.mcp.json                      # servidores MCP: next-devtools (erros/rotas do dev server) e Playwright (navegador)
.claude/
├── settings.json              # permissões e hooks
├── hooks/
│   ├── protect-env.mjs        # PreToolUse: bloqueia leitura/edição de .env com segredos
│   └── format-on-edit.mjs     # PostToolUse: roda Prettier em todo arquivo editado
├── agents/
│   ├── code-reviewer.md       # revisa o diff antes do commit
│   ├── test-writer.md         # escreve testes Vitest para src/lib
│   └── security-auditor.md    # audita webhook, pagamento, auth e IA (somente leitura)
└── skills/
    ├── novo-endpoint/         # /novo-endpoint: rota + schema Zod + lógica em lib + teste
    ├── nova-migration/        # /nova-migration: SQL com RLS + testes no PGlite + db push + tipos
    └── checar/                # /checar: check + build + busca de segredos + revisão por subagentes
```

Princípios:

- **O modelo não vê segredos.** O hook `protect-env` bloqueia o acesso a `.env*`; variáveis novas são documentadas em `.env.example`.
- **Nada é "pronto" sem verificação.** O `CLAUDE.md` exige `npm run check`, e mudanças em pagamento ou auth passam pelo `security-auditor`.
- **Código gerado é revisado.** O `code-reviewer` roda num contexto separado e só aponta problemas com cenário concreto de falha.

## Rodando localmente

Requisitos: Node 24+.

```bash
npm install
cp .env.example .env.local   # preencha as chaves do Supabase
npm run db:push              # aplica supabase/migrations no seu projeto
npm run dev                  # http://localhost:3000
```

No Supabase, habilite **Authentication → Sign In / Providers → Allow anonymous sign-ins** (modo avaliador) e configure a **Site URL** com o endereço do app.

Comandos úteis:

```bash
npm run check      # lint + typecheck + testes (incluindo RLS) + formatação
npm run build      # build de produção
npm run db:types   # regenera os tipos TypeScript a partir do banco
```

## Estrutura

```
src/
├── app/
│   ├── entrar/         # login, cadastro e modo avaliador (Server Actions)
│   ├── painel/         # visão geral (KPIs, gráfico, funil por campanha) e produtos
│   ├── auth/callback/  # confirmação de e-mail (PKCE)
│   └── api/health/
├── lib/                # regras de negócio puras + testes ao lado (*.test.ts)
│   ├── auth.ts         # getCurrentUser(): única porta para a sessão
│   ├── data.ts         # leituras do painel (sempre com a sessão do usuário)
│   └── supabase/       # cliente server-side + tipos do banco
└── proxy.ts            # renova a sessão; redireciona /painel sem login
supabase/
├── migrations/         # schema, RLS, funções de métricas, modo avaliador
└── tests/              # testes de RLS no PGlite
scripts/db.mjs          # db:push e db:types sem expor a URL do banco
```

Route handlers são finos: validam a entrada, chamam uma função de `src/lib/` e respondem. Assim a lógica é testável sem subir o servidor.
