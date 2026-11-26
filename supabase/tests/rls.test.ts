import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asAnon, asUser, createTestDb, createUser, type TestUser } from "./db";

const avaliadorA: TestUser = { id: "00000000-0000-4000-8000-00000000000a", isAnonymous: true };
const avaliadorB: TestUser = { id: "00000000-0000-4000-8000-00000000000b", isAnonymous: true };
const vendedorReal: TestUser = { id: "00000000-0000-4000-8000-00000000000c", isAnonymous: false };

const count = async (tx: Pick<PGlite, "query">, sql: string) =>
  Number((await tx.query<{ n: number }>(`select count(*)::int as n from (${sql}) t`)).rows[0].n);

describe("schema, RLS e modo avaliador", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb();
    for (const u of [avaliadorA, avaliadorB, vendedorReal]) await createUser(db, u);
    await asUser(db, avaliadorA, (tx) => tx.query("select public.seed_demo_data()"));
    await asUser(db, avaliadorB, (tx) => tx.query("select public.seed_demo_data()"));
  }, 30_000);

  it("seed cria 3 produtos e pedidos coerentes com o funil", async () => {
    await asUser(db, avaliadorA, async (tx) => {
      expect(await count(tx, "select * from products")).toBe(3);
      const orders = await count(tx, "select * from orders");
      const purchases = await count(tx, "select * from funnel_events where type = 'purchase'");
      const visits = await count(tx, "select * from funnel_events where type = 'visit'");
      expect(visits).toBe(600);
      expect(orders).toBe(purchases);
      expect(orders).toBeGreaterThan(20);
      expect(orders).toBeLessThan(100);
    });
  });

  it("seed é idempotente", async () => {
    await asUser(db, avaliadorA, async (tx) => {
      await tx.query("select public.seed_demo_data()");
      expect(await count(tx, "select * from products")).toBe(3);
    });
  });

  it("um avaliador não enxerga os dados do outro", async () => {
    await asUser(db, avaliadorA, async (tx) => {
      const sellers = await tx.query<{ seller_id: string }>(
        "select distinct seller_id from products union select distinct seller_id from orders union select distinct seller_id from funnel_events",
      );
      expect(sellers.rows.map((r) => r.seller_id)).toEqual([avaliadorA.id]);
    });
  });

  it("vendedor não consegue criar produto em nome de outro", async () => {
    await expect(
      asUser(db, avaliadorA, (tx) =>
        tx.query("insert into products (seller_id, name, slug, price_cents) values ($1, 'Invasor', 'invasor', 1000)", [
          avaliadorB.id,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("vendedor cria produto para si (seller_id preenchido pelo banco)", async () => {
    const row = await asUser(db, vendedorReal, async (tx) => {
      const res = await tx.query<{ seller_id: string }>(
        "insert into products (name, slug, price_cents) values ('Meu curso', 'meu-curso', 9900) returning seller_id",
      );
      return res.rows[0];
    });
    expect(row.seller_id).toBe(vendedorReal.id);
  });

  it("vendedor não altera nem apaga produto de outro", async () => {
    await asUser(db, avaliadorA, async (tx) => {
      const upd = await tx.query("update products set price_cents = 100 where seller_id = $1", [avaliadorB.id]);
      const del = await tx.query("delete from products where seller_id = $1", [avaliadorB.id]);
      expect(upd.affectedRows).toBe(0);
      expect(del.affectedRows).toBe(0);
    });
  });

  it("usuário logado não escreve pedidos diretamente (só o servidor)", async () => {
    await expect(
      asUser(db, avaliadorA, (tx) => tx.query("update orders set status = 'paid' where status = 'refunded'")),
    ).rejects.toThrow(/permission denied/);
  });

  it("visitante sem login não lê nenhuma tabela", async () => {
    await expect(asAnon(db, (tx) => tx.query("select * from products"))).rejects.toThrow(/permission denied/);
    await expect(asAnon(db, (tx) => tx.query("select * from orders"))).rejects.toThrow(/permission denied/);
  });

  it("seed é recusado para conta real (dados fictícios só no modo avaliador)", async () => {
    await expect(asUser(db, vendedorReal, (tx) => tx.query("select public.seed_demo_data()"))).rejects.toThrow(
      /modo avaliador/,
    );
  });

  it("métricas por campanha batem com os pedidos pagos do próprio vendedor", async () => {
    await asUser(db, avaliadorA, async (tx) => {
      const campaigns = await tx.query<{ utm_campaign: string; purchases: number; revenue_cents: string }>(
        "select * from public.dashboard_campaigns(30)",
      );
      const paid = await tx.query<{ n: number; total: string }>(
        "select count(*)::int as n, sum(amount_cents)::bigint as total from orders where status = 'paid'",
      );
      const sumPurchases = campaigns.rows.reduce((acc, r) => acc + r.purchases, 0);
      const sumRevenue = campaigns.rows.reduce((acc, r) => acc + Number(r.revenue_cents), 0);
      expect(sumPurchases).toBe(paid.rows[0].n);
      expect(sumRevenue).toBe(Number(paid.rows[0].total));
      expect(campaigns.rows.map((r) => r.utm_campaign)).toContain("(sem campanha)");
    });
  });

  it("faturamento diário soma o total pago", async () => {
    await asUser(db, avaliadorA, async (tx) => {
      const daily = await tx.query<{ revenue_cents: string }>("select * from public.dashboard_daily(30)");
      const total = daily.rows.reduce((acc, r) => acc + Number(r.revenue_cents), 0);
      const paid = await tx.query<{ total: string }>(
        "select sum(amount_cents)::bigint as total from orders where status = 'paid'",
      );
      expect(total).toBe(Number(paid.rows[0].total));
    });
  });

  it("limpeza remove avaliadores com mais de 48 h e seus dados em cascata", async () => {
    const antigo: TestUser = { id: "00000000-0000-4000-8000-0000000000dd", isAnonymous: true };
    await createUser(db, antigo, new Date(Date.now() - 3 * 24 * 3600 * 1000));
    await asUser(db, antigo, (tx) => tx.query("select public.seed_demo_data()"));

    const removed = await db.query<{ n: number }>("select public.cleanup_demo_users() as n");
    expect(removed.rows[0].n).toBe(1);

    const left = await db.query<{ n: number }>("select count(*)::int as n from orders where seller_id = $1", [
      antigo.id,
    ]);
    expect(left.rows[0].n).toBe(0);
    // Avaliadores recentes continuam lá.
    const recent = await db.query<{ n: number }>("select count(*)::int as n from auth.users where is_anonymous");
    expect(recent.rows[0].n).toBe(2);
  });

  it("usuários comuns não podem chamar a limpeza", async () => {
    await expect(asUser(db, avaliadorA, (tx) => tx.query("select public.cleanup_demo_users()"))).rejects.toThrow(
      /permission denied/,
    );
  });

  it("pedido não pode apontar para produto de outro vendedor (FK composta)", async () => {
    const produtoDeB = await asUser(db, avaliadorB, async (tx) => {
      const res = await tx.query<{ id: string }>("select id from products limit 1");
      return res.rows[0].id;
    });
    // Mesmo o servidor (que ignora RLS) não consegue gravar esse pedido inconsistente.
    await expect(
      db.query(
        "insert into orders (seller_id, product_id, buyer_email, amount_cents, provider) values ($1, $2, 'x@y.com', 100, 'stripe')",
        [avaliadorA.id, produtoDeB],
      ),
    ).rejects.toThrow(/foreign key/);
  });

  it("limita a 50 produtos por vendedor", async () => {
    const vendedor: TestUser = { id: "00000000-0000-4000-8000-0000000000ee", isAnonymous: false };
    await createUser(db, vendedor);
    await asUser(db, vendedor, (tx) =>
      tx.query(
        "insert into products (name, slug, price_cents) select 'Produto ' || g, 'produto-' || g, 1000 from generate_series(1, 50) g",
      ),
    );
    await expect(
      asUser(db, vendedor, (tx) =>
        tx.query("insert into products (name, slug, price_cents) values ('Extra', 'extra', 1000)"),
      ),
    ).rejects.toThrow(/limite de 50 produtos/);
  });
});

describe("proteção contra abuso do modo avaliador", () => {
  it("seed recusa novos avaliadores quando há mais de 200 na última hora", async () => {
    const db = await createTestDb();
    await db.query(
      "insert into auth.users (id, is_anonymous) select gen_random_uuid(), true from generate_series(1, 201)",
    );
    const novo: TestUser = { id: "00000000-0000-4000-8000-0000000000ff", isAnonymous: true };
    await createUser(db, novo);
    await expect(asUser(db, novo, (tx) => tx.query("select public.seed_demo_data()"))).rejects.toThrow(
      /temporariamente indisponível/,
    );
    const products = await db.query<{ n: number }>("select count(*)::int as n from products");
    expect(products.rows[0].n).toBe(0);
  });
});
