import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { afterEach } from "node:test";

import { menuReadFetch, readMenu } from "./server/menu-read-retry";

const originalFetch = globalThis.fetch;
const originalWarn = console.warn;
afterEach(() => { globalThis.fetch = originalFetch; console.warn = originalWarn; });

const url = (table: string) => `https://db.test/rest/v1/${table}?select=*`;
function respond(...statuses: (number | "offline")[]) {
  const calls: string[] = [];
  console.warn = () => {};
  globalThis.fetch = (async (input: string) => {
    const status = statuses[Math.min(calls.length, statuses.length - 1)];
    calls.push(input);
    if (status === "offline") throw new TypeError("fetch failed");
    return new Response("[]", { status });
  }) as typeof fetch;
  return calls;
}

test("a read that fails for a moment is tried again and the menu opens", async () => {
  const calls = respond(500, 200);
  const read = await readMenu(async () => (await menuReadFetch(url("menu_promotion_items"))).status);
  assert.deepEqual(read, { failed: false, value: 200 });
  assert.equal(calls.length, 2);
});

test("a retry carries its own signal, or React would hand back the remembered failure", async () => {
  const signals: boolean[] = [];
  globalThis.fetch = (async (_input: string, init?: RequestInit) => {
    signals.push(Boolean(init?.signal));
    return new Response("[]", { status: signals.length === 1 ? 500 : 200 });
  }) as typeof fetch;
  await readMenu(() => menuReadFetch(url("menu_sites")));
  assert.deepEqual(signals, [false, true]);
});

test("a read that keeps failing is reported, even when the loader turned it into 'no menu' or threw", async () => {
  for (const status of [500, "offline"] as const) {
    const calls = respond(status);
    assert.deepEqual(await readMenu(async () => { await menuReadFetch(url("menu_sites")).catch(() => null); return null; }), { failed: true });
    assert.equal(calls.length, 3);
  }
  respond(503);
  assert.deepEqual(await readMenu(async () => { await menuReadFetch(url("menu_items")); throw new Error("no rows"); }), { failed: true });
});

test("an inner read that failed is known to the outer one too", async () => {
  respond(500);
  assert.deepEqual(await readMenu(async () => { await readMenu(() => menuReadFetch(url("menu_items"))); return "menu"; }), { failed: true });
});

test("answers from the database are never retried: a missing menu stays missing, other errors stay errors", async () => {
  for (const status of [200, 401, 404, 406]) {
    const calls = respond(status);
    assert.equal((await readMenu(async () => (await menuReadFetch(url("menu_sites"))).status)).failed, false);
    assert.equal(calls.length, 1);
  }
  respond(200);
  await assert.rejects(readMenu(async () => { throw new Error("a bug"); }), /a bug/);
});

test("extras such as widgets and translations never take the whole menu down", async () => {
  respond(500);
  const failed = (table: string) => readMenu(() => menuReadFetch(url(table))).then((read) => read.failed);
  assert.deepEqual(await Promise.all(["menu_widgets", "menu_item_translations", "orders"].map(failed)), [false, false, false]);
  assert.deepEqual(await Promise.all(["menu_promotions", "menu_promotion_items", "menu_item_price_column_values", "service_entitlements"].map(failed)), [true, true, true, true]);
});

test("writes and everything outside a menu read go out exactly once", async () => {
  let calls = respond(500);
  await readMenu(() => menuReadFetch(url("menu_customer_orders"), { method: "POST" }));
  assert.equal(calls.length, 1);
  calls = respond(500);
  assert.equal((await menuReadFetch(url("menu_sites"))).status, 500);
  assert.equal(calls.length, 1);
});

test("the customer page shows the retry screen for a failed read and '찾을 수 없습니다' only for a real answer", () => {
  const page = readFileSync(new URL("../app/menu/[slug]/page.tsx", import.meta.url), "utf8");
  const reads = page.match(/await (?:readAccessState|readPublicMenu|readMenu)\(/g)?.length ?? 0;
  assert.equal(reads, 6);
  assert.equal((page.match(/\.failed\) return (?:<PublicMenuRetry \/>|UNREAD_METADATA);/g) ?? []).length, reads);
  for (const client of ["./supabase/admin.ts", "./supabase/public-read.ts"]) {
    assert.match(readFileSync(new URL(client, import.meta.url), "utf8"), /global: \{ fetch: menuReadFetch \}/);
  }
});
