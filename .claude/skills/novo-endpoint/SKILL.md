---
name: novo-endpoint
description: Cria um route handler novo seguindo o padrão do projeto (validação Zod, lógica em src/lib, teste). Use quando o usuário pedir uma rota de API nova.
---

# Novo endpoint

Argumentos esperados: método HTTP e caminho (ex.: `POST /api/leads`) e o que a rota faz.

1. Leia o guia de route handlers da versão instalada em `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`.
2. Crie a lógica em `src/lib/<dominio>.ts`:
   - schema Zod da entrada exportado (`export const <Nome>Input = z.object({...})`);
   - função pura que recebe a entrada já validada e as dependências (cliente de banco, relógio) por parâmetro.
3. Crie `src/app/api/<caminho>/route.ts`:
   - faz `safeParse` do body/query com o schema;
   - entrada inválida → `Response.json({ error: "invalid_input", issues }, { status: 400 })`;
   - chama a função da lib e devolve JSON;
   - se ler dados de requisição, banco ou sessão, chama `await connection()` antes.
4. Crie `src/lib/<dominio>.test.ts` cobrindo entrada válida, inválida e um caso de borda.
5. Rode `npm run check` e corrija o que falhar.
6. Mostre ao usuário um exemplo de `curl` para testar a rota.
