import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { campaignViews, fillDays, summarize, type CampaignRow, type DailyRow } from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";

// Toda leitura passa pelo cliente com a sessão do usuário: o RLS restringe
// os resultados ao vendedor logado mesmo que um filtro seja esquecido aqui.

export const DASHBOARD_DAYS = 30;

export async function getDashboard() {
  await getCurrentUser();
  const supabase = await createClient();

  const [daily, campaigns, recent] = await Promise.all([
    supabase.rpc("dashboard_daily", { p_days: DASHBOARD_DAYS }),
    supabase.rpc("dashboard_campaigns", { p_days: DASHBOARD_DAYS }),
    supabase
      .from("orders")
      .select("id, buyer_email, amount_cents, status, utm_campaign, created_at, products(name)")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const error = daily.error ?? campaigns.error ?? recent.error;
  if (error) throw new Error(`Falha ao carregar o painel: ${error.message}`);

  const campaignRows = (campaigns.data ?? []) as CampaignRow[];
  return {
    days: fillDays((daily.data ?? []) as DailyRow[], DASHBOARD_DAYS),
    summary: summarize(campaignRows),
    campaigns: campaignViews(campaignRows),
    recentOrders: recent.data ?? [],
  };
}

export async function getProducts() {
  await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, slug, description, price_cents, active, created_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Falha ao carregar produtos: ${error.message}`);
  return data;
}
