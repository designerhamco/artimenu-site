-- 손님 선결제 서버 흐름 (2026-12-14, docs/prepay-pg-decision.md). 20261214100000_add_order_prepay_foundation.sql 다음에 적용한다.
-- 1) quote_prepay_order: 결제창을 열기 전에 후결제와 같은 규칙(private.write_postpay_order)으로 금액을 계산한다.
--    주문을 실제로 쓰고 같은 블록 안에서 되돌리므로 메뉴·옵션·품절·접수 가드가 모두 그대로 검사된다.
--    (주문 번호 시퀀스 값 하나가 비어도 괜찮다: 번호는 전체 공용 식별 번호다.)
-- 2) finalize_prepay_order: PG 승인이 끝난 결제 시도로 주문을 쓰고, 금액이 그대로인지(p_expected_total) 확인한 뒤
--    주문을 결제 완료(pg)로, 결제 시도를 paid로 한 트랜잭션에 바꾼다. 실패하면 아무것도 쓰지 않고 앱이 PG 결제를 취소한다.
-- 모든 함수는 service role만 부른다.
begin;
set local lock_timeout = '5s';

alter table public.menu_order_payment_attempts
  add column request_text text
    check (request_text is null or (request_text = btrim(request_text) and char_length(request_text) between 1 and 300)),
  add column notification_phone text
    check (notification_phone is null or notification_phone ~ '^01[016789][0-9]{7,8}$');

create function public.quote_prepay_order(
  p_menu_site_id uuid,
  p_table_visit_session_id uuid,
  p_request_text text,
  p_lines jsonb
) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  s public.table_visit_sessions%rowtype;
  v_total integer;
begin
  select session_row.* into s from public.table_visit_sessions session_row
  where session_row.id = p_table_visit_session_id and session_row.menu_site_id = p_menu_site_id
    and session_row.revoked_at is null and session_row.expires_at > pg_catalog.clock_timestamp();
  if not found then raise exception using errcode = '42501', message = 'ORDER_VISIT_INACTIVE'; end if;
  if s.access_channel <> 'customer' then
    raise exception using errcode = '42501', message = 'PREPAY_CUSTOMER_ONLY';
  end if;
  if coalesce(s.order_expires_at, least(s.expires_at, s.created_at + interval '1 hour')) <= pg_catalog.clock_timestamp() then
    raise exception using errcode = '42501', message = 'ORDER_ACCESS_EXPIRED';
  end if;
  begin
    select w.total_amount into v_total
    from private.write_postpay_order(p_menu_site_id, p_table_visit_session_id, pg_catalog.gen_random_uuid(),
      p_request_text, p_lines, null::uuid, null::uuid, null::text, null::integer) w;
    raise exception using errcode = 'P0001', message = 'PREPAY_QUOTE_ROLLBACK';
  exception when sqlstate 'P0001' then
    if sqlerrm <> 'PREPAY_QUOTE_ROLLBACK' then raise; end if;
  end;
  if v_total is null or v_total < 1 then
    raise exception using errcode = '22023', message = 'PREPAY_AMOUNT_INVALID';
  end if;
  return v_total;
end; $$;

create function public.finalize_prepay_order(p_attempt_id uuid, p_payment_key text)
returns table (order_id uuid, order_number bigint, total_amount integer, is_duplicate boolean)
language plpgsql security invoker set search_path = '' as $$
declare
  a public.menu_order_payment_attempts%rowtype;
  o record;
begin
  if p_payment_key is null or char_length(p_payment_key) not between 1 and 200 then
    raise exception using errcode = '22023', message = 'PREPAY_PAYMENT_KEY_INVALID';
  end if;
  select * into a from public.menu_order_payment_attempts where id = p_attempt_id for update;
  if not found then raise exception using errcode = '22023', message = 'PREPAY_ATTEMPT_NOT_FOUND'; end if;
  if a.status = 'paid' and a.order_id is not null then
    return query select x.id, x.order_number, x.total_amount, true
      from public.menu_customer_orders x where x.id = a.order_id;
    return;
  end if;
  if a.status <> 'ready' then raise exception using errcode = '22023', message = 'PREPAY_ATTEMPT_CLOSED'; end if;

  select * into o from private.write_postpay_order(a.menu_site_id, a.table_visit_session_id, a.client_request_id::uuid,
    a.request_text, a.cart_snapshot, null::uuid, null::uuid, a.notification_phone, a.amount);
  if o.is_duplicate then raise exception using errcode = '22023', message = 'PREPAY_ORDER_CONFLICT'; end if;

  update public.menu_order_payment_attempts
    set status = 'paid', paid_at = pg_catalog.now(), provider_payment_key = p_payment_key,
        order_id = o.order_id, updated_at = pg_catalog.now()
    where id = a.id;
  update public.menu_customer_orders
    set payment_status = 'paid', payment_method = 'pg', payment_completed_at = pg_catalog.now(), payment_attempt_id = a.id
    where id = o.order_id;
  return query select o.order_id, o.order_number, o.total_amount, false;
end; $$;

revoke all on function public.quote_prepay_order(uuid, uuid, text, jsonb),
  public.finalize_prepay_order(uuid, text) from public, anon, authenticated;
grant execute on function public.quote_prepay_order(uuid, uuid, text, jsonb),
  public.finalize_prepay_order(uuid, text) to service_role;

commit;
