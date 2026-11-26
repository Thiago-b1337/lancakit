---
name: checar
description: Verificação completa antes de commit ou deploy (lint, tipos, testes, formatação, build e revisão). Use quando o usuário disser que terminou algo ou pedir para preparar um commit.
---

# Checar antes de entregar

1. Rode `npm run check`. Se falhar, corrija e rode de novo.
2. Rode `npm run build` e confirme que termina sem erro. Anote as rotas estáticas (○) e dinâmicas (ƒ) da saída; rotas que leem banco ou sessão precisam ser dinâmicas.
3. Rode `git grep -nE "sk_(live|test)_|whsec_|sk-ant-|service_role"` e confirme que não há segredo versionado.
4. Peça ao subagente `code-reviewer` para revisar o diff. Se o diff mexer em pagamento, webhook, auth ou IA, peça também ao `security-auditor`.
5. Resuma para o usuário: o que passou, o que foi corrigido, e o que os revisores apontaram e você não corrigiu (com o motivo).
