import assert from "node:assert/strict";
import test from "node:test";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CafeACoverHero, CafeATimeSaleClock } from "../components/menu-templates/CafeDesignA";
import { getTemplateCapabilities } from "./template-capabilities";
import { buildStarterPreviewData } from "./template-starter-preview";
import type { TemplateKey } from "./templates";

type HeroData = ComponentProps<typeof CafeACoverHero>["data"];
const start = Date.UTC(2027, 0, 1, 0, 0, 0);
const end = start + 60 * 60 * 1000;

/** Representative picture linked to a sale product, seen at one moment. */
function priceText(key: TemplateKey, name: string, nowMs: number, change: Record<string, unknown> = {}) {
  const source = buildStarterPreviewData(key);
  const item = { ...source.items.find(entry => entry.name === name)!, ...change };
  const sale = source.timeSales.find(entry => entry.items.some(target => target.menuItemId === item.id))!;
  const data = {
    ...source,
    locale: "ko",
    items: source.items.map(entry => entry.id === item.id ? item : entry),
    timeSales: [{ ...sale, scheduleType: "once", startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), dailyStartTime: null, dailyEndTime: null }],
  } as unknown as HeroData;
  const hero = createElement(CafeACoverHero, {
    data, featuredSlides: [{ id: "slide", imageUrl: "/cover.webp", item }], capabilities: getTemplateCapabilities(key),
    density: "default", customBadgeStyles: null, priceDisplayMode: "compact_decimal",
  });
  // eslint-disable-next-line react/no-children-prop -- The provider's props are typed with required children.
  const html = renderToStaticMarkup(createElement(CafeATimeSaleClock, { value: nowMs, children: hero }));
  const price = html.match(/data-cafe-a-featured-price="">([\s\S]*?)<\/p>/)?.[1] ?? "";
  return { text: price.replace(/<[^>]+>/g, "|").split("|").filter(part => part.trim()).join(" ").replace(/\s+/g, " ").trim(), crossed: price.includes("line-through") };
}

test("a representative product shows its sale price only while the sale runs", () => {
  assert.deepEqual(priceText("restaurant_toriclub_a", "츠쿠네", start + 1000), { text: "4.5 3.5", crossed: true });
  assert.deepEqual(priceText("restaurant_toriclub_a", "츠쿠네", start - 1000), { text: "4.5", crossed: false });
  assert.deepEqual(priceText("restaurant_toriclub_a", "츠쿠네", end + 1000), { text: "4.5", crossed: false });
});

test("a representative product with price columns shows every column's sale price in order", () => {
  const running = priceText("cafe_sunday_line_a", "아메리카노", start + 1000);
  assert.equal(running.text, "4.5 / 5.0 3.5 / 4.0");
  assert.equal(running.crossed, true);
});

test("a sold-out or hidden-price representative product never shows a sale price", () => {
  assert.equal(priceText("restaurant_toriclub_a", "츠쿠네", start + 1000, { is_sold_out: true }).crossed, false);
  assert.equal(priceText("restaurant_toriclub_a", "츠쿠네", start + 1000, { price_visible: false }).text, "");
});
