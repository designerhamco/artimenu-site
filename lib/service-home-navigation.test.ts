import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { activeHomeService, HOME_OPERATIONS_HREF, HOME_OPERATIONS_ID, isServiceHomeHref, SERVICE_HOME_HREFS } from "./service-home-navigation";
import { SITE_NAV_ITEMS, isSiteNavItemActive } from "./site-navigation";

test("서비스 lists the three service pages, and 주문·주방 관리 opens its own home section", () => {
  assert.deepEqual(SITE_NAV_ITEMS.map(item => item.label), ["서비스", "주문·주방 관리", "디자인 템플릿", "요금", "고객센터"]);
  const [services, operations, templates, pricing, support] = SITE_NAV_ITEMS;
  assert.deepEqual(services.links?.map(link => link.href), Object.values(SERVICE_HOME_HREFS));
  assert.deepEqual(services.links!.map(link => isServiceHomeHref(link.href)), [false, false, false]);
  assert.deepEqual(services.links!.map(link => link.href), ["/basic", "/dining", "/display"]);
  for (const page of ["/basic", "/dining", "/display"]) assert.ok(isSiteNavItemActive(services, page));
  assert.equal(operations.path, HOME_OPERATIONS_HREF);
  assert.ok(isServiceHomeHref(operations.path));
  assert.ok(isSiteNavItemActive(operations, "/", HOME_OPERATIONS_ID));
  assert.equal(isSiteNavItemActive(operations, "/templates", HOME_OPERATIONS_ID), false);
  assert.equal(isSiteNavItemActive(services, "/", null), false);
  assert.ok(isSiteNavItemActive(templates, "/templates/example"));
  assert.ok(isSiteNavItemActive(pricing, "/pricing"));
  assert.ok(isSiteNavItemActive(support, "/guides/example"));
  for (const href of ["/", "/basic", "/dining", "/display", "/templates", "/#unknown", { pathname: "/" }, null]) assert.equal(isServiceHomeHref(href), false);
  const story = readFileSync(new URL("../components/renewal/home/HomeStory.tsx", import.meta.url), "utf8");
  const flow = readFileSync(new URL("../components/renewal/home/HomeOpsFlow.tsx", import.meta.url), "utf8");
  assert.match(story, /id=\{SERVICE_HOME_SECTIONS\[id\]\}/);
  assert.match(flow, /id=\{HOME_OPERATIONS_ID\}[^>]*data-service-stack data-service-anchor/);
});

test("flow anchors select the current service when scrolling in either direction and clear outside the stack", () => {
  const at = (scroll: number) => activeHomeService([
    { id: "service-basic", top: 1000 - scroll },
    { id: "service-dining", top: 3000 - scroll },
    { id: "service-display", top: 5000 - scroll },
  ], 7000 - scroll, 72);
  assert.deepEqual([0, 1000, 3000, 5000, 7000, 5000, 3000, 1000, 0].map(at), [null, "service-basic", "service-dining", "service-display", null, "service-display", "service-dining", "service-basic", null]);
  assert.equal(activeHomeService([], NaN, 72), null);
});

test("all existing service introduction URLs permanently redirect to where the service is introduced in one hop", async () => {
  const routes = [
    ["services/basic", "basic"], ["services/dining", "dining"], ["services/display", "display"],
    ["services/menu", "basic"], ["services/signature", "basic"],
    ["services/screen", "display"], ["services/full-option", "display"],
    ["artimenu-pro", "display"], ["tablescene-pro", "display"],
  ] as const;
  for (const [path, service] of routes) {
    const route = await import(`../app/${path}/page.tsx`);
    assert.throws(() => route.default(), (error: unknown) => Boolean(error && typeof error === "object" && "digest" in error && error.digest === `NEXT_REDIRECT;replace;${SERVICE_HOME_HREFS[service]};308;`), path);
  }
});
