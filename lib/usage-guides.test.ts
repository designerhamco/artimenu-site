import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  GUIDE_DEVICES,
  GUIDE_PLANS,
  GUIDE_TRACKS,
  findGuide,
  getGuide,
  getGuideGroups,
  getGuideCard,
  getGuideDevice,
  getGuidePoster,
  getGuideBrowsers,
  getGuideBrowser,
  getGuideSections,
  normalizeGuidePlan,
} from "./usage-guides";

test("가이드의 모든 플랜·기기·브라우저 조합에 유효한 설명과 고유 목차가 있다", () => {
  for (const plan of GUIDE_PLANS)
    for (const device of GUIDE_DEVICES)
      for (const browser of device.browsers) {
        const actualDevice = getGuideDevice(plan.id, device.id);
        const actualBrowser = getGuideBrowser(actualDevice, browser);
        assert.ok(getGuideBrowsers(actualDevice).includes(actualBrowser));
        const sections = getGuideSections(plan.id, device.id, browser);
        assert.equal(
          new Set(sections.map((section) => section.id)).size,
          sections.length,
        );
        assert.ok(
          sections.every(
            (section) =>
              section.title && section.body && section.steps.length >= 3,
          ),
        );
        assert.ok(sections.some((section) => section.id === "fullscreen"));
        // Display fits the screen itself, so it has no 크기 조정 guide.
        assert.equal(sections.some((section) => section.id === "zoom"), plan.id !== "display");
        for (const section of sections)
          for (const source of section.sources ?? [])
            assert.equal(new URL(source.href).protocol, "https:");
      }
});
test("지원하지 않는 기기·브라우저 조합을 안내하지 않는다", () => {
  assert.equal(getGuideBrowser("windows", "safari"), "chrome");
  assert.equal(getGuideBrowser("ipad", "edge"), "safari");
  assert.equal(getGuideDevice("display", "android"), "windows");
  assert.equal(getGuideDevice("display", "ipad"), "windows");
  assert.equal(normalizeGuidePlan("unknown"), "basic");
  assert.equal(normalizeGuidePlan("dining"), "dining");
  assert.equal(normalizeGuidePlan("basic"), "basic");
  assert.equal(normalizeGuidePlan("display"), "display");
});
test("터치 기기에 PC F11이나 완전한 전체 화면을 약속하지 않는다", () => {
  for (const device of ["ipad", "android"] as const)
    for (const browser of getGuideBrowsers(device)) {
      const sections = getGuideSections("basic", device, browser);
      assert.ok(sections.find((section) => section.id === "fullscreen")?.note?.includes("QR"));
      assert.ok(
        !sections
          .flatMap((section) => section.steps)
          .some((step) => JSON.stringify(step).includes("F11")),
      );
    }
});

test("display connection guide splits smart TV and 일반 모니터 steps", () => {
  const connection = getGuideSections("display", "windows", "chrome").find(section => section.id === "connection")!;
  assert.equal(connection.id, "connection");
  assert.deepEqual(connection.screens?.map(screen => [screen.id, screen.label]), [["tv", "스마트 TV"], ["monitor", "일반 모니터"]]);
  assert.deepEqual(connection.steps, connection.screens?.[0].steps);
  assert.match(String(connection.screens?.[1].steps[0]), /HDMI 단자에 TV 스틱/);
  assert.doesNotMatch(connection.note ?? "", /준비 중/);
  // TV 여러 대: one device per TV, each TV on its own page (?page=n) — on both screen types.
  assert.match(connection.body, /TV 한 대마다 인터넷 앱이나 TV 스틱이 하나씩/);
  for (const screen of connection.screens ?? []) assert.match(String(screen.steps.at(-1)), /\?page=2/);
  assert.match(connection.note ?? "", /HDMI 분배기/);
});

test("fullscreen guides start with the menu's own button, the browser menu is the fallback", () => {
  for (const plan of ["basic", "display"] as const) {
    const fullscreen = getGuideSections(plan, "windows", "chrome").find(section => section.id === "fullscreen");
    assert.ok(fullscreen?.button?.some(step => /menu-fullscreen/.test(JSON.stringify(step))));
    assert.ok(fullscreen?.steps.some(step => JSON.stringify(step).includes('"fullscreen"')));
    assert.match(fullscreen?.note ?? "", /버튼이 보이지 않거나 눌러도 화면이 바뀌지 않으면/);
  }
});

test("display fullscreen button steps add the page buttons, the fallback stays the browser menu", () => {
  const display = getGuideSections("display", "windows", "chrome").find(section => section.id === "fullscreen");
  const basic = getGuideSections("basic", "windows", "chrome").find(section => section.id === "fullscreen");
  assert.deepEqual(display?.steps, basic?.steps);
  assert.match(JSON.stringify(display?.button), /이전 · 1 \/ 4 · 다음/);
  assert.doesNotMatch(JSON.stringify(basic?.button), /다음을 눌러/);
});

