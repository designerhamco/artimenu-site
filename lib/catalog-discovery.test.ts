import { TEMPLATE_RELEASE_DATES } from "./template-release";
import assert from "node:assert/strict";
import test from "node:test";
import { catalogDesigns, filterCatalogDesigns, normalizeCatalogFilters, normalizeCatalogService } from "./catalog-designs";
import { CATALOG_COLORS, CATALOG_MOODS, normalizeCatalogColor, normalizeCatalogMood, normalizeCatalogSearch, normalizeCatalogThumbnailSize, normalizeCatalogSelections } from "./catalog-facets";

const ids = (items: typeof catalogDesigns) => items.map(item => item.id);

test("designer tags are registered while neutral standards have no mood or color facets", () => {
  for (const design of catalogDesigns) {
    if (design.kind === "standard") {
      assert.deepEqual(design.moods, []); assert.deepEqual(design.colors, []); continue;
    }
    assert.ok(design.moods.length > 0, design.id);
    assert.ok(design.colors.length > 0, design.id);
    for (const mood of design.moods) assert.ok(CATALOG_MOODS.some(item => item.key === mood), design.id);
    for (const color of design.colors) assert.ok(CATALOG_COLORS.some(item => item.key === color), design.id);
    assert.equal(new Set(design.moods).size, design.moods.length);
    assert.equal(new Set(design.colors).size, design.colors.length);
  }
});

test("industry, mood, color, layout and name intersect instead of broadening the result", () => {
  assert.deepEqual(ids(filterCatalogDesigns("basic", "designer", "cafe_bakery", "list", { mood: "cozy", color: "red", query: "ｍｅｌｌｏｗ" })), ["cafe_mocha_forest_a"]);
  assert.deepEqual(ids(filterCatalogDesigns("basic", "designer", "cafe_bakery", "list", { mood: "modern", color: "green", query: " REALmatcha " })), ["cafe_design_a"]);
  assert.equal(filterCatalogDesigns("basic", "designer", "cafe_bakery", "album", { mood: "cozy", color: "red", query: "mellow" }).length, 0);
  assert.equal(filterCatalogDesigns("basic", "designer", "pub_bar", "list", { mood: "cozy", color: "red", query: "mellow" }).length, 0);
  assert.equal(filterCatalogDesigns("basic", "designer", "all", "all", { color: "purple" }).length, 0);
  assert.equal(filterCatalogDesigns("basic", "designer", "all", "all", { query: "칵테일" }).length, 0); // Name search, not description search.
});

test("menu types default to Basic and still recognize deep links to Dining and Display", () => {
  for (const value of [undefined, "basic", "all", "unknown", ["dining"]]) assert.equal(normalizeCatalogService(value), "basic");
  assert.equal(normalizeCatalogService("dining"), "dining");
  assert.equal(normalizeCatalogService("display"), "display");
  assert.ok(filterCatalogDesigns(normalizeCatalogService(undefined), "designer").every(design => design.service === "basic"));
});

test("search handles Korean, case and whitespace while preserving service and design-kind scope", () => {
  assert.deepEqual(ids(filterCatalogDesigns("dining", "designer", "all", "all", { query: "오브 테" })), ["dining_aube_table_a"]);
  assert.equal(filterCatalogDesigns("basic", "designer", "all", "all", { query: "오브" }).length, 0);
  assert.equal(filterCatalogDesigns("basic", "standard", "all", "all", { query: "mellow" }).length, 0);
  assert.deepEqual(filterCatalogDesigns("basic", "designer", "all", "all", { query: "   " }), filterCatalogDesigns("basic", "designer"));
  assert.equal(normalizeCatalogSearch("ＲＥＡＬ　ＭＡＴＣＨＡ"), "realmatcha");
  assert.deepEqual(ids(filterCatalogDesigns("basic", "designer", "all", "all", { query: "onue" })), ["restaurant_onue_a"]);
  assert.equal(normalizeCatalogSearch("a".repeat(101)).length, 100);
});

test("neutral standard designs remain industry-independent and old layout links still work", () => {
  assert.equal(filterCatalogDesigns("basic", "standard", "japanese", "album", { mood: "minimal", color: "white" }).length, 2);
  assert.equal(filterCatalogDesigns("basic", "standard", "album").length, 2);
  assert.equal(filterCatalogDesigns("basic", "standard", "all", "all", { color: "red" }).length, 6);
  assert.deepEqual(ids(filterCatalogDesigns("display", "designer", "cafe_bakery", "all", { mood: "lively", color: "blue", query: "썸머" })), ["display_menu_a"]);
});

