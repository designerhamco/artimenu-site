-- 주문 받기 (직원이 넣는 주문) could never be saved: the reception guard added on 2026-11-03 requires a live
-- customer visit session, and staff orders (2026-11-24) have none, so every one was refused with
-- POINT_RECEPTION_UNAVAILABLE. A staff order (staff_created_by set, no visit session) now skips only the
-- session and per-device checks. The menu must still be published, the table active and the store's
-- 주문 받기 on. Customer orders and calls are checked exactly as before.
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
  if v_staff then
    if v_site.settings #> '{table_order,orderEnabled}' is distinct from 'true'::jsonb then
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

revoke all on function private.guard_order_point_reception() from public, anon, authenticated;
