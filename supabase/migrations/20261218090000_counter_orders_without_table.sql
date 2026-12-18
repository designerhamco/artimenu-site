begin;
set local lock_timeout = '5s';

-- 테이블 없는 주문 (2026-12-18, canvas TakeoutE; user: "설계안대로 진행"): staff take orders that have no table yet
-- (매장 · 자리 미정) or never will (포장). Orders stay tied to a menu_tables row and its checks, so each store gets one
-- hidden operating point of kind 'counter'. It never appears in the floor plan, QR lists, table counts or receiving
-- checks; customers cannot open a visit on it (until 대표 QR ordering). The order itself says how it is served.

alter table public.menu_tables drop constraint if exists menu_tables_point_kind_check;
alter table public.menu_tables
  add constraint menu_tables_point_kind_check check (point_kind in ('table', 'kiosk', 'counter')),
  add constraint menu_tables_counter_closed check (
    point_kind <> 'counter'
    or (not customer_order_enabled and not customer_call_enabled and not terminal_order_enabled and not terminal_call_enabled)
  );
create unique index menu_tables_one_counter_idx on public.menu_tables(menu_site_id) where point_kind = 'counter';

alter table public.menu_customer_orders
  add column service_mode text not null default 'table',
  add constraint menu_customer_orders_service_mode_check check (service_mode in ('table', 'here', 'takeout'));
comment on column public.menu_customer_orders.service_mode is
  'table = ordered at a table or kiosk; here = 매장 · 자리 미정; takeout = 포장. here/takeout orders sit on the hidden counter point.';

-- The counter point is not part of the layout: creating it never waits for 주문 받기 to be switched off.
create or replace function private.guard_floor_layout_write()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_table_name = 'menu_tables' and new.point_kind = 'counter' then
    return new;
  end if;
  if tg_table_name = 'menu_floor_plans' or tg_op = 'INSERT' then
    perform private.assert_floor_reception_paused(new.menu_site_id);
  elsif old.label is distinct from new.label
    or (old.status is distinct from new.status and ('archived' in (old.status, new.status))) then
    -- Order/call switches, reconnection and ordinary status updates do not change the layout.
    perform private.assert_floor_reception_paused(new.menu_site_id);
    if new.status = 'archived' and old.status <> 'archived' and (
      exists (
        select 1 from public.menu_customer_orders o where o.menu_site_id = new.menu_site_id
          and (o.menu_table_id = new.id or o.service_table_id = new.id)
          and o.status <> 'cancelled' and (o.status <> 'served' or o.payment_status = 'unpaid')
      ) or exists (
        select 1 from public.menu_order_settlement_groups g where g.menu_site_id = new.menu_site_id
          and g.closed_at is null and new.id = any(g.table_ids)
      )
    ) then
      raise exception using errcode = 'P0001', message = 'FLOOR_POINT_HAS_OPEN_ORDERS';
    end if;
  end if;
  return new;
end;
$$;

-- No customer or tablet visit opens on the counter point.
create or replace function private.guard_kiosk_visit()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if exists(select 1 from public.menu_tables where id = new.menu_table_id
    and menu_site_id = new.menu_site_id and point_kind = 'counter') then
    raise exception using errcode = '42501', message = 'COUNTER_POINT_NO_VISIT';
  end if;
  if new.access_channel<>'terminal' and exists(select 1 from public.menu_tables where id=new.menu_table_id
    and menu_site_id=new.menu_site_id and point_kind='kiosk') then
    raise exception using errcode='42501',message='KIOSK_TERMINAL_REQUIRED';
  end if;
  return new;
end; $$;

-- A staff order on the counter point does not need the store's 주문 받기 switch (that switch is about customers
-- ordering by themselves); the menu must still be published and the point active. Everything else is unchanged.
create or replace function private.guard_order_point_reception()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare v_session public.table_visit_sessions%rowtype; v_point public.menu_tables%rowtype;
  v_site public.menu_sites%rowtype; v_order boolean; v_allowed boolean; v_staff boolean := false;
