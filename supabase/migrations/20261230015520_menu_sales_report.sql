-- 매출 기간 보기 (store operations › 매출, 2026-12-30).
-- One read-only report for a menu and a time window: totals, a day/month series, hours of the day, payment methods,
-- 매장 · 포장 (service_mode), sold menus and the menus sold in each hour. Days and hours are Korean time.
-- Same rule as the page had in application code: 매출 = orders recorded as paid (manual_paid / paid, not cancelled,
-- so refunds are out) counted at payment_completed_at; order counts, 취소 and 미결제 are counted at created_at.
-- The application checks sales.read and the plan before calling this service-only function.
begin;
set local lock_timeout = '5s';

create index if not exists menu_customer_orders_site_paid_at_idx
  on public.menu_customer_orders(menu_site_id, payment_completed_at)
  where payment_completed_at is not null;
create index if not exists menu_customer_orders_site_created_idx
  on public.menu_customer_orders(menu_site_id, created_at);

create function public.get_menu_sales_report(
  p_menu_site_id uuid,
  p_start timestamptz,
  p_end timestamptz,
  p_bucket text,
  p_detail boolean default true
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with paid as materialized (
    select o.id, o.total_amount, o.payment_method, o.service_mode,
      (o.payment_completed_at at time zone 'Asia/Seoul') as at_kst
    from public.menu_customer_orders o
    where o.menu_site_id = p_menu_site_id
      and o.payment_completed_at >= p_start and o.payment_completed_at < p_end
      and o.payment_status in ('manual_paid', 'paid')
      and o.status <> 'cancelled'
      and o.total_amount >= 0
  ),
  created as materialized (
    select o.status, o.payment_status, o.total_amount,
      (o.created_at at time zone 'Asia/Seoul') as at_kst
    from public.menu_customer_orders o
    where o.menu_site_id = p_menu_site_id
      and o.created_at >= p_start and o.created_at < p_end
  ),
  lines as materialized (
    select pg_catalog.date_part('hour', p.at_kst)::integer as hour,
      coalesce(nullif(pg_catalog.btrim(i.item_name_snapshot), ''), '이름 없는 메뉴') as name,
      i.quantity, i.line_total_snapshot as amount
    from paid p
    join public.menu_customer_order_items i
      on i.menu_site_id = p_menu_site_id and i.order_id = p.id
    where p_detail and i.quantity >= 1 and i.line_total_snapshot >= 0
  ),
  paid_series as (
    select pg_catalog.to_char(pg_catalog.date_trunc(case when p_bucket = 'month' then 'month' else 'day' end, at_kst), 'YYYY-MM-DD') as bucket,
      pg_catalog.count(*) as paid_count, pg_catalog.sum(total_amount) as collected
    from paid group by 1
  ),
  created_series as (
    select pg_catalog.to_char(pg_catalog.date_trunc(case when p_bucket = 'month' then 'month' else 'day' end, at_kst), 'YYYY-MM-DD') as bucket,
      pg_catalog.count(*) as order_count
    from created group by 1
  ),
  item_totals as (
    select name, pg_catalog.sum(quantity) as quantity, pg_catalog.sum(amount) as amount
    from lines group by name
  ),
  hour_item_totals as (
    select hour, name, pg_catalog.sum(quantity) as quantity, pg_catalog.sum(amount) as amount
    from lines group by hour, name
  ),
  hour_item_ranked as (
    select hour, name, quantity, amount,
      pg_catalog.row_number() over (partition by hour order by quantity desc, amount desc, name) as position,
      pg_catalog.count(*) over (partition by hour) as item_count
    from hour_item_totals
  )
  select pg_catalog.jsonb_build_object(
    'totals', pg_catalog.jsonb_build_object(
      'orderCount', (select pg_catalog.count(*) from created),
      'paidCount', (select pg_catalog.count(*) from paid),
      'collected', (select coalesce(pg_catalog.sum(total_amount), 0) from paid),
      'cancelledCount', (select pg_catalog.count(*) from created where status = 'cancelled' and total_amount >= 0),
      'cancelledAmount', (select coalesce(pg_catalog.sum(total_amount), 0) from created where status = 'cancelled' and total_amount >= 0),
      'unpaidCount', (select pg_catalog.count(*) from created where status <> 'cancelled' and payment_status = 'unpaid' and total_amount >= 0),
      'unpaidAmount', (select coalesce(pg_catalog.sum(total_amount), 0) from created where status <> 'cancelled' and payment_status = 'unpaid' and total_amount >= 0)
    ),
    'series', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'bucket', s.bucket, 'orderCount', s.order_count, 'paidCount', s.paid_count, 'collected', s.collected) order by s.bucket), '[]'::jsonb)
      from (
        select coalesce(p.bucket, c.bucket) as bucket, coalesce(c.order_count, 0) as order_count,
          coalesce(p.paid_count, 0) as paid_count, coalesce(p.collected, 0) as collected
        from paid_series p full join created_series c on c.bucket = p.bucket
      ) s
    ),
    'hours', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'hour', h.hour, 'paidCount', h.paid_count, 'collected', h.collected) order by h.hour), '[]'::jsonb)
      from (
        select pg_catalog.date_part('hour', at_kst)::integer as hour, pg_catalog.count(*) as paid_count, pg_catalog.sum(total_amount) as collected
        from paid group by 1
      ) h
    ),
    'methods', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'method', m.method, 'paidCount', m.paid_count, 'collected', m.collected)), '[]'::jsonb)
      from (
        select case when payment_method in ('manual_card', 'manual_cash', 'pg') then payment_method else 'other' end as method,
          pg_catalog.count(*) as paid_count, pg_catalog.sum(total_amount) as collected
        from paid where p_detail group by 1
      ) m
    ),
    'modes', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'mode', m.mode, 'paidCount', m.paid_count, 'collected', m.collected)), '[]'::jsonb)
      from (
        select service_mode as mode, pg_catalog.count(*) as paid_count, pg_catalog.sum(total_amount) as collected
        from paid where p_detail group by 1
      ) m
    ),
    'items', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'name', t.name, 'quantity', t.quantity, 'amount', t.amount) order by t.quantity desc, t.amount desc, t.name), '[]'::jsonb)
      from (select * from item_totals order by quantity desc, amount desc, name limit 1000) t
    ),
    'hourItems', (
      select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'hour', r.hour, 'name', r.name, 'quantity', r.quantity, 'amount', r.amount, 'itemCount', r.item_count)
        order by r.hour, r.position), '[]'::jsonb)
      from hour_item_ranked r where r.position <= 50
    )
  );
$$;

revoke all on function public.get_menu_sales_report(uuid, timestamptz, timestamptz, text, boolean) from public, anon, authenticated;
grant execute on function public.get_menu_sales_report(uuid, timestamptz, timestamptz, text, boolean) to service_role;

notify pgrst, 'reload schema';
commit;
