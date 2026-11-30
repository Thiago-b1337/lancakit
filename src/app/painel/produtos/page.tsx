import type { Metadata } from "next";
import { Suspense } from "react";
import { formatBRL } from "@/lib/dashboard";
import { getProducts } from "@/lib/data";
import { ProductForm } from "./product-form";

export const metadata: Metadata = { title: "Produtos · Funilize" };

async function ProductList() {
  const products = await getProducts();

  if (products.length === 0) {
    return <p className="text-sm text-[var(--text-muted)]">Nenhum produto ainda. Cadastre o primeiro ao lado.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {products.map((p) => (
        <li key={p.id} className="flex items-start justify-between gap-4 p-5">
          <div className="min-w-0">
            <p className="font-medium">{p.name}</p>
            {p.description ? <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{p.description}</p> : null}
            <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">/{p.slug}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="font-medium tabular-nums">{formatBRL(p.price_cents)}</span>
            <span className="text-xs text-[var(--text-muted)]">{p.active ? "ativo" : "inativo"}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ProdutosPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Produtos</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />}>
          <ProductList />
        </Suspense>
        <ProductForm />
      </div>
    </>
  );
}
