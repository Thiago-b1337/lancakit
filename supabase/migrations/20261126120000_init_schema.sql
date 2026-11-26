-- LançaKit: schema inicial
-- Produtos, pedidos e eventos de funil, isolados por vendedor via RLS.
-- Pedidos e eventos são escritos só pelo servidor (secret key, que ignora RLS);
-- vendedores autenticados apenas leem os próprios dados.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.order_status as enum ('pending', 'paid', 'refunded', 'failed');
create type public.funnel_event_type as enum ('visit', 'checkout_started', 'purchase');

-- ---------------------------------------------------------------------------
-- Produtos
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description text not null default '' check (char_length(description) <= 2000),
  price_cents integer not null check (price_cents between 100 and 10000000),
  currency text not null default 'brl' check (currency = 'brl'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (seller_id, slug),
  unique (id, seller_id) -- alvo da FK composta de orders
);

create index products_seller_idx on public.products (seller_id, created_at desc);

-- Limite de produtos por vendedor (evita encher o banco via API).
create or replace function public.enforce_product_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.products where seller_id = new.seller_id) >= 50 then
    raise exception 'limite de 50 produtos por vendedor atingido' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_product_limit() from anon, authenticated, public;

create trigger products_limit before insert on public.products
  for each row execute function public.enforce_product_limit();

-- ---------------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null,
  buyer_email text not null check (char_length(buyer_email) <= 320),
  amount_cents integer not null check (amount_cents > 0),
  status public.order_status not null default 'pending',
  provider text not null check (provider in ('stripe', 'mercadopago', 'demo')),
  provider_ref text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (provider, provider_ref),
  -- FK composta: o produto do pedido precisa ser do mesmo vendedor.
  -- (no action: impede apagar produto com pedidos, mas permite o cascade do usuário)
  foreign key (product_id, seller_id) references public.products (id, seller_id)
);

create index orders_seller_created_idx on public.orders (seller_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Eventos de funil (visita → checkout → compra)
-- ---------------------------------------------------------------------------
create table public.funnel_events (
  id bigint generated always as identity primary key,
  seller_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  type public.funnel_event_type not null,
  session_id text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

create index funnel_events_seller_created_idx on public.funnel_events (seller_id, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS
-- `(select auth.uid())` é avaliado uma vez por consulta, não por linha.
-- ---------------------------------------------------------------------------
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.funnel_events enable row level security;

-- Visitantes anônimos (role anon) não acessam nada diretamente.
revoke all on public.products, public.orders, public.funnel_events from anon;

create policy "vendedor lê os próprios produtos" on public.products
  for select to authenticated using (seller_id = (select auth.uid()));

create policy "vendedor cria produtos para si" on public.products
  for insert to authenticated with check (seller_id = (select auth.uid()));

create policy "vendedor edita os próprios produtos" on public.products
  for update to authenticated
  using (seller_id = (select auth.uid()))
  with check (seller_id = (select auth.uid()));

create policy "vendedor apaga os próprios produtos" on public.products
  for delete to authenticated using (seller_id = (select auth.uid()));

create policy "vendedor lê os próprios pedidos" on public.orders
  for select to authenticated using (seller_id = (select auth.uid()));

create policy "vendedor lê os próprios eventos" on public.funnel_events
  for select to authenticated using (seller_id = (select auth.uid()));

-- Pedidos e eventos: sem policy de escrita para authenticated.
revoke insert, update, delete on public.orders, public.funnel_events from authenticated;
-- Privilégios que o grant padrão do Supabase dá e que o RLS não cobre (TRUNCATE ignora RLS).
revoke truncate, references, trigger on public.products, public.orders, public.funnel_events from authenticated;

-- ---------------------------------------------------------------------------
-- Funções de métricas (security invoker: rodam com as permissões de quem chama,
-- então o RLS limita tudo ao vendedor logado). Também servirão de ferramentas
-- para o agente de IA.
-- ---------------------------------------------------------------------------
create or replace function public.dashboard_daily(p_days integer default 30)
returns table (day date, revenue_cents bigint, orders integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (o.paid_at at time zone 'America/Sao_Paulo')::date as day,
    sum(o.amount_cents)::bigint as revenue_cents,
    count(*)::integer as orders
  from public.orders o
  where o.status = 'paid'
    and o.paid_at >= now() - make_interval(days => least(greatest(p_days, 1), 365))
  group by 1
  order by 1;
$$;

create or replace function public.dashboard_campaigns(p_days integer default 30)
returns table (
  utm_source text,
  utm_campaign text,
  visits integer,
  checkouts integer,
  purchases integer,
  revenue_cents bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with since as (
    select now() - make_interval(days => least(greatest(p_days, 1), 365)) as at
  ),
  funnel as (
    select
      coalesce(e.utm_source, '(direto)') as utm_source,
      coalesce(e.utm_campaign, '(sem campanha)') as utm_campaign,
      count(*) filter (where e.type = 'visit')::integer as visits,
      count(*) filter (where e.type = 'checkout_started')::integer as checkouts
    from public.funnel_events e, since
    where e.created_at >= since.at
    group by 1, 2
  ),
  sales as (
    select
      coalesce(o.utm_source, '(direto)') as utm_source,
      coalesce(o.utm_campaign, '(sem campanha)') as utm_campaign,
      count(*)::integer as purchases,
      sum(o.amount_cents)::bigint as revenue_cents
    from public.orders o, since
    where o.status = 'paid' and o.paid_at >= since.at
    group by 1, 2
  )
  select
    coalesce(f.utm_source, s.utm_source),
    coalesce(f.utm_campaign, s.utm_campaign),
    coalesce(f.visits, 0),
    coalesce(f.checkouts, 0),
    coalesce(s.purchases, 0),
    coalesce(s.revenue_cents, 0)::bigint
  from funnel f
  full join sales s using (utm_source, utm_campaign)
  order by 6 desc, 3 desc;
$$;

grant execute on function public.dashboard_daily(integer) to authenticated;
grant execute on function public.dashboard_campaigns(integer) to authenticated;
revoke execute on function public.dashboard_daily(integer) from anon, public;
revoke execute on function public.dashboard_campaigns(integer) from anon, public;
