import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import OperationFeatureNavigation from "../components/mypage/OperationFeatureNavigation";

function readSource(relativePath: string) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("호출 운영 화면은 설정과 내역을 분리하고 실무 필터를 제공한다", () => {
  const source = readSource("app/mypage/menus/[menuId]/calls/CallDashboard.tsx");

  assert.match(source, /호출 내역/);
  const navigation = renderToStaticMarkup(createElement(OperationFeatureNavigation, { menuId: "menu-1", feature: "calls", settings: false, historyAvailable: true, canConfigure: true }));
  const settings = readSource("app/mypage/menus/[menuId]/calls/settings/page.tsx");
  assert.match(navigation, /호출 설정/);
  assert.match(settings, /<CallItemManager/);
  // 알림 · 소리 lives in one place; 호출 설정 links to it unless the person cannot open order settings.
  // 2026-12-14: no 알림 · 소리 link card; only people without order settings get the sound panel here.
  assert.match(settings, /orderSettingsLinks\(site\)\.length \? null[\s\S]*<OperationalSoundSettings/);
  assert.doesNotMatch(settings, /<AmOpsCard title="알림 · 소리">/);
  assert.doesNotMatch(source, /<CallItemManager/);
  assert.match(source, /테이블·요청·처리자 검색/);
  assert.match(source, /미처리만/);
  assert.match(source, /모든 처리자/);
  assert.match(source, /type=\{dateFilter \? "date" : "text"\}/);
});

test("호출 이력은 접수·확인·완료 시각과 담당자를 함께 표시한다", () => {
  const dashboard = readSource("app/mypage/menus/[menuId]/calls/CallDashboard.tsx");
  const service = readSource("lib/server/call-management-service.ts");

  assert.match(dashboard, /acknowledgedByLabel/);
  assert.match(dashboard, /completedByLabel/);
  assert.match(dashboard, /formatKoreanDateTime\(call\.acknowledgedAt\)/);
  assert.match(dashboard, /formatKoreanDateTime\(call\.completedAt\)/);
  assert.match(service, /menu_site_invitations/);
  assert.match(service, /invitation\.email_normalized/);
});

test("운영 미연결 사장은 설정을 준비하고 주문 직원도 자신의 알림 설정에 접근한다", () => {
  const offline = renderToStaticMarkup(createElement(OperationFeatureNavigation, { menuId: "menu-1", feature: "orders", settings: true, historyAvailable: false, canConfigure: true }));
  assert.match(offline, /연결 전/);
  assert.doesNotMatch(offline, /href="\/mypage\/menus\/menu-1\/orders"/);
  assert.match(offline, /href="\/mypage\/menus\/menu-1\/orders\/settings"/);
  const staff = renderToStaticMarkup(createElement(OperationFeatureNavigation, { menuId: "menu-1", feature: "orders", historyAvailable: true, canConfigure: false }));
  assert.match(staff, /href="\/mypage\/menus\/menu-1\/orders\/settings"/);
});

test("새 호출은 화면에 항상 알리고 선택 시 브라우저 알림과 소리를 함께 사용한다", () => {
  const component = readSource("components/mypage/OperationalArrivalAlert.tsx");
  const policy = readSource("lib/dashboard-arrival-alerts.ts");

  assert.match(component, /playOperationalSound\(readOperationalSound\(soundSiteId, kind\)\)/);
  assert.match(component, /enabledSiteIds\.includes\(group\.menuSiteId\)/);
  assert.match(component, /menulink:dashboard-arrivals:\$\{kind\}:\$\{group\.menuSiteId\}/);
  assert.match(readSource("lib/operational-sound.ts"), /AudioContext/);
  assert.doesNotMatch(component, /알림·소리 켜기|toggleBrowserNotifications|requestPermission/);
  const settings = readSource("components/mypage/OperationalSoundSettings.tsx");
  assert.match(settings, /title="받을 알림"/);
  assert.match(settings, /알림과 소리는 지금 쓰는 태블릿·컴퓨터에만 적용돼요/);
  assert.doesNotMatch(settings, /이 기기에서 받을 것|지금 이 기기/);
  assert.match(settings, /화면에 항상 표시해요/);
  assert.doesNotMatch(policy, /!pageHasAttention/);
});


test("주문관리는 현재 주문·주문 이력·설정으로 나누고 호출 항목은 호출 설정 안에 있다", () => {
  for (const settings of [false, true]) {
    for (const canConfigure of [false, true]) {
      const html = renderToStaticMarkup(createElement(OperationFeatureNavigation, {
        menuId: "menu-1", feature: "orders", settings, historyAvailable: true,
        canConfigure, canManageDevices: true,
      }));
      assert.match(html, /처리할 주문/);
      assert.match(html, /주문 이력/);
      assert.match(html, /주문 설정/);
      assert.doesNotMatch(html, /기기별 설정|tab=devices/);
      assert.equal((html.match(/href="\/mypage\/menus\/menu-1\/orders(?:\/settings|\?tab=history)?"/g) ?? []).length, 3);
    }
  }
  const calls = renderToStaticMarkup(createElement(OperationFeatureNavigation, {
    menuId: "menu-1", feature: "calls", settings: true,
    historyAvailable: true, canConfigure: true,
  }));
  assert.doesNotMatch(calls, /호출 항목/);
  assert.match(calls, /aria-current="page" href="\/mypage\/menus\/menu-1\/calls\/settings">호출 설정/);
  assert.match(calls, /지금 호출/);
  assert.match(calls, /calls\?tab=history/);
});
