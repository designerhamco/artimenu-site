import assert from "node:assert/strict";
import test from "node:test";
import { buildCounterShortcutScript, buildKitchenShortcutScript, kitchenShortcutUrl, readKitchenShortcutParams } from "./kitchen-shortcut";

test("주방 바로가기는 따로 쓰는 브라우저 창을 인쇄 창 없이 연다", () => {
  const url = kitchenShortcutUrl("https://artimenu-site.vercel.app", "/mypage/menus/b96cdace-3f7e-4f1d-bce0-94497ddb9303/kitchen", "58");
  assert.equal(url, "https://artimenu-site.vercel.app/mypage/menus/b96cdace-3f7e-4f1d-bce0-94497ddb9303/kitchen?print=auto&paper=58");
  const script = buildKitchenShortcutScript(url);
  assert.match(script, /^@echo off\r\n/);
  assert.match(script, /--kiosk-printing/);
  assert.match(script, /--disable-backgrounding-occluded-windows/);
  assert.match(script, /--disable-background-timer-throttling/);
  assert.match(script, /--user-data-dir="%PROFILE%"/);
  assert.match(script, /set "BROWSER=chrome"/);
  assert.ok(script.includes(`"${url}"`));
  assert.ok(!/[^\x00-\x7f]/.test(script), "ASCII only");
  assert.ok(!script.replace(/\r\n/g, "").includes("\n"), "CRLF only");
});

test("주방 바로가기 주소에는 명령으로 읽힐 글자가 들어갈 수 없다", () => {
  for (const bad of ['https://a.test/x" & del *', "https://a.test/x|y", "javascript:alert(1)", "https://a.test/^x"]) {
    assert.throws(() => buildKitchenShortcutScript(bad));
  }
});

test("바로가기로 연 주방 주소에서 자동 인쇄와 용지 폭을 읽는다", () => {
  assert.deepEqual(readKitchenShortcutParams("?print=auto&paper=58"), { autoPrint: true, paper: "58" });
  assert.deepEqual(readKitchenShortcutParams("?paper=99"), { autoPrint: false, paper: "80" });
  assert.deepEqual(readKitchenShortcutParams(""), { autoPrint: false, paper: null });
});

test("카운터 바로가기는 누르지 않아도 소리가 나는 따로 쓰는 창을 연다 (인쇄 창은 그대로)", () => {
  const url = "https://artimenu-site.vercel.app/mypage/menus/b96cdace-3f7e-4f1d-bce0-94497ddb9303/orders";
  const script = buildCounterShortcutScript(url);
  assert.match(script, /--autoplay-policy=no-user-gesture-required/);
  assert.match(script, /ArtiMenu\\CounterBrowser/);
  assert.doesNotMatch(script, /--kiosk-printing/);
  assert.ok(script.includes(`"${url}"`));
  assert.ok(!/[^\x00-\x7f]/.test(script), "ASCII only");
  assert.throws(() => buildCounterShortcutScript('https://a.test/x" & del *'));
});
