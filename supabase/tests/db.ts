import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

const MIGRATIONS_DIR = join(import.meta.dirname, "..", "migrations");

/**
 * Réplica mínima do que o Supabase provê fora das nossas migrations:
 * roles anon/authenticated, tabela auth.users e as funções auth.uid()/auth.jwt(),
 * que no Supabase leem as claims do JWT da requisição.
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;

  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (
    id uuid primary key,
    is_anonymous boolean not null default false,
    created_at timestamptz not null default now()
  );
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;
  grant execute on function auth.jwt(), auth.uid() to anon, authenticated;
`;

/** pg_cron não existe no PGlite; o agendamento é testado só no Supabase real. */
function stripPgCron(sql: string) {
  return sql
    .replace(/^create extension if not exists pg_cron;$/m, "")
    .replace(/^select cron\.schedule\([\s\S]*?\);$/m, "");
}

export async function createTestDb() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(stripPgCron(readFileSync(join(MIGRATIONS_DIR, file), "utf8")));
  }
  return db;
}

export type TestUser = { id: string; isAnonymous: boolean };

export async function createUser(db: PGlite, user: TestUser, createdAt = new Date()) {
  await db.query("insert into auth.users (id, is_anonymous, created_at) values ($1, $2, $3)", [
    user.id,
    user.isAnonymous,
    createdAt.toISOString(),
  ]);
}

/** Executa `fn` como o Supabase faria para uma requisição com o JWT desse usuário. */
export async function asUser<T>(db: PGlite, user: TestUser, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const claims = JSON.stringify({ sub: user.id, role: "authenticated", is_anonymous: user.isAnonymous });
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    await tx.exec("set local role authenticated");
    return fn(tx);
  });
}

/** Executa `fn` como visitante sem login (role anon). */
export async function asAnon<T>(db: PGlite, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec("set local role anon");
    return fn(tx);
  });
}
