// Tipos do banco. Regenerar após mudar migrations:
//   npm run db:types
// (versão inicial escrita à mão espelhando supabase/migrations)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      products: {
        Row: {
          id: string;
          seller_id: string;
          name: string;
          slug: string;
          description: string;
          price_cents: number;
          currency: string;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          seller_id?: string;
          name: string;
          slug: string;
          description?: string;
          price_cents: number;
          currency?: string;
          active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          seller_id: string;
          product_id: string;
          buyer_email: string;
          amount_cents: number;
          status: Database["public"]["Enums"]["order_status"];
          provider: string;
          provider_ref: string | null;
          utm_source: string | null;
          utm_medium: string | null;
          utm_campaign: string | null;
          created_at: string;
          paid_at: string | null;
        };
        Insert: {
          id?: string;
          seller_id: string;
          product_id: string;
          buyer_email: string;
          amount_cents: number;
          status?: Database["public"]["Enums"]["order_status"];
          provider: string;
          provider_ref?: string | null;
          utm_source?: string | null;
          utm_medium?: string | null;
          utm_campaign?: string | null;
          created_at?: string;
          paid_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["orders"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      funnel_events: {
        Row: {
          id: number;
          seller_id: string;
          product_id: string | null;
          type: Database["public"]["Enums"]["funnel_event_type"];
          session_id: string | null;
          utm_source: string | null;
          utm_medium: string | null;
          utm_campaign: string | null;
          created_at: string;
        };
        Insert: {
          seller_id: string;
          product_id?: string | null;
          type: Database["public"]["Enums"]["funnel_event_type"];
          session_id?: string | null;
          utm_source?: string | null;
          utm_medium?: string | null;
          utm_campaign?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["funnel_events"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      dashboard_daily: {
        Args: { p_days?: number };
        Returns: { day: string; revenue_cents: number; orders: number }[];
      };
      dashboard_campaigns: {
        Args: { p_days?: number };
        Returns: {
          utm_source: string;
          utm_campaign: string;
          visits: number;
          checkouts: number;
          purchases: number;
          revenue_cents: number;
        }[];
      };
      seed_demo_data: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      order_status: "pending" | "paid" | "refunded" | "failed";
      funnel_event_type: "visit" | "checkout_started" | "purchase";
    };
    CompositeTypes: { [_ in never]: never };
  };
};
