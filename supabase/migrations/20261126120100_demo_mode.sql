-- Modo avaliador: cada login anônimo recebe um conjunto próprio de dados de exemplo.
-- Como os dados pertencem ao usuário anônimo, o RLS garante que avaliadores
-- simultâneos não vejam os dados uns dos outros.
--
-- Proteção contra abuso (o login anônimo é acessível direto pela API pública):
--   * teto global de avaliadores novos por hora dentro do seed;
--   * volume pequeno por avaliador (~600 visitas, ~50 pedidos);
--   * retenção de 48 h com limpeza em lotes;
--   * limite de produtos por vendedor (trigger na migration de schema).

create or replace function public.seed_demo_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  p_curso uuid;
  p_ebook uuid;
  p_mentoria uuid;
begin
  if uid is null then
    raise exception 'não autenticado';
  end if;

  -- Só usuários anônimos (modo avaliador) recebem dados fictícios.
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true then
    raise exception 'seed disponível apenas no modo avaliador';
  end if;

  -- Teto global: se houver uma enxurrada de logins anônimos, o seed para de gravar.
  if (
    select count(*) from auth.users
    where is_anonymous is true and created_at > now() - interval '1 hour'
  ) > 200 then
    raise exception 'modo avaliador temporariamente indisponível';
  end if;

  -- Idempotente: chamar duas vezes não duplica dados.
  if exists (select 1 from public.products where seller_id = uid) then
    return;
  end if;

  insert into public.products (seller_id, name, slug, description, price_cents)
  values (uid, 'Curso Planilhas que Vendem', 'planilhas-que-vendem',
          'Curso em vídeo para montar controles financeiros e de vendas no Google Sheets.', 19700)
  returning id into p_curso;

  insert into public.products (seller_id, name, slug, description, price_cents)
  values (uid, 'E-book Funil Enxuto', 'ebook-funil-enxuto',
          'Guia prático de 60 páginas para montar um funil de vendas simples.', 4700)
  returning id into p_ebook;

  insert into public.products (seller_id, name, slug, description, price_cents)
  values (uid, 'Mentoria Lançamento em 30 dias', 'mentoria-lancamento-30-dias',
          'Quatro encontros ao vivo para planejar e executar um lançamento.', 49700)
  returning id into p_mentoria;

  -- 600 visitas nos últimos 30 dias, distribuídas entre campanhas com
  -- taxas de conversão diferentes (para o painel e o agente terem o que analisar).
  with base as (
    select
      g,
      now() - random() * interval '30 days' as at,
      md5(uid::text || g::text) as sid,
      g % 20 as bucket,
      case when (g / 20) % 5 < 3 then p_curso when (g / 20) % 5 = 3 then p_ebook else p_mentoria end as pid,
      random() as r_checkout,
      random() as r_buy,
      random() as r_refund
    from generate_series(1, 600) as g
  ),
  tagged as (
    select b.*, c.src, c.med, c.camp, c.p_checkout, c.p_buy
    from base b
    join (values
      (0, 7, 'instagram', 'paid_social', 'black-friday', 0.18, 0.30),
      (7, 12, 'google', 'cpc', 'planilhas-search', 0.25, 0.40),
      (12, 16, 'youtube', 'video', 'aula-gratuita', 0.15, 0.35),
      (16, 18, 'email', 'newsletter', 'lista-vip', 0.35, 0.50),
      (18, 20, null, null, null, 0.20, 0.40)
    ) as c (lo, hi, src, med, camp, p_checkout, p_buy)
      on b.bucket >= c.lo and b.bucket < c.hi
  ),
  ins_visits as (
    insert into public.funnel_events (seller_id, product_id, type, session_id, utm_source, utm_medium, utm_campaign, created_at)
    select uid, pid, 'visit'::public.funnel_event_type, sid, src, med, camp, at from tagged
  ),
  ins_checkouts as (
    insert into public.funnel_events (seller_id, product_id, type, session_id, utm_source, utm_medium, utm_campaign, created_at)
    select uid, pid, 'checkout_started'::public.funnel_event_type, sid, src, med, camp, at + interval '3 minutes'
    from tagged where r_checkout < p_checkout
  ),
  ins_purchases as (
    insert into public.funnel_events (seller_id, product_id, type, session_id, utm_source, utm_medium, utm_campaign, created_at)
    select uid, pid, 'purchase'::public.funnel_event_type, sid, src, med, camp, at + interval '8 minutes'
    from tagged where r_checkout < p_checkout and r_buy < p_buy
  )
  insert into public.orders (
    seller_id, product_id, buyer_email, amount_cents, status, provider, provider_ref,
    utm_source, utm_medium, utm_campaign, created_at, paid_at
  )
  select
    uid,
    t.pid,
    'comprador' || t.g || '@exemplo.com',
    pr.price_cents,
    case when t.r_refund < 0.04 then 'refunded' else 'paid' end::public.order_status,
    'demo',
    'demo_' || t.sid,
    t.src, t.med, t.camp,
    t.at + interval '5 minutes',
    t.at + interval '8 minutes'
  from tagged t
  join public.products pr on pr.id = t.pid
  where t.r_checkout < t.p_checkout and t.r_buy < t.p_buy;
end;
$$;

revoke execute on function public.seed_demo_data() from anon, public;
grant execute on function public.seed_demo_data() to authenticated;

-- Limpeza: usuários anônimos com mais de 48 h são apagados (o cascade remove os dados).
-- Em lotes de 500 para não abrir uma transação gigante que trave as tabelas.
create or replace function public.cleanup_demo_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  batch integer;
  removed integer := 0;
begin
  loop
    delete from auth.users
    where id in (
      select id from auth.users
      where is_anonymous is true
        and created_at < now() - interval '48 hours'
      limit 500
    );
    get diagnostics batch = row_count;
    removed := removed + batch;
    exit when batch < 500;
  end loop;
  return removed;
end;
$$;

revoke execute on function public.cleanup_demo_users() from anon, authenticated, public;

create extension if not exists pg_cron;

select cron.schedule('cleanup-demo-users', '17 * * * *', $$select public.cleanup_demo_users()$$);
