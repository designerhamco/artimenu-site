import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MarketingCopyReveal, { MARKETING_REVEAL_LINE } from "../components/marketing/MarketingCopyReveal";

test("home sections appear once, once they rise past 60% of the screen, and are never hidden before scripts run", () => {
  const markup = renderToStaticMarkup(createElement(MarketingCopyReveal, { group: true, delay: 150 } as ComponentProps<typeof MarketingCopyReveal>, createElement("article", null, "카드")));
  // The server render is visible: only a script that finds the block below the line hides it.
  assert.doesNotMatch(markup, /data-reveal/);
  assert.match(markup, /--reveal-delay:150ms/);
  assert.equal(MARKETING_REVEAL_LINE, .6);
  const source = readFileSync(new URL("../components/marketing/MarketingCopyReveal.tsx", import.meta.url), "utf8");
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(source, /useScroll|addEventListener\("scroll"/);
  const css = readFileSync(new URL("../components/marketing/MarketingCopyReveal.module.css", import.meta.url), "utf8");
  assert.match(css, /translateY\(72px\)/);
  assert.match(css, /opacity 1s/);
  // The device mockup follows its heading a little later; cards follow one another.
  assert.match(readFileSync(new URL("../components/marketing/DevicePlatformStory.tsx", import.meta.url), "utf8"), /styles\.visual\}`\} delay=\{250\}/);
  const home = readFileSync(new URL("../components/marketing/MarketingPages.tsx", import.meta.url), "utf8");
  for (const grid of ["bentoGrid", "capabilityGrid", "priceGrid"]) assert.match(home, new RegExp(`<MarketingCopyReveal group className=\\{styles\\.${grid}\\}>`));
});

test("on phones the AI help launcher steps aside while the home hero is on screen, also for keyboards and screen readers", () => {
  const launcher = readFileSync(new URL("../app/support/chat/AiSupportChatLauncher.tsx", import.meta.url), "utf8");
  assert.match(launcher, /useOverHomeHero\(usePathname\(\) === "\/"\)/);
  assert.match(launcher, /"\(max-width: 767px\)"/);
  assert.match(launcher, /ratio >= \.5/);
  assert.match(launcher, /data-over-hero=\{hiddenOverHero\} inert=\{hiddenOverHero\} aria-hidden=\{hiddenOverHero \|\| undefined\}/);
  assert.doesNotMatch(launcher, /addEventListener\("scroll"/);
  const css = readFileSync(new URL("../styles/site-design.css", import.meta.url), "utf8");
  assert.match(css, /\.site-support-launcher\[data-over-hero="true"\] \{ opacity: 0;[^}]*visibility: hidden; pointer-events: none;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.site-support-launcher \{ transition: none; \} \}/);
});
