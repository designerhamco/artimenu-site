import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  isPickupAutoCompleteDue,
  pickupWaitMinutes,
  readPickupAutoCompleteMinutes,
  assertPickupQueueTransition,
  getPickupQueueNextStatus,
  normalizePickupQueueNumber,
  PickupQueueInputError,
} from "./pickup-queue";
import {
  isPickupQueueRuntimeEnabledForSite,
  isPickupQueueTemplate,
} from "./pickup-queue-runtime";

const SITE_ID = "11111111-1111-4111-8111-111111111111";

test("수동 대기번호는 1부터 9999까지만 허용한다", () => {
  assert.equal(normalizePickupQueueNumber("1"), 1);
  assert.equal(normalizePickupQueueNumber(9999), 9999);
  for (const value of [0, 10000, 1.5, "", "1번"]) {
    assert.throws(() => normalizePickupQueueNumber(value), PickupQueueInputError);
  }
});

test("대기번호 상태는 waiting에서 ready, ready에서 completed로만 전진한다", () => {
  assert.equal(assertPickupQueueTransition("waiting", "ready"), "ready");
  assert.equal(assertPickupQueueTransition("ready", "completed"), "completed");
  assert.equal(assertPickupQueueTransition("waiting", "cancelled"), "cancelled");
  assert.equal(getPickupQueueNextStatus("waiting"), "ready");
  assert.equal(getPickupQueueNextStatus("ready"), "completed");
  assert.equal(getPickupQueueNextStatus("completed"), null);
  assert.throws(() => assertPickupQueueTransition("completed", "ready"), PickupQueueInputError);
});

test("대기번호는 허용 목록·환경 변수 없이 모든 매장에서 열린다", () => {
  assert.equal(isPickupQueueTemplate("display_menu_a"), true);
  assert.equal(isPickupQueueTemplate("dining_aube_table_a"), false);
  assert.equal(isPickupQueueRuntimeEnabledForSite(SITE_ID), true);
  assert.equal(isPickupQueueRuntimeEnabledForSite("not-a-uuid"), false);
});

test("대기번호 migration은 server-only, RLS 강제, hard delete 금지 계약을 유지한다", () => {
  const sql = readFileSync(
    new URL("../supabase/migrations/20260901030618_add_manual_pickup_queue.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /create table public\.menu_pickup_queue_entries/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /force row level security/);
  assert.match(sql, /revoke all on table public\.menu_pickup_queue_entries from public, anon, authenticated, service_role/);
  assert.match(sql, /grant select, insert, update on table public\.menu_pickup_queue_entries to service_role/);
  assert.doesNotMatch(sql, /grant delete|delete from public\.menu_pickup_queue_entries/i);
  assert.match(sql, /source in \('manual', 'external'\)/);
});

test("주문 번호 = 대기번호 (4-2): 주문 연결 칸, 큰 주문 번호 허용, 주문당 하나, 조리 완료에서 자동 등록", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261207120000_link_pickup_queue_to_orders.sql", import.meta.url), "utf8");
  assert.match(sql, /add column order_id uuid references public\.menu_customer_orders\(id\) on delete restrict/);
  assert.match(sql, /alter column queue_number type bigint/);
  assert.match(sql, /source in \('manual', 'external', 'order'\)/);
  assert.match(sql, /queue_number >= 1 and \(source = 'order' or queue_number <= 9999\)/);
  assert.match(sql, /create unique index menu_pickup_queue_order_uidx/);
  assert.doesNotMatch(sql, /grant |delete from/i);
  const kitchen = readFileSync(new URL("./server/order-management-service.ts", import.meta.url), "utf8");
  assert.match(kitchen, /action === "finish"[\s\S]*enqueueFinishedPickupOrders/);
  const service = readFileSync(new URL("./server/pickup-queue-service.ts", import.meta.url), "utf8");
  // A serving store enqueues only 매장 · 자리 미정 / 포장 orders (2026-12-18, 테이블 없는 주문).
  assert.match(service, /if \(!pickupStore\) query = query\.neq\("service_mode", "table"\);/);
  assert.match(service, /source: "order"/);
  assert.match(service, /status: "served"[\s\S]*\.eq\("status", "ready"\)/);
});

test("자동 픽업 완료 (4-3): 저장값 없으면 10분, 끔·5·10·15만, 부른 뒤 시간이 지나면 완료 대상", () => {
  assert.equal(readPickupAutoCompleteMinutes({}), 10);
  assert.equal(readPickupAutoCompleteMinutes({ pickup_queue: { autoCompleteMinutes: 0 } }), 0);
  assert.equal(readPickupAutoCompleteMinutes({ pickup_queue: { autoCompleteMinutes: 15 } }), 15);
  assert.equal(readPickupAutoCompleteMinutes({ pickup_queue: { autoCompleteMinutes: 7 } }), 10);
  const called = "2026-12-07T10:00:00.000Z";
  const at = (minutes: number) => Date.parse(called) + minutes * 60_000;
  assert.equal(isPickupAutoCompleteDue(called, 10, at(9.9)), false);
  assert.equal(isPickupAutoCompleteDue(called, 10, at(10)), true);
  assert.equal(isPickupAutoCompleteDue(called, 0, at(60)), false, "끔이면 자동 완료 없음");
  assert.equal(isPickupAutoCompleteDue(null, 10, at(60)), false);
  assert.equal(pickupWaitMinutes(called, at(5.5)), 5);
  assert.equal(pickupWaitMinutes(null, at(5)), 0);
  const sql = readFileSync(new URL("../supabase/migrations/20261207150000_pickup_queue_auto_complete.sql", import.meta.url), "utf8");
  assert.match(sql, /add column auto_completed boolean not null default false/);
  assert.match(sql, /completed_by is null and auto_completed and status = 'completed'/);
  const service = readFileSync(new URL("./server/pickup-queue-service.ts", import.meta.url), "utf8");
  assert.match(service, /await autoCompleteCalledEntries\(menuSiteId, autoCompleteMinutes\)/);
  assert.match(service, /await autoCompleteCalledEntries\(menuSiteId, readPickupAutoCompleteMinutes\(menuData\.menuSite\.settings\)\)/);
  assert.match(service, /자동 픽업 완료 시간은 사장님만/);
});
