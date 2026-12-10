import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { finishedImportantIds, importantMark, normalizeImportantMemo } from "./important-table";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("중요 테이블 memo: trimmed, empty is none, at most 20 characters as seen", () => {
  assert.deepEqual(normalizeImportantMemo("  알레르기   있음 "), { memo: "알레르기 있음" });
  assert.deepEqual(normalizeImportantMemo(""), { memo: null });
  assert.deepEqual(normalizeImportantMemo(undefined), { memo: null });
  assert.deepEqual(normalizeImportantMemo("가".repeat(20)), { memo: "가".repeat(20) });
  assert.ok("error" in normalizeImportantMemo("가".repeat(21)));
  assert.deepEqual(normalizeImportantMemo("🎂".repeat(20)), { memo: "🎂".repeat(20) });
});

test("중요 테이블 mark: read from the stored columns", () => {
  assert.equal(importantMark({ important_at: null, important_memo: null }), null);
  assert.deepEqual(importantMark({ important_at: "2026-12-07T00:00:00Z", important_memo: null }), { memo: null });
  assert.deepEqual(importantMark({ important_at: "2026-12-07T00:00:00Z", important_memo: "단골" }), { memo: "단골" });
});

test("중요 테이블 clears when the point shows no current order (moved orders count on their new table)", () => {
  assert.deepEqual(finishedImportantIds(["a", "b", "c"], [
    { menu_table_id: "a", service_table_id: null },
    { menu_table_id: "b", service_table_id: "c" },
  ]), ["b"]);
  assert.deepEqual(finishedImportantIds(["a"], []), ["a"]);
});

test("중요 테이블 is wired into the screens, the server and the migration", () => {
  const migration = read("../supabase/migrations/20261207180000_add_important_tables.sql");
  assert.match(migration, /add column important_at timestamptz/);
  assert.match(migration, /char_length\(important_memo\) between 1 and 20/);
  const service = read("./server/important-table-service.ts");
  assert.match(service, /requireMenuSiteWriteAccess\(menuSiteId, "order\.manage", "order_status_management"\)/);
  assert.match(service, /처리할 주문이 있는 테이블만/);
  assert.match(read("./server/order-management-service.ts"), /if \(!history\) await clearFinishedImportantTables\(menuSiteId\);/);
  assert.match(read("./server/call-management-service.ts"), /await clearFinishedImportantTables\(menuSiteId\);/);
  assert.match(read("../app/mypage/menus/[menuId]/kitchen/KitchenOrderCard.tsx"), /<AmImportantMemo mark=\{order\.important\} \/>/);
  assert.match(read("../app/mypage/menus/[menuId]/calls/CallDashboard.tsx"), /<AmImportantStar mark=\{call\.important\} \/>/);
  assert.match(read("../components/mypage/OrderCardSummary.tsx"), /<AmImportantStar mark=\{important\} \/>/);
  assert.match(read("../app/mypage/menus/[menuId]/orders/OrderPointDetail.tsx"), /<ImportantTableControl /);
});
