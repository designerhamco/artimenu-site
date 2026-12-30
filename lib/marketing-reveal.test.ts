import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("on phones the AI help launcher steps aside while the home hero is on screen, also for keyboards and screen readers", () => {
  const launcher = readFileSync(new URL("../app/support/chat/AiSupportChatLauncher.tsx", import.meta.url), "utf8");
  assert.match(launcher, /useOverHomeHero\(usePathname\(\) === "\/"\)/);
  assert.match(launcher, /"\(max-width: 767px\)"/);
  assert.match(launcher, /ratio >= \.5/);
  // The hero is taller than the screen, so its pinned stage is what the launcher watches.
  assert.match(launcher, /\[data-hero-motion\] > :first-child/);
  assert.match(launcher, /data-over-hero=\{hiddenOverHero\} inert=\{hiddenOverHero\} aria-hidden=\{hiddenOverHero \|\| undefined\}/);
  assert.doesNotMatch(launcher, /addEventListener\("scroll"/);
  const css = readFileSync(new URL("../styles/site-design.css", import.meta.url), "utf8");
  assert.match(css, /\.site-support-launcher\[data-over-hero="true"\] \{ opacity: 0;[^}]*visibility: hidden; pointer-events: none;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.site-support-launcher \{ transition: none; \} \}/);
});
