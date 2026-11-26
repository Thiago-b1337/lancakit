"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { initialAuthState, type AuthFormState } from "@/lib/auth-forms";
import { enterDemo, signIn, signUp } from "./actions";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10";
const primaryButton =
  "w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

function Feedback({ state }: { state: AuthFormState }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
        {state.message}
      </p>
    );
  return null;
}

export function DemoAccess() {
  const [state, action, pending] = useActionState(enterDemo, initialAuthState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Preparando seus dados de exemplo…" : "Entrar como avaliador"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function CredentialsForm() {
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [signInState, signInAction, signInPending] = useActionState(signIn, initialAuthState);
  const [signUpState, signUpAction, signUpPending] = useActionState(signUp, initialAuthState);
  const isSignIn = mode === "entrar";
  const pending = isSignIn ? signInPending : signUpPending;

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" className="grid grid-cols-2 rounded-lg bg-zinc-100 p-1 text-sm dark:bg-zinc-900">
        {(["entrar", "criar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-md py-1.5 font-medium ${mode === m ? "bg-white shadow-sm dark:bg-zinc-800" : "text-zinc-500"}`}
          >
            {m === "entrar" ? "Entrar" : "Criar conta"}
          </button>
        ))}
      </div>

      <form action={isSignIn ? signInAction : signUpAction} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          E-mail
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Senha
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignIn ? "current-password" : "new-password"}
            className={inputClass}
          />
        </label>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Aguarde…" : isSignIn ? "Entrar" : "Criar conta"}
        </button>
        <Feedback state={isSignIn ? signInState : signUpState} />
      </form>
    </div>
  );
}

export function LinkError() {
  const params = useSearchParams();
  if (params.get("erro") !== "link-invalido") return null;
  return (
    <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
      Link de confirmação inválido ou expirado. Entre novamente ou crie a conta de novo.
    </p>
  );
}