begin
  v_order := tg_table_name='menu_customer_orders';
  select * into v_site from public.menu_sites where id=new.menu_site_id for share;
  if not found or v_site.status<>'published' then raise exception using errcode='42501',message='POINT_RECEPTION_UNAVAILABLE'; end if;
  select * into v_point from public.menu_tables where id=new.menu_table_id and menu_site_id=new.menu_site_id for share;
  if not found or v_point.status<>'active' then raise exception using errcode='42501',message='POINT_RECEPTION_UNAVAILABLE'; end if;
  -- Only orders have staff_created_by; calls never take this path.
  if v_order then
    v_staff := new.staff_created_by is not null and new.table_visit_session_id is null;
  end if;
  if v_point.point_kind = 'counter' and not v_staff then
    raise exception using errcode='42501',message='POINT_RECEPTION_UNAVAILABLE';
  end if;
  if v_staff then
    if v_point.point_kind <> 'counter' and v_site.settings #> '{table_order,orderEnabled}' is distinct from 'true'::jsonb then
      raise exception using errcode='42501',message='POINT_RECEPTION_UNAVAILABLE';
    end if;
    return new;
  end if;
  select * into v_session from public.table_visit_sessions where id=new.table_visit_session_id
    and menu_site_id=new.menu_site_id and menu_table_id=new.menu_table_id
    and revoked_at is null and expires_at>pg_catalog.clock_timestamp();
  if not found or (v_point.point_kind='kiosk' and v_session.access_channel<>'terminal') then
    raise exception using errcode='42501',message='POINT_RECEPTION_UNAVAILABLE';
  end if;
  if v_order then
    v_allowed := v_site.settings #> '{table_order,orderEnabled}'='true'::jsonb
      and case when v_session.access_channel='terminal' then v_point.terminal_order_enabled else v_point.customer_order_enabled end;
  else
    v_allowed := v_site.settings #> '{table_order,callEnabled}'='true'::jsonb
      and case when v_session.access_channel='terminal' then v_point.terminal_call_enabled else v_point.customer_call_enabled end;
  end if;
  if v_allowed is distinct from true then raise exception using errcode='42501',message='POINT_RECEPTION_UNAVAILABLE'; end if;
  return new;
end; $$;

-- Orders never move onto or off the counter point (a moved order would keep the wrong service_mode).
create function private.guard_counter_order_move()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.service_table_id is distinct from old.service_table_id and (old.service_mode <> 'table' or exists(
    select 1 from public.menu_tables where id = new.service_table_id and menu_site_id = new.menu_site_id and point_kind = 'counter')) then
    raise exception using errcode = 'P0001', message = 'COUNTER_ORDER_MOVE';
  end if;
  return new;
end; $$;
create trigger guard_counter_order_move before update of service_table_id on public.menu_customer_orders
  for each row execute function private.guard_counter_order_move();
revoke all on function private.guard_counter_order_move() from public, anon, authenticated;

-- The store's counter point, made the first time it is needed (service role only; callers check permissions).
create function public.ensure_counter_point(p_menu_site_id uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from public.menu_tables where menu_site_id = p_menu_site_id and point_kind = 'counter';
  if found then
    update public.menu_tables set status = 'active', archived_at = null
      where id = v_id and status <> 'active';
    return v_id;
  end if;
  insert into public.menu_tables (menu_site_id, label, point_kind, status, token_hash,
    customer_order_enabled, customer_call_enabled, terminal_order_enabled, terminal_call_enabled)
  values (p_menu_site_id, '카운터', 'counter', 'active',
    pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(gen_random_uuid()::text || pg_catalog.clock_timestamp()::text, 'UTF8')), 'hex'),
    false, false, false, false)
  on conflict (menu_site_id) where point_kind = 'counter' do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.menu_tables where menu_site_id = p_menu_site_id and point_kind = 'counter';
  end if;
  return v_id;
end; $$;
revoke all on function public.ensure_counter_point(uuid) from public, anon, authenticated;
grant execute on function public.ensure_counter_point(uuid) to service_role;

-- 직접 주문 받기 with 매장 · 자리 미정 / 포장: the same order writer as v2, then the order is marked with its mode.
create function public.submit_manual_staff_order_v3(
  p_menu_site_id uuid, p_table_id uuid, p_actor_user_id uuid, p_client_request_id uuid,
  p_lines jsonb, p_notification_phone text, p_expected_total integer, p_request_text text, p_service_mode text
) returns table(order_id uuid, order_number bigint, order_status text, payment_status text, total_amount integer, is_duplicate boolean)
language plpgsql security invoker set search_path = '' as $$
declare v_kind text; result record;
begin
  if p_service_mode is null or p_service_mode not in ('table', 'here', 'takeout') then
    raise exception using errcode = '22023', message = 'ORDER_SERVICE_MODE';
  end if;
  select point_kind into v_kind from public.menu_tables where id = p_table_id and menu_site_id = p_menu_site_id;
  if not found or (v_kind = 'counter') <> (p_service_mode <> 'table') then
    raise exception using errcode = '22023', message = 'ORDER_SERVICE_MODE';
  end if;
  select * into result from private.write_postpay_order(
    p_menu_site_id, null, p_client_request_id, p_request_text, p_lines,
    p_table_id, p_actor_user_id, p_notification_phone, p_expected_total
  );
  if p_service_mode <> 'table' and not result.is_duplicate then
    update public.menu_customer_orders set service_mode = p_service_mode
      where id = result.order_id and menu_site_id = p_menu_site_id;
  end if;
  return query select result.order_id, result.order_number, result.order_status, result.payment_status, result.total_amount, result.is_duplicate;
end; $$;
revoke all on function public.submit_manual_staff_order_v3(uuid, uuid, uuid, uuid, jsonb, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_manual_staff_order_v3(uuid, uuid, uuid, uuid, jsonb, text, integer, text, text)
  to service_role;

notify pgrst, 'reload schema';
commit;
