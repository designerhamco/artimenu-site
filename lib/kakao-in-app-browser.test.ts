import assert from "node:assert/strict";
import { test } from "node:test";

import { getKakaoExternalBrowserUrl, isKakaoTalkBrowser } from "./kakao-in-app-browser";

test("only a page opened inside KakaoTalk is sent to the phone's own browser", () => {
  assert.equal(isKakaoTalkBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 11.0.0"), true);
  assert.equal(isKakaoTalkBrowser("Mozilla/5.0 (Linux; Android 15; wv) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36;KAKAOTALK 2511000"), true);
  assert.equal(isKakaoTalkBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"), false);
  assert.equal(isKakaoTalkBrowser("facebookexternalhit/1.1; kakaotalk-scrap/1.0; +https://devtalk.kakao.com/"), false);
  assert.equal(isKakaoTalkBrowser(null), false);
});

test("the chosen template survives the move", () => {
  const url = getKakaoExternalBrowserUrl("https://example.test/apply/basic?template=x&design=y");
  assert.equal(new URL(url).searchParams.get("url"), "https://example.test/apply/basic?template=x&design=y");
});
