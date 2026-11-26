# LançaKit

Plataforma demonstrativa para vender infoprodutos: página de vendas, checkout com Stripe e Pix, webhook que libera o acesso, tracking de funil e um agente de IA que responde perguntas sobre as vendas.

> Projeto de portfólio, em construção. Pagamentos rodam em modo de teste: nenhuma cobrança real é feita.

**Demo:** https://lancakit.vercel.app · **Health check:** [/api/health](https://lancakit.vercel.app/api/health)

## O que já funciona e o que vem

| Fase | Entrega                                                                  | Status       |
| ---- | ------------------------------------------------------------------------ | ------------ |
| 1    | Next.js 16 + TypeScript, CI no GitHub Actions, health check, Claude Code | ✅ pronto    |
| 2    | Supabase (Postgres + Auth), RLS por vendedor, modo demo                  | ⏳ planejado |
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
| Qualidade     | Vitest, ESLint, Prettier, GitHub Actions         | `npm run check` local e na CI                           |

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
cp .env.example .env.local   # preencha as chaves
npm run dev                  # http://localhost:3000
```

Comandos úteis:

```bash
npm run check   # lint + typecheck + testes + formatação
npm run build   # build de produção
```

## Estrutura

```
src/
├── app/            # páginas e route handlers (api/*/route.ts)
└── lib/            # regras de negócio puras + testes ao lado (*.test.ts)
```

Route handlers são finos: validam a entrada, chamam uma função de `src/lib/` e respondem. Assim a lógica é testável sem subir o servidor.
