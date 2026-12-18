import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MarketingCopyReveal, { MARKETING_REVEAL_LINE } from "../components/marketing/MarketingCopyReveal";

test("home sections appear once, about a fifth into the screen, and are never hidden before scripts run", () => {
  const markup = renderToStaticMarkup(createElement(MarketingCopyReveal, { group: true, delay: 150 }, createElement("article", null, "카드")));
  // The server render is visible: only a script that finds the block below the line hides it.
  assert.doesNotMatch(markup, /data-reveal/);
  assert.match(markup, /--reveal-delay:150ms/);
  assert.equal(MARKETING_REVEAL_LINE, .78);
  const source = readFileSync(new URL("../components/marketing/MarketingCopyReveal.tsx", import.meta.url), "utf8");
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(source, /useScroll|addEventListener\("scroll"/);
  const css = readFileSync(new URL("../components/marketing/MarketingCopyReveal.module.css", import.meta.url), "utf8");
  assert.match(css, /translateY\(20px\)/);
  assert.match(css, /\.7s/);
  // The device mockup follows its heading a little later; cards follow one another.
  assert.match(readFileSync(new URL("../components/marketing/DevicePlatformStory.tsx", import.meta.url), "utf8"), /styles\.visual\}`\} delay=\{150\}/);
  const home = readFileSync(new URL("../components/marketing/MarketingPages.tsx", import.meta.url), "utf8");
  for (const grid of ["bentoGrid", "capabilityGrid", "priceGrid"]) assert.match(home, new RegExp(`<MarketingCopyReveal group className=\\{styles\\.${grid}\\}>`));
});
