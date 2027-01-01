// Run against an isolated in-memory Postgres engine; never loads project env or Production credentials.
// node scripts/qa-purchase-application-db.mjs /absolute/path/to/node_modules/@electric-sql/pglite
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const engine = process.argv[2];
if (!engine) throw new Error("Provide the absolute PGlite package path.");
const { PGlite } = createRequire(import.meta.url)(resolve(engine));
const db = new PGlite();
const id = n => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const [owner, other, admin] = [id(1), id(2), id(3)];
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const fails = async (promise, pattern) => { await assert.rejects(promise, pattern); checks++; };
const one = async (sql, params) => (await db.query(sql, params)).rows[0];

try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema private; create schema storage;
    create table auth.users(id uuid primary key);
    create table public.admin_users(user_id uuid primary key);
    create table public.menu_sites(id uuid primary key);
    create table public.business_profiles(id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
      business_registration_number text not null, representative_name text not null, business_status text, updated_at timestamptz default now());
    create table public.business_subscriptions(id uuid primary key default gen_random_uuid(), user_id uuid, business_profile_id uuid references public.business_profiles(id), trial_started_at timestamptz);
    create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    grant usage on schema public, private to service_role, authenticated, anon;
    grant select on public.admin_users to service_role; grant select, insert, update on public.business_profiles to service_role;`);
  await db.query("insert into auth.users values($1),($2),($3)", [owner, other, admin]);
  await db.query("insert into admin_users values($1)", [admin]);
  const profile = (await one("insert into business_profiles(user_id,business_registration_number,representative_name) values($1,'1234567890','홍길동') returning id", [owner])).id;
  const profile2 = (await one("insert into business_profiles(user_id,business_registration_number,representative_name) values($1,'2234567890','이몽룡') returning id", [other])).id;
  await db.query("insert into business_subscriptions(user_id,business_profile_id,trial_started_at) values($1,$2,now()),($3,$4,null)", [owner, profile, other, profile2]);
  await db.exec(await readFile(new URL("../supabase/migrations/20270101144130_add_business_purchase_applications.sql", import.meta.url), "utf8"));

  // 무료 체험을 쓴 줄에만 번호를 채운다
  const trials = (await db.query("select trial_business_number n from business_subscriptions order by n nulls last")).rows;
  assert.deepEqual(trials.map(row => row.n), ["1234567890", null]); checks++;
  ok((await one("select public from storage.buckets where id='business-documents'")).public === false);

  // 손님·로그인 사용자는 읽거나 쓸 수 없고 승인 함수도 부를 수 없다
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    await fails(db.query("select * from business_purchase_applications"), e => e.code === "42501");
    await fails(db.query("select review_business_purchase_application($1,$2,true)", [id(9), admin]), e => e.code === "42501");
    await db.exec("reset role");
  }

  await db.exec("set role service_role");
  const add = (user, prof, no, name, slug) => one(`insert into business_purchase_applications(user_id,business_profile_id,business_registration_number,representative_name,slug,order_payload,applicant_relation,applicant_name)
    values($1,$2,$3,$4,$5,'{"a":1}','employee','김하나') returning *`, [user, prof, no, name, slug]);
  const review = (application, by, approve, reason = null) => one("select * from review_business_purchase_application($1,$2,$3,$4)", [application, by, approve, reason]);
  const a = await add(owner, profile, "1234567890", "홍길동", "my-cafe");
  ok(a.status === "reviewing");
  await fails(add(owner, profile, "1234567890", "홍길동", "other-cafe"), /open_user_key/);
  await fails(add(other, profile2, "2234567890", "이몽룡", "my-cafe"), /open_slug_key/);
  await fails(db.query("delete from business_purchase_applications"), e => e.code === "42501");

  await fails(review(a.id, owner, true), /ADMIN_REQUIRED/);
  await fails(review(a.id, admin, null), /DECISION_REQUIRED/);
  await fails(review(a.id, admin, false, "  "), /REASON_REQUIRED/);
  ok((await review(a.id, admin, false, " 위임장에 서명이 없어요 ")).reject_reason === "위임장에 서명이 없어요");
  await fails(review(a.id, admin, true), /NOT_REVIEWING/);
  ok((await one("select representative_checked_at c from business_profiles where id=$1", [profile])).c === null);

  await db.query("update business_purchase_applications set status='reviewing', reject_reason=null where id=$1", [a.id]);
  const approved = await review(a.id, admin, true);
  const days = (new Date(approved.approved_until) - new Date(approved.reviewed_at)) / 86400000;
  ok(approved.status === "approved" && days > 29.9 && days < 30.1 && approved.reviewed_by === admin);
  ok((await one("select representative_check_method m from business_profiles where id=$1", [profile])).m === "document");

  // 같은 정보로 다시 인증하면 남고, 사업자나 대표자가 바뀌면 지워진다
  await db.query("update business_profiles set business_status='계속사업자' where id=$1", [profile]);
  ok((await one("select representative_check_method m from business_profiles where id=$1", [profile])).m === "document");
  await db.query("update business_profiles set representative_name='성춘향' where id=$1", [profile]);
  ok((await one("select representative_checked_at c from business_profiles where id=$1", [profile])).c === null);

  // 끝난 신청은 주소와 자리를 비운다. 사업자가 바뀐 신청은 승인되지 않는다
  await db.query("update business_purchase_applications set status='completed' where id=$1", [a.id]);
  const b = await add(other, profile2, "2234567890", "이몽룡", "my-cafe");
  await db.query("update business_profiles set business_registration_number='3234567890' where id=$1", [profile2]);
  await fails(review(b.id, admin, true), /BUSINESS_CHANGED/);
  ok((await one("select status s from business_purchase_applications where id=$1", [b.id])).s === "reviewing");
  await db.exec("reset role");
  await db.query("update business_subscriptions set business_profile_id=null");
  await db.query("delete from auth.users where id=$1", [other]);
  ok((await db.query("select 1 from business_purchase_applications where id=$1", [b.id])).rows.length === 0);
  console.log(`purchase application DB checks passed: ${checks}`);
} finally {
  await db.close();
}