test("display tab has no 크기 조정 guide because the menu fits the screen itself", () => {
  const display = getGuideSections("display", "windows", "chrome");
  assert.deepEqual(display.map(section => section.id), ["publish", "page", "design", "language", "connection", "fullscreen"]);
  assert.match(display[5].note ?? "", /자동으로 맞춰지므로 브라우저 배율을 바꿀 필요가 없어요/);
  assert.ok(getGuideSections("basic", "windows", "chrome").some(section => section.id === "zoom"));
});

test("fullscreen guides say other browsers work too", () => {
  for (const plan of ["basic", "display"] as const) {
    const fullscreen = getGuideSections(plan, "windows", "chrome").find(section => section.id === "fullscreen");
    assert.match(fullscreen?.note ?? "", /웨일·엣지·사파리 같은 다른 브라우저에서도 메뉴판은 똑같이 보이며/);
  }
});

test("card terminal guide: Basic · Dining only, the way that needs no connection", () => {
  const basic = getGuideSections("basic", "windows", "chrome");
  const card = basic.find(section => section.id === "card");
  assert.equal(card?.id, "card");
  assert.equal(card?.screens, undefined);
  assert.match(JSON.stringify(card?.steps), /결제하기.*금액을 입력.*결제했어요/);
  assert.ok(getGuideSections("dining", "windows", "chrome").some(section => section.id === "card"));
  assert.equal(getGuideSections("display", "windows", "chrome").some(section => section.id === "card"), false);
});

test("베이직과 다이닝은 탭이 따로이고, 커버 · 페이지 · 코스는 다이닝에만 있다", () => {
  const ids = (plan: "basic" | "dining" | "display") => getGuideSections(plan, "windows", "chrome").map(section => section.id);
  const menu = ["order-option", "time-sale", "price-column"], rest = ["fullscreen", "zoom", "table", "order-on", "counter", "kitchen", "calls", "pickup", "card", "print", "staff", "staff-permission", "billing", "subscription-cancel", "ai-credit", "password", "two-factor"];
  assert.deepEqual(GUIDE_PLANS.map(plan => plan.label), ["베이직", "다이닝", "디스플레이"]);
  assert.deepEqual(ids("basic"), ["publish", ...menu, "design", "featured", "widget", "ad", "language", ...rest]);
  assert.deepEqual(ids("dining"), ["publish", "cover", "page", "course", ...menu, "design", "widget", "ad", "language", ...rest]);
});

const listed = () => GUIDE_TRACKS.flatMap(track => GUIDE_PLANS.flatMap(plan => getGuideGroups(track.id, plan.id).flatMap(group => group.guides)));

test("갈래로 나누고, 베이직 · 다이닝 · 디스플레이는 메뉴판 편집에서만 다르다", () => {
  assert.deepEqual(GUIDE_TRACKS.map(track => track.label), ["메뉴판 편집", "화면에 띄우기", "매장 운영", "마이페이지"]);
  for (const track of ["screen", "shop", "account"] as const)
    assert.deepEqual(getGuideGroups(track, "basic"), getGuideGroups(track, "display"));
  // 메뉴판 종류를 고르지 않는 화면에 띄우기는 묶음마다 어느 메뉴판용인지 텍스트칩으로 알린다.
  assert.deepEqual(getGuideGroups("screen", "basic").map(group => group.plans), [["basic", "dining"], ["display"]]);
  assert.deepEqual(getGuideGroups("edit", "display").flatMap(group => group.guides), ["display-publish", "display-page", "display-design", "display-language"]);
  for (const track of GUIDE_TRACKS)
    for (const plan of GUIDE_PLANS) assert.ok(getGuideGroups(track.id, plan.id).every(group => group.guides.length > 0));
});

test("모든 가이드에 한 줄 소개 · 영상 길이 · 대표 그림이 있고, 안내의 링크가 실제 가이드로 간다", () => {
  for (const id of new Set(listed())) {
    const { plan, section } = getGuide(id), card = getGuideCard(plan, section.id);
    assert.ok(card.line.length <= 26, `${id} line`);
    assert.ok(section.title.length <= 14, `${id}: 왼쪽 메뉴에서 한 줄에 들어가야 한다`);
    assert.match(card.time, /^0:[0-3]\d$/, id);
    assert.ok(existsSync(`public${getGuidePoster(plan, section.id)}`), id);
    if (card.link) assert.equal(findGuide(`#${card.link.guide}`)?.id, card.link.guide, id);
  }
  assert.equal(getGuideCard("dining", "order-option").link?.guide, "basic-order-on");
});

test("만든 가이드는 빠짐없이 목록에 있고, 예전 주소도 같은 가이드로 연다", () => {
  for (const plan of GUIDE_PLANS)
    for (const { id } of getGuideSections(plan.id, "windows", "chrome")) assert.ok(findGuide(`#${plan.id}-${id}`), `${plan.id}-${id}`);
  for (const [old, now, track] of [["basic-cover", "dining-cover", "edit"], ["dining-fullscreen", "basic-fullscreen", "screen"], ["dining-card", "basic-card", "shop"], ["display-connection", "display-connection", "screen"]])
    assert.deepEqual([findGuide(`#${old}`)?.id, findGuide(`#${old}`)?.track], [now, track]);
  assert.equal(findGuide("#guide-list"), null);
});
