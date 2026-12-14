// Run against an isolated in-memory Postgres engine; never loads project env or Production credentials.
// node scripts/qa-order-prepay-db.mjs /absolute/path/to/node_modules/@electric-sql/pglite
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const engine = process.argv[2];
if (!engine) throw new Error("Provide the absolute PGlite package path. See docs/prepay-pg-decision.md.");
const { PGlite } = createRequire(import.meta.url)(resolve(engine));
const db = new PGlite();
const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const menu = "33333333-3333-4333-8333-333333333333";
const menu2 = "44444444-4444-4444-8444-444444444444";
const table = "55555555-5555-4555-8555-555555555555";
const visit = "66666666-6666-4666-8666-666666666666";
const cipher = "v1.aaaa.bbbb.cccc";
const tables = ["menu_payment_providers", "menu_order_payment_attempts", "menu_order_payment_cancellations", "menu_payment_webhook_events"];
let checks = 0;
const pass = () => { checks++; };
const one = async (sql, params) => (await db.query(sql, params)).rows[0];
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema private;
    create table auth.users(id uuid primary key);
    create table public.menu_sites(id uuid primary key, user_id uuid references auth.users(id));
    create table public.menu_tables(id uuid not null, menu_site_id uuid not null, unique(menu_site_id, id));
    create table public.table_visit_sessions(id uuid not null, menu_site_id uuid not null, menu_table_id uuid not null, unique(menu_site_id, menu_table_id, id));
    create table public.menu_customer_orders(id uuid primary key default gen_random_uuid(), menu_site_id uuid not null, payment_method text, constraint menu_customer_orders_site_id_key unique(menu_site_id, id));
    grant usage on schema public, private to service_role;`);
  await db.query("insert into auth.users values($1),($2)", [owner, other]);
  await db.query("insert into menu_sites values($1,$2),($3,$4)", [menu, owner, menu2, other]);
  await db.query("insert into menu_tables values($1,$2)", [table, menu]);
  await db.query("insert into table_visit_sessions values($1,$2,$3)", [visit, menu, table]);
  await db.exec(await readFile(new URL("../supabase/migrations/20261214100000_add_order_prepay_foundation.sql", import.meta.url), "utf8"));

  for (const name of tables) {
    assert.equal((await one("select relrowsecurity as on from pg_class where relname=$1", [name])).on, true);
    for (const role of ["anon", "authenticated"]) {
      for (const permission of ["select", "insert", "update", "delete"]) {
        assert.equal((await one("select has_table_privilege($1,$2,$3) as ok", [role, name, permission])).ok, false);
      }
      await db.exec(`set role ${role}`);
      await assert.rejects(db.query(`select * from ${name}`), e => e.code === "42501");
      await db.exec("reset role");
    }
    pass();
  }

  const provider = (site, by, env = "test", extra = {}) => db.query(
    `insert into menu_payment_providers(menu_site_id, provider, environment, public_config, secret_ciphertext, secret_last4, updated_by, test_payment_passed_at)
     values($1,'toss',$2,'{"clientKey":"test_ck_x"}',$3,'abcd',$4,$5) returning *`,
    [site, env, extra.cipher ?? cipher, by, extra.passed ?? null]);
  await assert.rejects(provider(menu, other), /PAYMENT_PROVIDER_OWNER_REQUIRED/); pass();
  await assert.rejects(provider(menu, owner, "test", { cipher: "plain-secret" }), /secret_ciphertext/); pass();
  await assert.rejects(provider(menu, owner, "live", { passed: new Date() }), /test_pass_check/); pass();
  const config = (await provider(menu, owner)).rows[0];
  assert.match(config.webhook_token, /^[0-9a-f]{64}$/);
  assert.equal(config.status, "unverified"); pass();
  await assert.rejects(provider(menu, owner), /site_env_key/); pass();
  await assert.rejects(db.query("update menu_payment_providers set status='verified' where id=$1", [config.id]), /verified_check/); pass();
  const otherConfig = (await provider(menu2, other)).rows[0];

  const attempt = (site, cfg, orderId, request) => db.query(
    `insert into menu_order_payment_attempts(menu_site_id, provider_config_id, provider_order_id, menu_table_id, table_visit_session_id, client_request_id, cart_snapshot, amount)
     values($1,$2,$3,$4,$5,$6,'[{"menuItemId":"x","quantity":1}]',12000) returning *`,
    [site, cfg, orderId, table, visit, request]);
  await assert.rejects(attempt(menu, otherConfig.id, "order-other-1", "r0"), /provider_fk/); pass();
  await assert.rejects(attempt(menu, config.id, "bad id!", "r0"), /provider_order_id/); pass();
  const first = (await attempt(menu, config.id, "AM-abcdef123", "r1")).rows[0];
  assert.equal(first.status, "ready");
  assert.ok(new Date(first.expires_at) > new Date()); pass();
  await assert.rejects(attempt(menu, config.id, "AM-abcdef124", "r1"), /request_key/); pass();
  await assert.rejects(db.query("update menu_order_payment_attempts set status='paid' where id=$1", [first.id]), /paid_check/); pass();

  const cancel = (status, amount, key) => db.query(
    `insert into menu_order_payment_cancellations(menu_site_id, attempt_id, amount, reason, idempotency_key, status, settled_at)
     values($1,$2,$3,'손님 요청',$4,$5,$6) returning *`,
    [menu, first.id, amount, key, status, status === "succeeded" || status === "failed" ? new Date() : null]);
  await assert.rejects(cancel("requested", 12000, "cancel-key-0000001"), /PAYMENT_NOT_CANCELLABLE/); pass();
  await db.query("update menu_order_payment_attempts set status='paid', paid_at=now(), provider_payment_key='pk_1' where id=$1", [first.id]);
  await cancel("failed", 12000, "cancel-key-0000002");
  await cancel("succeeded", 5000, "cancel-key-0000003"); pass();
  await assert.rejects(cancel("requested", 7001, "cancel-key-0000004"), /PAYMENT_CANCEL_EXCEEDS_AMOUNT/); pass();
  await cancel("requested", 7000, "cancel-key-0000005");
  await assert.rejects(cancel("requested", 1, "cancel-key-0000006"), /PAYMENT_CANCEL_EXCEEDS_AMOUNT/); pass();
  await assert.rejects(cancel("failed", 1, "cancel-key-0000005"), /idempotency_key/); pass();

  const webhook = () => db.query(
    "insert into menu_payment_webhook_events(provider_config_id, dedupe_key, signature_valid, body_sha256) values($1,'pk_1:DONE',true,$2)",
    [config.id, "a".repeat(64)]);
  await webhook();
  await assert.rejects(webhook(), /dedupe_key/); pass();

  await assert.rejects(db.query("insert into menu_customer_orders(menu_site_id, payment_method) values($1,'pg')", [menu]), /pg_attempt_check/); pass();
  await db.query("insert into menu_customer_orders(menu_site_id, payment_method) values($1,'manual_card')", [menu]);
  const order = await one("insert into menu_customer_orders(menu_site_id, payment_method, payment_attempt_id) values($1,'pg',$2) returning id", [menu, first.id]);
  await db.query("update menu_order_payment_attempts set order_id=$1 where id=$2", [order.id, first.id]); pass();
  await assert.rejects(db.query("insert into menu_customer_orders(menu_site_id, payment_method, payment_attempt_id) values($1,'pg',$2)", [menu, first.id]), /payment_attempt_id_key|unique/); pass();

  console.log(`qa-order-prepay-db: ${checks} checks passed`);
} finally {
  await db.close();
}
