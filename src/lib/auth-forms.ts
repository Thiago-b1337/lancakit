import { z } from "zod";

export const Credentials = z.object({
  email: z.email("Informe um e-mail válido.").max(320),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72),
});

export type AuthFormState = { error: string | null; message: string | null };

export const initialAuthState: AuthFormState = { error: null, message: null };

export function parseCredentials(formData: FormData) {
  return Credentials.safeParse({ email: formData.get("email"), password: formData.get("password") });
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  user_already_exists: "Já existe uma conta com esse e-mail. Tente entrar.",
  weak_password: "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.",
  anonymous_provider_disabled: "O modo avaliador está desativado no momento.",
  over_request_rate_limit: "Muitas tentativas seguidas. Espere um minuto e tente de novo.",
  over_email_send_rate_limit: "Limite de e-mails atingido. Tente novamente mais tarde ou use o modo avaliador.",
};

/** Traduz o código de erro do Supabase Auth para uma mensagem ao usuário, sem vazar detalhes internos. */
export function authErrorMessage(code: string | undefined): string {
  return (code && MESSAGES[code]) || "Não foi possível concluir agora. Tente novamente.";
}
