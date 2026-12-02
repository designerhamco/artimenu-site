import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const mypageSource = readFileSync(new URL("../app/mypage/page.tsx", import.meta.url), "utf8");
const accessServiceSource = readFileSync(new URL("./server/menu-site-access-service.ts", import.meta.url), "utf8");

test("복구 기간이 끝난 메뉴판은 직접 접근 화면에서 종료됨으로 안내한다", () => {
  assert.match(accessServiceSource, /statusLabel: "종료됨"/);
});

test("내 메뉴판에는 이용 중과 복구 가능 상태만 노출한다", () => {
  assert.match(mypageSource, /type MenuTab = "active" \| "holding"/);
  assert.match(mypageSource, /label: "복구 가능"/);
  assert.doesNotMatch(mypageSource, /label: "종료됨", href: "\/mypage\?tab=menus&menuTab=deleted"/);
});

test("메뉴판 상태 탭에는 과격한 삭제됨 명칭을 노출하지 않는다", () => {
  assert.doesNotMatch(mypageSource, /pending_delete: "삭제됨"/);
  assert.doesNotMatch(mypageSource, />\s*삭제됨\s*</);
  assert.doesNotMatch(accessServiceSource, /statusLabel: "삭제됨"/);
});

test("자동 갱신 대기와 지연을 종료 상태와 구분한다", () => {
  assert.match(mypageSource, /accessLabel = "갱신 처리 중"/);
  assert.match(mypageSource, /accessLabel = "갱신 확인 필요"/);
  assert.match(accessServiceSource, /resolveServiceLifecycle/);
  assert.match(accessServiceSource, /statusLabel: lifecycle\.isPaymentGraceActive/);
  assert.match(accessServiceSource, /lifecycle\.isRenewalProcessing[\s\S]*"갱신 처리 중"/);
  assert.match(accessServiceSource, /"갱신 확인 필요" : "결제 확인 필요"/);
  assert.match(accessServiceSource, /canOwnerPreview: true/);
});
