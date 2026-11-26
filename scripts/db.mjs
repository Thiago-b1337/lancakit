#!/usr/bin/env node
// Wrapper da Supabase CLI que usa SUPABASE_DB_URL do .env.local
// (carregado via `node --env-file-if-exists=.env.local`), sem expor a URL no terminal.
//
//   npm run db:push    aplica as migrations pendentes no banco remoto
//   npm run db:types   regenera src/lib/supabase/database.types.ts
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const cli = join(dirname(require.resolve("supabase/package.json")), "dist", "supabase.js");

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Defina SUPABASE_DB_URL no .env.local (Supabase → Connect → Session pooler). Veja o .env.example.");
  process.exit(1);
}

const redact = (text) => text.replaceAll(url, "<SUPABASE_DB_URL>").replace(/postgres(ql)?:\/\/[^\s'"]+/g, "<db-url>");

function run(args, { capture = false } = {}) {
  // Sem shell: a URL (com caracteres especiais) vai como argumento literal.
  const res = spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    env: { ...process.env, SUPABASE_YES: "1" },
    stdio: capture ? ["ignore", "pipe", "pipe"] : ["inherit", "pipe", "pipe"],
  });
  if (!capture && res.stdout) process.stdout.write(redact(res.stdout));
  if (res.stderr) process.stderr.write(redact(res.stderr));
  if (res.status !== 0) process.exit(res.status ?? 1);
  return res.stdout;
}

const command = process.argv[2];

if (command === "push") {
  run(["db", "push", `--remote=${url}`, "--yes", ...process.argv.slice(3)]);
} else if (command === "types") {
  const types = run(["gen", "types", "--lang=typescript", "--schema", "public", `--remote=${url}`], { capture: true });
  const target = join(import.meta.dirname, "..", "src", "lib", "supabase", "database.types.ts");
  writeFileSync(target, "// Gerado por `npm run db:types`. Não edite à mão.\n\n" + types);
  console.log(`Tipos gerados em ${target}`);
} else {
  console.error("Uso: node scripts/db.mjs <push|types> [flags extras]");
  process.exit(1);
}
