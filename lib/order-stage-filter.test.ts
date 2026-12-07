import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { orderMatchesStage } from "./order-management-list";

test("주문 단계 버튼은 접수 전 · 조리 중 · 서빙 대기 · 미결제로 주문을 나눈다", () => {
  const order = (status: string, paymentStatus = "unpaid") => ({ status, paymentStatus });
  assert.equal(orderMatchesStage(order("received"), "before"), true);
  assert.equal(orderMatchesStage(order("accepted"), "before"), true);
  assert.equal(orderMatchesStage(order("cooking"), "before"), false);
  assert.equal(orderMatchesStage(order("cooking"), "cooking"), true);
  assert.equal(orderMatchesStage(order("ready"), "ready"), true);
  assert.equal(orderMatchesStage(order("served"), "unpaid"), true);
  assert.equal(orderMatchesStage(order("served", "paid"), "unpaid"), false);
  assert.equal(orderMatchesStage(order("cancelled"), "unpaid"), false);
  assert.equal(orderMatchesStage(order("served", "paid"), "all"), true);
});

test("단계 버튼은 보기만 바꾸고 배치도 칸은 흐리게만 한다", () => {
  const source = readFileSync("app/mypage/menus/[menuId]/orders/OrderTableWorkspace.tsx", "utf8");
  assert.match(source, /<AmOpsStageFilter label="주문 단계로 보기"/);
  assert.match(source, /data-order-dim=\{dim \|\| undefined\}/);
  assert.match(source, /const listOrders = stage === "all" \? roomOrders : roomOrders\.filter/);
});
