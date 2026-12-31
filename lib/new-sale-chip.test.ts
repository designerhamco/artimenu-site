import assert from "node:assert/strict";
import test from "node:test";
import { pickNewSaleChip } from "./menu-chip-colors";

const sale = (badgeBackgroundColor: string, enabled = true, badgeTextColor?: string) => ({ enabled, badgeBackgroundColor, badgeTextColor });

test("새 타임세일은 메뉴판에 이미 있는 할인 칩과 같은 색으로 시작해요", () => {
  assert.deepEqual(pickNewSaleChip({ shared: {}, sales: [sale("#ECEAB7"), sale("#ECEAB7"), sale("#8A5A2B", false)] }), { background: "#ECEAB7" });
  assert.deepEqual(pickNewSaleChip({ shared: {}, sales: [sale("#111111"), sale("#ECEAB7", true, "#792839"), sale("#eceab7", true, "#792839")] }), { background: "#eceab7", text: "#792839" });
  assert.deepEqual(pickNewSaleChip({ shared: {}, sales: [sale("#ECEAB7", false)], sampleBackground: "#111111" }), { background: "#ECEAB7" });
});

test("할인이 없으면 템플릿 샘플 할인 색, 그것도 없으면 기본색으로 둬요", () => {
  assert.deepEqual(pickNewSaleChip({ shared: {}, sales: [], sampleBackground: "#ECEAB7" }), { background: "#ECEAB7" });
  assert.deepEqual(pickNewSaleChip({ shared: {}, sales: [] }), {});
});

test("모든 할인에 쓰는 공통 색이 있으면 그 색이 먼저예요", () => {
  assert.deepEqual(pickNewSaleChip({ shared: { background: "#126CA8", text: "#FFFFFF" }, sales: [sale("#ECEAB7")] }), { background: "#126CA8", text: "#FFFFFF" });
});
