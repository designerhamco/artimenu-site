import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { HOME_OPERATIONS_HREF, isServiceHomeHref, OPERATIONS_HREF, SERVICE_HOME_HREFS } from "./service-home-navigation";
import { SITE_NAV_ITEMS, isSiteNavItemActive } from "./site-navigation";

test("서비스 lists the three service pages and 요금, and 주문·주방 관리 opens its own page", () => {
  assert.deepEqual(SITE_NAV_ITEMS.map(item => item.label), ["서비스", "주문·주방 관리", "디자인 템플릿", "고객센터"]);
  const [services, operations, templates, support] = SITE_NAV_ITEMS;
  assert.deepEqual(services.links?.map(link => link.href), [...Object.values(SERVICE_HOME_HREFS), "/pricing"]);
  assert.deepEqual(services.links!.map(link => isServiceHomeHref(link.href)), [false, false, false, false]);
  assert.deepEqual(services.links!.map(link => link.href), ["/basic", "/dining", "/display", "/pricing"]);
  for (const page of ["/basic", "/dining", "/display"]) assert.ok(isSiteNavItemActive(services, page));
  assert.equal(operations.path, OPERATIONS_HREF);
  assert.ok(isServiceHomeHref(HOME_OPERATIONS_HREF));
  assert.ok(isSiteNavItemActive(operations, "/operations"));
  for (const page of ["/", "/templates"]) assert.equal(isSiteNavItemActive(operations, page), false);
  assert.equal(isSiteNavItemActive(services, "/"), false);
  assert.ok(isSiteNavItemActive(templates, "/templates/example"));
  assert.ok(isSiteNavItemActive(services, "/pricing"));
  assert.deepEqual(services.links?.at(-1), { label: "요금", href: "/pricing" });
  assert.ok(isSiteNavItemActive(support, "/guides/example"));
  for (const href of ["/", "/operations", "/basic", "/dining", "/display", "/templates", "/#unknown", { pathname: "/" }, null]) assert.equal(isServiceHomeHref(href), false);
  const story = readFileSync(new URL("../components/renewal/home/HomeStory.tsx", import.meta.url), "utf8");
  const flow = readFileSync(new URL("../components/renewal/home/HomeOpsFlow.tsx", import.meta.url), "utf8");
  assert.match(story, /id=\{SERVICE_HOME_SECTIONS\[id\]\}/);
  assert.match(flow, /id=\{HOME_OPERATIONS_ID\}[^>]*data-service-stack data-service-anchor/);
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
