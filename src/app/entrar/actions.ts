"use server";

import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/env";
import { authErrorMessage, parseCredentials, type AuthFormState } from "@/lib/auth-forms";
import { createClient } from "@/lib/supabase/server";

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message, message: null };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authErrorMessage(error.code), message: null };

  redirect("/painel");
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message, message: null };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    // URL fixa do servidor: o header Origin vem do cliente e não deve decidir para onde vai o link.
    options: { emailRedirectTo: `${getSiteUrl()}/auth/callback` },
  });
  if (error) return { error: authErrorMessage(error.code), message: null };

  // Com confirmação de e-mail desligada, o Supabase já devolve a sessão.
  if (data.session) redirect("/painel");

  return { error: null, message: "Conta criada! Enviamos um link de confirmação para o seu e-mail." };
}

export async function enterDemo(): Promise<AuthFormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInAnonymously();
  if (error) return { error: authErrorMessage(error.code), message: null };

  // Cria os dados de exemplo deste avaliador (idempotente, isolado por RLS).
  const { error: seedError } = await supabase.rpc("seed_demo_data");
  if (seedError) {
    console.error("seed_demo_data falhou", seedError.code, seedError.message);
    await supabase.auth.signOut();
    return { error: "Não foi possível preparar os dados de demonstração. Tente novamente.", message: null };
  }

  redirect("/painel");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
