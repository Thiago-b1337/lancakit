---
name: nova-migration
description: Cria uma migration SQL do Supabase com RLS e testes no PGlite, aplica no banco e regenera os tipos. Use quando o usuário pedir tabela, coluna, função SQL ou política nova.
---

# Nova migration

1. Leia as migrations existentes em `supabase/migrations/` para seguir o mesmo estilo.
2. Crie `supabase/migrations/<AAAAMMDDHHMMSS>_<descricao>.sql` (timestamp maior que o último). Nunca edite migration já aplicada: crie outra.
3. Regras obrigatórias:
   - Toda tabela nova: `enable row level security` + policies por operação usando `(select auth.uid())`.
   - `revoke all ... from anon` se visitantes não devem acessar.
   - Funções: `set search_path = ''` e nomes qualificados (`public.tabela`). Prefira `security invoker`; `security definer` só com justificativa em comentário e checagem de `auth.uid()` dentro.
   - `revoke execute ... from anon, public` e `grant execute ... to authenticated` explícitos.
4. Escreva testes em `supabase/tests/*.test.ts` usando `createTestDb`, `asUser` e `asAnon` de `supabase/tests/db.ts`. Cubra pelo menos: dono acessa, outro usuário não acessa, anon não acessa.
5. Rode `npm test -- supabase`. Para conferir que o teste protege de verdade, troque temporariamente uma policy por `using (true)`, veja o teste falhar e desfaça.
6. Peça ao usuário para confirmar antes de aplicar no banco remoto. Com o ok: `npm run db:push` e depois `npm run db:types`.
7. Rode `npm run check` e peça revisão ao subagente `security-auditor`.
