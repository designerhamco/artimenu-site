import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getAlimtalkBalanceState, readOrderAlimtalkAutoSettings } from "./order-ready-alimtalk";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("store-ops C step 4-4: 자동 발송 is off and 잔액 알림 is 10건 until the owner saves", () => {
  assert.deepEqual(readOrderAlimtalkAutoSettings(null), { auto: false, lowBalanceAlert: 10 });
  assert.deepEqual(readOrderAlimtalkAutoSettings({ order_alimtalk: { auto: true, lowBalanceAlert: 50 } }), { auto: true, lowBalanceAlert: 50 });
  assert.deepEqual(readOrderAlimtalkAutoSettings({ order_alimtalk: { auto: "yes", lowBalanceAlert: 7 } }), { auto: false, lowBalanceAlert: 10 });
  assert.deepEqual(readOrderAlimtalkAutoSettings({ order_alimtalk: { lowBalanceAlert: 0 } }).lowBalanceAlert, 0);
});

test("store-ops C step 4-4: balance state counts payable messages after reservations", () => {
  assert.deepEqual(getAlimtalkBalanceState({ balance: 0, reserved: 0, frozen: false }, 15, 10), { remaining: 0, insufficient: true, low: false });
  assert.deepEqual(getAlimtalkBalanceState({ balance: 150, reserved: 15, frozen: false }, 15, 10), { remaining: 9, insufficient: false, low: true });
  assert.deepEqual(getAlimtalkBalanceState({ balance: 1500, reserved: 0, frozen: false }, 15, 10), { remaining: 100, insufficient: false, low: false });
  assert.equal(getAlimtalkBalanceState({ balance: 150, reserved: 0, frozen: false }, 15, 0).low, false);
  assert.equal(getAlimtalkBalanceState({ balance: 1500, reserved: 0, frozen: true }, 15, 10).insufficient, true);
});

test("store-ops C step 4-4: 조리 완료 sends once by itself and a pickup call does not resend", () => {
  const kitchen = read("./server/order-management-service.ts");
  assert.match(kitchen, /autoSendReadyAlimtalk\(\{ menuSiteId, orderIds, actorUserId: context\.actorUserId \}\)/);
  const auto = read("./server/order-alimtalk-auto-service.ts");
  assert.match(auto, /readOrderAlimtalkAutoSettings\(site\.data\?\.settings\)\.auto/);
  assert.match(auto, /markPickupOrdersCalled/);
  assert.match(auto, /if \(!context\.isOwner\)/);
  const ready = read("./server/order-ready-alimtalk-service.ts");
  assert.match(ready, /export async function sendReadyAlimtalkAutomatically/);
  assert.match(ready, /if \(previous\) return summarize\(previous\);/);
  const pickup = read("./server/pickup-queue-service.ts");
  assert.match(pickup, /sendPickupAlimtalk\(menuSiteId, entry\.orderId, \{ resend: false \}\)/);
  assert.match(pickup, /sendPickupAlimtalk\(menuSiteId, result\.data\.order_id, \{ resend: true \}\)/);
  assert.match(pickup, /\.eq\("status", "waiting"\)\.in\("order_id", orderIds\)/);
});

test("store-ops C step 4-4: an empty wallet shows 못 보냄 · 잔액 부족 and 충전하기 only for the owner", () => {
  assert.match(read("../app/mypage/menus/[menuId]/orders/OrderAlimtalkCell.tsx"), /못 보냄 · 잔액 부족/);
  assert.match(read("../app/mypage/menus/[menuId]/pickup/PickupQueueDashboard.tsx"), /entry\.alimtalkBlocked \? <span className="am-ops-late-chip" role="status">못 보냄 · 잔액 부족/);
  const notice = read("../components/mypage/AlimtalkBalanceNotice.tsx");
  assert.match(notice, /canCharge && !onSettings \? <Link/);
  assert.match(read("../app/mypage/operations/page.tsx"), /key: "alimtalk"/);
});

