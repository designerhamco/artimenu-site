import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { catalogDesigns } from "./catalog-designs";
import { ORDER_OPTION_COPY, translateOrderOption, translateOrderOptionLine } from "./order-option-copy";
import { buildStarterPreviewOrderCustomization } from "./template-starter-preview";
import type { TemplateKey } from "./templates";

test("every starter order option name has English, Japanese and Chinese copy", () => {
  const names = new Set<string>();
  for (const design of catalogDesigns.filter(item => item.templateKey !== "display_menu_a")) {
    for (const customization of buildStarterPreviewOrderCustomization(design.templateKey as TemplateKey, design.id).values()) {
      for (const group of customization.groups ?? []) {
        names.add(group.name);
        for (const choice of group.choices) names.add(choice.name);
      }
    }
  }
  assert.ok(names.size > 50);
  assert.deepEqual([...names].filter(name => !ORDER_OPTION_COPY[name]), []);
  for (const [name, copy] of Object.entries(ORDER_OPTION_COPY)) for (const text of copy) {
    assert.ok(text.trim() && !/[가-힣]/.test(text), name);
  }
});

test("cart and order option lines follow the menu language", () => {
  assert.equal(translateOrderOptionLine("추가 토핑: 살라미 (+3,000원)", "ja"), "追加トッピング: サラミ (+₩3,000)");
  assert.equal(translateOrderOptionLine("추가 토핑: 살라미 (+3,000원)", "en"), "Extra toppings: Salami (+₩3,000)");
  assert.equal(translateOrderOptionLine("사이드: 그린 샐러드", "zh"), "配菜: 田园沙拉");
  assert.equal(translateOrderOptionLine("추가 토핑: 살라미 (+3,000원)", "ko"), "추가 토핑: 살라미 (+3,000원)");
  assert.equal(translateOrderOptionLine("REGULAR", "ja"), "REGULAR");
});

test("requests and names the owner typed stay as typed", () => {
  assert.equal(translateOrderOptionLine("요청사항: 소스: 버터 (+100원)", "en"), "Request: 소스: 버터 (+100원)");
  assert.equal(translateOrderOption("사장님 특제 소스", "en"), "사장님 특제 소스");
  assert.equal(translateOrderOption("constructor", "en"), "constructor");
});

test("the cart and the order history draw option lines through the shared translation", () => {
  for (const file of ["PostpayOrderCartDrawer", "CustomerOrderHistory"]) {
    const source = readFileSync(new URL(`../components/public-menu/order-call/${file}.tsx`, import.meta.url), "utf8");
    assert.match(source, /translateOrderOptionLine\(/, file);
  }
});
