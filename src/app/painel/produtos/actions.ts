"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { NewProduct, slugify } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

export type ProductFormState = { error: string | null; ok: boolean };

export async function createProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  // Server Actions são endpoints públicos: reautoriza aqui, sem confiar na UI.
  await getCurrentUser();

  const parsed = NewProduct.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    price: formData.get("price"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message, ok: false };

  const slug = slugify(parsed.data.name);
  if (slug.length < 2) return { error: "Use um nome com letras ou números.", ok: false };

  const supabase = await createClient();
  // seller_id é preenchido pelo banco com auth.uid(); o RLS recusa qualquer outro valor.
  const { error } = await supabase.from("products").insert({
    name: parsed.data.name,
    description: parsed.data.description,
    price_cents: parsed.data.price,
    slug,
  });

  if (error) {
    if (error.code === "23505") return { error: "Você já tem um produto com esse nome.", ok: false };
    if (error.code === "P0001") return { error: "Você atingiu o limite de 50 produtos.", ok: false };
    console.error("createProduct falhou", error.code, error.message);
    return { error: "Não foi possível salvar o produto. Tente novamente.", ok: false };
  }

  revalidatePath("/painel/produtos");
  return { error: null, ok: true };
}