test("store-ops C: 주방에서 조리 전 취소 reuses the unpaid cancel, limited to 조리 전, behind ⋯", () => {
  const action = read("../app/mypage/menus/[menuId]/kitchen/actions.ts");
  assert.match(action, /cancelUnpaidOrder\(\{ menuSiteId: input\?\.menuSiteId, orderId: input\?\.orderId, reason: input\?\.reason, fromTableDetail: true \}\)/);
  assert.match(read("./server/order-management-service.ts"), /canCancel: data\.permissions\.canCancelUnpaid === true/);
  const dashboard = read("../app/mypage/menus/[menuId]/kitchen/KitchenDashboard.tsx");
  // 조리 전 only; unpaid needs 주문 취소 권한, a paid one both halves (환불 후 취소, 2026-12-10).
  assert.match(dashboard, /\(order\.status === "received" \|\| order\.status === "accepted"\)\s+&& \(\(canCancel && order\.paymentStatus === "unpaid"\) \|\| \(canRefund && \(order\.paymentStatus === "manual_paid" \|\| order\.paymentStatus === "paid"\)\)\)/);
  assert.match(action, /refundPaidOrder\(\{ menuSiteId: input\?\.menuSiteId, orderId: input\?\.orderId, reason: input\?\.reason, beforeCookingOnly: true \}\)/);
  assert.match(read("./server/order-management-service.ts"), /canRefund: data\.permissions\.canCancelUnpaid === true && data\.permissions\.canMarkManualPayment === true/);
  assert.match(read("./server/order-management-service.ts"), /beforeCookingOnly && current\.status !== "received" && current\.status !== "accepted"/);
  const card = read("../app/mypage/menus/[menuId]/kitchen/KitchenOrderCard.tsx");
  assert.match(card, /<DropdownMenuItem variant="destructive" onSelect=\{cancel\}><X aria-hidden="true" \/> \{order\.paymentStatus === "manual_paid" \|\| order\.paymentStatus === "paid" \? "환불 후 취소" : "주문 취소"\}<\/DropdownMenuItem>/);
  assert.match(read("../app/mypage/menus/[menuId]/kitchen/KitchenCancelDialog.tsx"), /재료가 떨어졌어요/);
});

test("store-ops C: 여러 건 한꺼번에 접수하기 accepts only orders still waiting, with the 접수하기 permission", () => {
  const service = read("./server/order-management-service.ts");
  const batch = service.slice(service.indexOf("export async function acceptWaitingOrders"), service.indexOf("return { accepted, skipped"));
  assert.match(batch, /requireMenuSiteWriteAccess\(menuSiteId, "order\.manage", "order_status_management"\)/);
  assert.match(batch, /\.in\("id", orderIds\)\s*\.eq\("status", "received"\)/);
  assert.match(batch, /orderIds\.length > 100/);
  assert.match(read("../app/mypage/menus/[menuId]/orders/actions.ts"), /intent === "accept-batch"/);
  assert.match(read("../app/mypage/menus/[menuId]/orders/OrderManagementList.tsx"), /선택한 \$\{toAccept\.length\}건 접수하기/);
  assert.match(read("../app/mypage/menus/[menuId]/orders/OrderTableWorkspace.tsx"), /stage === "before"/);
});

test("store-ops C: cancelling an order cancels its pickup number, with a safety net on every queue read", () => {
  const orders = read("./server/order-management-service.ts");
  assert.match(orders, /cancelPickupEntriesForOrders\(\{ menuSiteId, orderIds: \[orderId\], actorUserId: context\.actorUserId \}\)/);
  const pickup = read("./server/pickup-queue-service.ts");
  assert.match(pickup, /\.in\("order_id", orderIds\)\.in\("status", \["waiting", "ready"\]\)/);
  assert.equal(pickup.match(/await cancelEntriesOfCancelledOrders\(menuSiteId\);/g)?.length, 2);
});
