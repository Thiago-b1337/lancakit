import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "../entrar/actions";

async function UserBadge() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-3 text-sm">
      {user.isDemo ? (
        <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
          Modo avaliador · dados fictícios
        </span>
      ) : (
        <span className="text-zinc-500">{user.email}</span>
      )}
      <form action={signOut}>
        <button type="submit" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          Sair
        </button>
      </form>
    </div>
  );
}

export default function PainelLayout({ children }: LayoutProps<"/painel">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="font-semibold">
              LançaKit
            </Link>
            <Link
              href="/painel"
              className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Visão geral
            </Link>
            <Link
              href="/painel/produtos"
              className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Produtos
            </Link>
          </nav>
          <Suspense fallback={<span className="h-5 w-40 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />}>
            <UserBadge />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-8">{children}</main>
    </div>
  );
}
