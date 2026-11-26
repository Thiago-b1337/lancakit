#!/usr/bin/env node
// PreToolUse: impede o Claude de ler ou editar arquivos de segredo (.env, .env.local...).
// .env.example é permitido porque só contém valores fictícios.
// Exit code 2 bloqueia a ferramenta e a mensagem do stderr volta para o Claude.
import { basename } from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let filePath = "";
try {
  filePath = JSON.parse(raw)?.tool_input?.file_path ?? "";
} catch {
  process.exit(0);
}

const name = basename(filePath);
const isSecretEnv = /^\.env(\..+)?$/.test(name) && name !== ".env.example";

if (isSecretEnv) {
  console.error(
    `Bloqueado pelo hook protect-env: "${name}" contém segredos. ` +
      "Peça ao usuário para editar esse arquivo e documente a variável no .env.example.",
  );
  process.exit(2);
}
