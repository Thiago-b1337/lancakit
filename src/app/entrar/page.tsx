import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CredentialsForm, DemoAccess, LinkError } from "./auth-forms";

export const metadata: Metadata = { title: "Entrar · Funilize" };

export default function EntrarPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Funilize
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Acesse o painel</h1>
      </div>

      <Suspense>
        <LinkError />
      </Suspense>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-medium">Está avaliando o projeto?</h2>
        <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Entre sem cadastro. Você recebe uma loja só sua com 3 produtos e 30 dias de vendas fictícias. Outros
          avaliadores não veem seus dados, e tudo é apagado depois de 48 horas.
        </p>
        <DemoAccess />
      </section>

      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        ou use sua conta
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      </div>

      <CredentialsForm />
    </main>
  );
}
