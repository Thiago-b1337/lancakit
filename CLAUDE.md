# LançaKit

Plataforma demonstrativa para vender infoprodutos: página de vendas, checkout (Stripe/Pix), webhook que libera acesso, tracking de funil e um agente de IA que responde perguntas sobre as vendas.

@AGENTS.md

## Stack

- Next.js 16 (App Router, Cache Components ligado) + React 19 + TypeScript strict
- Tailwind CSS 4
- Zod para validar toda entrada externa (body, query, env, payload de webhook)
- Vitest para testes unitários
- Planejado: Supabase (Postgres + Auth + RLS), Stripe, Resend, API da Anthropic

## Comandos

- `npm run dev`: servidor local em http://localhost:3000
- `npm run check`: lint + typecheck + testes + prettier (rode antes de dizer que algo está pronto)
- `npm run build`: build de produção
- `npm test -- src/lib/health.test.ts`: um arquivo de teste só

## Estrutura

- `src/app/`: rotas (páginas e `api/*/route.ts`)
- `src/lib/`: regras de negócio puras e clientes de serviços externos. Testes ficam ao lado (`*.test.ts`)
- `.claude/`: agentes, skills e hooks deste projeto

## Convenções

- Lógica fica em `src/lib/` como função pura e testável; o `route.ts` só faz parse, chama a lib e responde.
- Route handlers que leem dados de requisição ou banco chamam `await connection()` (ou usam APIs de runtime) para não serem pré-renderizados.
- Textos de interface em português do Brasil. Nomes de código em inglês.
- Segredos só em variáveis de ambiente. Toda variável nova entra no `.env.example` com valor fictício.
- Webhooks: verificar assinatura antes de qualquer coisa, e processar de forma idempotente (o mesmo evento pode chegar mais de uma vez).
- Chamadas de IA: sempre com limite de taxa e de tokens; o modelo nunca recebe segredos nem dados de outros vendedores.

## Antes de concluir uma tarefa

1. `npm run check` passa.
2. Mudança de comportamento tem teste.
3. Para mudanças sensíveis (pagamento, auth, webhook), peça revisão ao subagente `security-auditor`.