test("unknown URL choices safely restore default controls", () => {
  for (const input of ["unknown", ["cozy"], null, undefined, { color: "red" }]) {
    assert.equal(normalizeCatalogMood(input), "all");
    assert.equal(normalizeCatalogColor(input), "all");
    assert.equal(normalizeCatalogThumbnailSize(input), "large");
  }
  assert.equal(normalizeCatalogThumbnailSize("small"), "small");
  assert.equal(normalizeCatalogThumbnailSize("large"), "large");
  assert.equal(normalizeCatalogSearch(["mellow"]), "");
});

test("multiple choices union within a facet and intersect between facets without duplicate cards", () => {
  const sorted = (list: string[]) => [...list].sort();
  const result = filterCatalogDesigns("basic", "designer", ["cafe_bakery", "restaurant_dining"], ["list", "album"], { mood: ["cozy", "lively"], color: ["red", "green"] });
  assert.deepEqual(sorted(ids(result)), sorted(["cafe_design_a", "cafe_mocha_forest_a", "restaurant_gnq_a"]));
  assert.deepEqual(sorted(ids(filterCatalogDesigns("basic", "designer", [], [], { color: ["red", "blue", "blue"] }))), sorted(["cafe_mocha_forest_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "restaurant_gnq_a", "restaurant_aonami_a", "restaurant_hanago_a", "fast_food_loop_bagel_a", "fast_food_pauls_burger_a"]));
  assert.deepEqual(sorted(ids(filterCatalogDesigns("basic", "designer", [], ["album"], { color: ["red", "green"] }))), sorted(["restaurant_gnq_a", "fast_food_pauls_burger_a"]));
  assert.equal(filterCatalogDesigns("basic", "designer", [], ["album"], { color: ["orange"] }).length, 0);
  assert.deepEqual(filterCatalogDesigns("basic", "designer", [], [], { mood: [], color: [] }), filterCatalogDesigns("basic", "designer"));
  assert.deepEqual(sorted(ids(filterCatalogDesigns("basic", "designer", [], [], { mood: ["cozy", "lively"], color: ["red", "green"], query: "mellow" }))), sorted(["cafe_mocha_forest_a"]));
});

test("CSV and repeated URL choices restore in canonical order with unknown and duplicate values removed", () => {
  assert.deepEqual(normalizeCatalogSelections(["blue,red", "red", "unknown"], CATALOG_COLORS), ["red", "blue"]);
  assert.deepEqual(normalizeCatalogFilters({ industry: ["restaurant_dining", "cafe_bakery,cafe_bakery"], mood: "vintage,cozy", color: ["blue", "red"], layout: "album,list" }, "designer"), { industry: ["cafe_bakery", "restaurant_dining"], mood: ["cozy", "vintage"], color: ["red", "blue"], layout: ["list", "album"] });
  assert.deepEqual(normalizeCatalogFilters({ industry: "unknown", mood: [null], color: { red: true }, layout: "all" }, "designer"), { industry: [], mood: [], color: [], layout: [] });
});

test("standard designs use only layout and search; Display follows the same kinds", () => {
  assert.deepEqual(normalizeCatalogFilters({ industry: "album", mood: "cozy", color: "red" }, "standard"), { industry: [], mood: [], color: [], layout: ["album"] });
  assert.equal(filterCatalogDesigns("basic", "standard", ["japanese"], ["list", "album"], { mood: ["cozy"], color: ["red"] }).length, 6);
  assert.equal(filterCatalogDesigns("basic", "standard", [], ["list", "album"], { query: "앨범" }).length, 2);
  assert.equal(filterCatalogDesigns("display", "standard", [], [], { color: ["red"] }).length, 2);
  assert.equal(filterCatalogDesigns("display", "designer", [], [], { color: ["blue", "red"] }).length, 1);
  assert.deepEqual(filterCatalogDesigns("display", "standard", [], ["album"]).map(design => design.id), ["display-screen-album"]);
});

test("the newest release comes first and undated designs keep their registered order after it", () => {
  const list = ids(filterCatalogDesigns("basic", "designer")), dates = list.map(id => TEMPLATE_RELEASE_DATES[id] ?? "");
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(list[0], "restaurant_aged_hanwoo_a", "on the same day the line added last comes first");
  assert.deepEqual(list.filter(id => !TEMPLATE_RELEASE_DATES[id]), ["cafe_design_a", "cafe_mocha_forest_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "restaurant_onue_a", "fast_food_loop_bagel_a"]);
});

test("neighbouring cards in the Basic list open with different device pictures", () => {
  const scenes = filterCatalogDesigns("basic", "designer").map(design => design.images[0].label);
  scenes.forEach((scene, i) => {
    if (i % 3) assert.notEqual(scene, scenes[i - 1], `cards ${i} and ${i + 1}`);
    if (i > 2) assert.notEqual(scene, scenes[i - 3], `cards ${i - 2} and ${i + 1}`);
  });
});
