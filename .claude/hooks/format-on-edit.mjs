#!/usr/bin/env node
// PostToolUse: formata com Prettier o arquivo que o Claude acabou de editar,
// para o diff sempre seguir o estilo do projeto sem depender do modelo.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { extname, join } from "node:path";

const FORMATTABLE = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".css", ".md", ".yml", ".yaml"]);

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let filePath = "";
try {
  filePath = JSON.parse(raw)?.tool_input?.file_path ?? "";
} catch {
  process.exit(0);
}

if (!filePath || !FORMATTABLE.has(extname(filePath)) || !existsSync(filePath)) process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const prettier = join(projectDir, "node_modules", "prettier", "bin", "prettier.cjs");
if (!existsSync(prettier)) process.exit(0);

try {
  execFileSync(process.execPath, [prettier, "--write", "--log-level", "warn", filePath], {
    cwd: projectDir,
    stdio: ["ignore", "ignore", "pipe"],
  });
} catch (err) {
  // Não bloqueia a edição; só avisa (ex.: arquivo com erro de sintaxe).
  console.error(`Prettier não conseguiu formatar ${filePath}: ${err.stderr?.toString().trim() ?? err.message}`);
}
