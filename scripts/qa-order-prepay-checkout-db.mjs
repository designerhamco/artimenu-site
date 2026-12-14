// 손님 선결제 DB 함수 검사 (quote_prepay_order · finalize_prepay_order). 격리된 메모리 Postgres(PGlite)에서만 돈다.
// 주문을 쓰는 private.write_postpay_order는 같은 시그니처의 가짜로 바꿔 흐름(되돌리기 · 한 번만 · 금액 확인)만 본다.
// node scripts/qa-order-prepay-checkout-db.mjs /absolute/path/to/node_modules/@electric-sql/pglite
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const engine = process.argv[2];
if (!engine) throw new Error("Provide the absolute PGlite package path. See docs/prepay-pg-decision.md.");
const { PGlite } = createRequire(import.meta.url)(resolve(engine));
const db = new PGlite();
const owner = "11111111-1111-4111-8111-111111111111";
const menu = "33333333-3333-4333-8333-333333333333";
const table = "55555555-5555-4555-8555-555555555555";
const visit = "66666666-6666-4666-8666-666666666666";
const terminal = "77777777-7777-4777-8777-777777777777";
const cipher = "v1.aaaa.bbbb.cccc";
let checks = 0;
const pass = () => { checks++; };
const one = async (sql, params) => (await db.query(sql, params)).rows[0];
const fails = async (sql, params, pattern) => { await assert.rejects(db.query(sql, params), pattern); pass(); };
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema private;
    create table auth.users(id uuid primary key);
    create table public.menu_sites(id uuid primary key, user_id uuid references auth.users(id));
    create table public.menu_tables(id uuid not null, menu_site_id uuid not null, unique(menu_site_id, id));
    create table public.table_visit_sessions(id uuid not null, menu_site_id uuid not null, menu_table_id uuid not null,
      access_channel text not null default 'customer', revoked_at timestamptz, expires_at timestamptz not null default now() + interval '2 hours',
      order_expires_at timestamptz, created_at timestamptz not null default now(), unique(menu_site_id, menu_table_id, id));
    create table public.menu_customer_orders(id uuid primary key default gen_random_uuid(), menu_site_id uuid not null,
      order_number bigint generated always as identity, table_visit_session_id uuid, client_request_id uuid, total_amount integer not null,
      payment_status text not null default 'unpaid', payment_method text, payment_completed_at timestamptz,
      constraint menu_customer_orders_site_id_key unique(menu_site_id, id), unique(table_visit_session_id, client_request_id));
    grant usage on schema public, private to service_role;`);
  // 가짜 주문 쓰기: 줄마다 price × quantity, 품절이면 not orderable, 기대 금액이 다르면 ORDER_PRICE_CHANGED.
  await db.exec(`create function private.write_postpay_order(p_menu_site_id uuid, p_table_visit_session_id uuid, p_client_request_id uuid,
      p_request_text text, p_lines jsonb, p_staff_table_id uuid, p_staff_user_id uuid, p_notification_phone text, p_expected_total integer)
    returns table(order_id uuid, order_number bigint, order_status text, payment_status text, total_amount integer, is_duplicate boolean)
    language plpgsql set search_path = '' as $$
    declare v_total integer; v_row public.menu_customer_orders%rowtype;
    begin
      select x.* into v_row from public.menu_customer_orders x where x.table_visit_session_id = p_table_visit_session_id and x.client_request_id = p_client_request_id;
      if found then return query select v_row.id, v_row.order_number, 'received'::text, v_row.payment_status, v_row.total_amount, true; return; end if;
      if exists (select 1 from jsonb_array_elements(p_lines) l where l->>'soldOut' = 'true') then raise exception 'Menu item is not orderable'; end if;
      select coalesce(sum((l->>'price')::integer * (l->>'quantity')::integer), 0) into v_total from jsonb_array_elements(p_lines) l;
      insert into public.menu_customer_orders(menu_site_id, table_visit_session_id, client_request_id, total_amount)
        values (p_menu_site_id, p_table_visit_session_id, p_client_request_id, 0) returning * into v_row;
      if p_expected_total is not null and p_expected_total <> v_total then raise exception using errcode = '22023', message = 'ORDER_PRICE_CHANGED'; end if;
      update public.menu_customer_orders set total_amount = v_total where id = v_row.id;
      return query select v_row.id, v_row.order_number, 'received'::text, 'unpaid'::text, v_total, false;
    end; $$;`);
  await db.query("insert into auth.users values($1)", [owner]);
  await db.query("insert into menu_sites values($1,$2)", [menu, owner]);
  await db.query("insert into menu_tables values($1,$2)", [table, menu]);
  await db.query("insert into table_visit_sessions(id, menu_site_id, menu_table_id) values($1,$2,$3)", [visit, menu, table]);
  await db.query("insert into table_visit_sessions(id, menu_site_id, menu_table_id, access_channel) values($1,$2,$3,'terminal')", [terminal, menu, table]);
  for (const file of ["20261214100000_add_order_prepay_foundation.sql", "20261214190000_prepay_order_checkout.sql"]) {
    await db.exec(await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), "utf8"));
  }
  const lines = JSON.stringify([{ price: 9500, quantity: 1 }, { price: 4500, quantity: 2 }]);

  // 1) 금액 계산은 주문을 남기지 않는다.
  assert.equal((await one("select public.quote_prepay_order($1,$2,null,$3::jsonb) as total", [menu, visit, lines])).total, 18500); pass();
  assert.equal(Number((await one("select count(*) as n from menu_customer_orders")).n), 0); pass();
  // 2) 품절·공용 기기·만료는 계산 단계에서 막힌다.
  await fails("select public.quote_prepay_order($1,$2,null,$3::jsonb)", [menu, visit, JSON.stringify([{ price: 1000, quantity: 1, soldOut: true }])], /not orderable/);
  await fails("select public.quote_prepay_order($1,$2,null,$3::jsonb)", [menu, terminal, lines], /PREPAY_CUSTOMER_ONLY/);
  await db.query("update table_visit_sessions set order_expires_at = now() - interval '1 minute' where id = $1", [visit]);
  await fails("select public.quote_prepay_order($1,$2,null,$3::jsonb)", [menu, visit, lines], /ORDER_ACCESS_EXPIRED/);
  await db.query("update table_visit_sessions set order_expires_at = null where id = $1", [visit]);

  // 3) 결제 시도 → 승인 후 주문 쓰기.
  await db.query(`insert into menu_payment_providers(menu_site_id, provider, environment, public_config, secret_ciphertext, secret_last4, status, verified_at, test_payment_passed_at, updated_by)
    values ($1,'toss','test','{}',$2,'abcd','verified',now(),now(),$3)`, [menu, cipher, owner]);
  const provider = (await one("select id from menu_payment_providers"))?.id;
  const attempt = async (orderId, amount, requestId) => (await one(`insert into menu_order_payment_attempts(menu_site_id, provider_config_id, provider_order_id, menu_table_id,
      table_visit_session_id, client_request_id, cart_snapshot, amount, notification_phone) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,'01012345678') returning id`,
    [menu, provider, orderId, table, visit, requestId, lines, amount])).id;
  const a1 = await attempt("AM-order-0001", 18500, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  const done = await one("select * from public.finalize_prepay_order($1,'pay-key-1')", [a1]);
  assert.equal(done.total_amount, 18500); assert.equal(done.is_duplicate, false); pass();
  const order = await one("select * from menu_customer_orders where id = $1", [done.order_id]);
  assert.equal(order.payment_status, "paid"); assert.equal(order.payment_method, "pg"); assert.equal(order.payment_attempt_id, a1); assert.ok(order.payment_completed_at); pass();
  const row = await one("select * from menu_order_payment_attempts where id = $1", [a1]);
  assert.equal(row.status, "paid"); assert.equal(row.order_id, done.order_id); assert.equal(row.provider_payment_key, "pay-key-1"); pass();
  // 4) 같은 시도를 다시 불러도(웹훅 · 새로고침) 주문은 하나.
  const again = await one("select * from public.finalize_prepay_order($1,'pay-key-1')", [a1]);
  assert.equal(again.order_id, done.order_id); assert.equal(again.is_duplicate, true); pass();
  assert.equal(Number((await one("select count(*) as n from menu_customer_orders")).n), 1); pass();
  // 5) 그사이 금액이 바뀌면 아무것도 쓰지 않는다 (앱이 결제를 취소).
  const a2 = await attempt("AM-order-0002", 17000, "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
  await fails("select * from public.finalize_prepay_order($1,'pay-key-2')", [a2], /ORDER_PRICE_CHANGED/);
  assert.equal((await one("select status from menu_order_payment_attempts where id = $1", [a2])).status, "ready"); pass();
  assert.equal(Number((await one("select count(*) as n from menu_customer_orders")).n), 1); pass();
  // 6) 닫힌 시도와 잘못된 결제 키는 거절.
  await db.query("update menu_order_payment_attempts set status = 'failed', failure_code = 'PAY_PROCESS_CANCELED' where id = $1", [a2]);
  await fails("select * from public.finalize_prepay_order($1,'pay-key-2')", [a2], /PREPAY_ATTEMPT_CLOSED/);
  await fails("select * from public.finalize_prepay_order($1,'')", [a1], /PREPAY_PAYMENT_KEY_INVALID/);
  // 7) 손님 휴대폰 형식과 권한.
  await fails(`update menu_order_payment_attempts set notification_phone = '12345' where id = $1`, [a1], /check constraint/);
  for (const role of ["anon", "authenticated"]) {
    for (const fn of ["quote_prepay_order(uuid,uuid,text,jsonb)", "finalize_prepay_order(uuid,text)"]) {
      assert.equal((await one(`select has_function_privilege($1, 'public.${fn}', 'execute') as ok`, [role])).ok, false); pass();
    }
  }
  assert.equal((await one("select has_function_privilege('service_role', 'public.finalize_prepay_order(uuid,text)', 'execute') as ok")).ok, true); pass();
  console.log(`qa-order-prepay-checkout-db: ${checks} checks passed`);
} finally {
  await db.close();
}
