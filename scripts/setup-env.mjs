/**
 * Preenche o .env.local com as variáveis do Supabase (cria a partir do .env.example se faltar).
 * Feito para você rodar no seu terminal: o Claude não lê nem escreve .env (hook protect-env).
 *
 *   npm run setup:env -- --url=https://xxxx.supabase.co --key=sb_publishable_...
 *
 * A URL do banco (que contém a senha) é sempre pedida no terminal, nunca por argumento,
 * para não ficar no histórico do shell.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { argv, exit, stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

const FILE = ".env.local";

const args = Object.fromEntries(
  argv
    .slice(2)
    .map((arg) => /^--(url|key)=(.+)$/.exec(arg))
    .filter(Boolean)
    .map(([, name, value]) => [name, value.trim()]),
);

const checks = {
  NEXT_PUBLIC_SUPABASE_URL: (v) => /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(v) || "use https://xxxx.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: (v) => v.startsWith("sb_publishable_") || "a chave começa com sb_publishable_",
  SUPABASE_DB_URL: (v) =>
    v === "" ||
    (/^postgres(ql)?:\/\/.+@.+\.pooler\.supabase\.com:5432\//.test(v) && !v.includes("[YOUR-PASSWORD]")) ||
    "copie a URL do Session pooler (porta 5432) e troque [YOUR-PASSWORD] pela senha",
};

const rl = createInterface({ input: stdin, terminal: false });
// Iterador de linhas em vez de rl.question: não perde respostas quando a entrada chega de uma vez (colar várias linhas).
const lines = rl[Symbol.asyncIterator]();
async function readLine(question) {
  stdout.write(question);
  const { value, done } = await lines.next();
  if (done) {
    console.error("\nEntrada encerrada antes do fim; nada foi gravado.");
    exit(1);
  }
  return value.trim();
}

async function ask(name, question, preset) {
  let value = preset ?? (await readLine(question));
  for (;;) {
    const result = checks[name](value);
    if (result === true) return value.replace(/\/$/, "");
    console.log(`  ✗ ${name}: ${result}`);
    value = await readLine(question);
  }
}

const values = {
  NEXT_PUBLIC_SUPABASE_URL: await ask("NEXT_PUBLIC_SUPABASE_URL", "Project URL (https://xxxx.supabase.co): ", args.url),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: await ask(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "Chave publishable (sb_publishable_...): ",
    args.key,
  ),
  SUPABASE_DB_URL: await ask("SUPABASE_DB_URL", "URL do Session pooler com a senha (Enter para pular): "),
};
rl.close();

if (!existsSync(FILE)) {
  if (!existsSync(".env.example")) {
    console.error("Rode na pasta do projeto (não achei .env.example).");
    exit(1);
  }
  copyFileSync(".env.example", FILE);
}

let content = readFileSync(FILE, "utf8");
for (const [name, value] of Object.entries(values)) {
  if (value === "") continue;
  const line = new RegExp(`^#?\\s*${name}=.*$`, "m");
  // Função de substituição: valores com "$" não viram padrões de regex.
  content = line.test(content)
    ? content.replace(line, () => `${name}=${value}`)
    : `${content.trimEnd()}\n${name}=${value}\n`;
}
writeFileSync(FILE, content);

console.log(`\n✓ ${FILE} atualizado:`);
for (const [name, value] of Object.entries(values)) console.log(`  ${name}: ${value ? "preenchida" : "pulada"}`);
