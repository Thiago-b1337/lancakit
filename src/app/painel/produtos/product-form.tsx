"use client";

import { useActionState, useEffect, useRef } from "react";
import { createProduct, type ProductFormState } from "./actions";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10";

const initial: ProductFormState = { error: null, ok: false };

export function ProductForm() {
  const [state, action, pending] = useActionState(createProduct, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800"
    >
      <h2 className="font-medium">Novo produto</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Nome
          <input name="name" required minLength={2} maxLength={120} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Preço (R$)
          <input name="price" required inputMode="decimal" placeholder="197,00" className={inputClass} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Descrição
        <textarea name="description" rows={3} maxLength={2000} className={inputClass} />
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {pending ? "Salvando…" : "Adicionar produto"}
        </button>
        {state.error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {state.error}
          </p>
        ) : state.ok ? (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
            Produto adicionado.
          </p>
        ) : null}
      </div>
    </form>
  );
}
