import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCafeAStarterResetSnapshot,
  createCafeAStarterResetFinalSavePayload,
  keepCafeAStarterResetRows,
  parseCafeAStarterResetFinalSavePayload,
  type CafeAStarterResetIdFactory,
} from "./cafe-a-starter-reset";
import { getStarterPreset, type StarterPreset } from "./menu-starter-presets";

const fixedNow = new Date("2026-07-21T00:00:00.000Z");

const deterministicIdFactory: CafeAStarterResetIdFactory = (kind, key, index) => {
  const suffix = key.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
  return `temp-${kind}-${index}-${suffix || "starter"}`;
};

test("buildCafeAStarterResetSnapshot creates a complete CafeA reset snapshot", () => {
  const result = buildCafeAStarterResetSnapshot({
    preset: getStarterPreset("cafe_design_a"),
    persistedIds: {
      pageIds: ["existing-page"],
      categoryIds: ["existing-category"],
      itemIds: ["existing-item"],
      widgetIds: ["existing-widget"],
    },
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  if (!result.ok) {
    assert.fail(result.errors.map((error) => `${error.code}:${error.field}`).join(", "));
  }

  const { snapshot } = result;
  assert.equal(snapshot.widgets.length, 1);
  assert.equal(snapshot.widgets[0].type, "image_text");
  assert.equal(Object.keys(snapshot.referenceMap.widget).length, 1);
  assert.equal(snapshot.categoryPriceColumns.length, 2);
  assert.equal(snapshot.itemPriceColumnValues.length, 8);
  assert.deepEqual(snapshot.deletedPageIds, ["existing-page"]);
  assert.deepEqual(snapshot.deletedCategoryIds, ["existing-category"]);
  assert.deepEqual(snapshot.deletedItemIds, ["existing-item"]);
  assert.deepEqual(snapshot.deletedWidgetIds, ["existing-widget"]);
  assert.equal(snapshot.saveContractGaps.length, 0);
  assert.equal(snapshot.coverSettings.menuCoverVisiblePc, true);
  assert.equal(snapshot.coverSettings.menuCoverVisibleTablet, true);
  assert.equal(snapshot.coverSettings.menuCoverVisibleMobile, true);

  const pageId = snapshot.pages[0]?.id;
  assert.ok(pageId);
  const blocks = snapshot.mixedContentOrder[pageId] ?? [];
  assert.equal(blocks.length, 6);
  assert.equal(blocks.length, snapshot.categories.length + snapshot.widgets.length);
  assert.equal(blocks.slice(0, -1).every((block) => block.blockType === "category"), true);
  assert.equal(blocks.at(-1)?.blockType, "widget");
  assert.deepEqual(blocks.map((block) => block.sortOrder), blocks.map((_, index) => index));
  assert.deepEqual(
    blocks.filter(block => block.blockType === "category").map((block) => snapshot.categories.find((category) => category.id === block.id)?.presetKey),
    ["signature-coffee", "classic-coffee", "non-coffee", "ade", "bakery"],
  );

  assert.equal(snapshot.featuredItemId, snapshot.referenceMap.item["real-matcha-latte"]);
  assert.equal(snapshot.featuredSlides.length, 3);
  assert.deepEqual(
    snapshot.featuredSlides.map((slide) => slide.imageUrl),
    [
      "/menu-templates/cafe_design_a/real-matcha-menu-featured.jpg",
      "/menu-templates/cafe_design_a/real-matcha-latte-featured.jpg",
      "/menu-templates/cafe_design_a/real-matcha-cream-latte-featured.jpg",
    ],
  );
  assert.equal(snapshot.featuredSlides[0]?.featuredItemId, null);
  assert.equal(snapshot.featuredSlides[1]?.featuredItemId, snapshot.referenceMap.item["real-matcha-latte"]);
  assert.equal(snapshot.featuredSlides[2]?.featuredItemId, snapshot.referenceMap.item["real-matcha-cream-latte"]);

  assert.equal(snapshot.timeSales.length, 2);
  snapshot.timeSales.forEach((timeSale) => {
    assert.equal(timeSale.targets.length > 0, true);
    timeSale.targets.forEach((target) => {
      assert.equal(snapshot.items.some((item) => item.id === target.itemId), true);
      if (target.priceColumnId) {
        assert.equal(snapshot.categoryPriceColumns.some((column) => column.id === target.priceColumnId), true);
      }
    });
  });

  assert.equal(snapshot.items.every((item) => item.isSoldOut === false), true);
});

test("Mocha Forest starter resets to three representative products with the area still off", () => {
  const result = buildCafeAStarterResetSnapshot({
    preset: getStarterPreset("cafe_mocha_forest_a"),
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  if (!result.ok) {
    assert.fail(result.errors.map((error) => `${error.code}:${error.field}`).join(", "));
  }

  assert.equal(result.snapshot.featuredEnabled, true);
  assert.equal(result.snapshot.featuredSlides.length, 3);
  assert.equal(result.snapshot.featuredSlides.every((slide) => Boolean(slide.imageUrl && slide.featuredItemId)), true);
  assert.equal(result.snapshot.featuredItemId, result.snapshot.featuredSlides[0].featuredItemId);
  assert.equal(result.snapshot.coverSettings.coverImageUrl, "/menu-templates/cafe_mocha_forest_a/covers/forest-mocha.webp");
  assert.equal(result.snapshot.coverSettings.menuCoverEnabled, false);
  assert.equal(result.snapshot.coverSettings.menuCoverVisiblePc, true);
  assert.equal(result.snapshot.coverSettings.menuCoverVisibleTablet, true);
  assert.equal(result.snapshot.coverSettings.menuCoverVisibleMobile, true);
});

test("buildCafeAStarterResetSnapshot falls back for starters without widgets or mixed order", () => {
  const result = buildCafeAStarterResetSnapshot({
    preset: getStarterPreset("display_menu_a"),
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  if (!result.ok) {
    assert.fail(result.errors.map((error) => `${error.code}:${error.field}`).join(", "));
  }

  const { snapshot } = result;
  assert.equal(snapshot.widgets.length, 0);
  assert.equal(snapshot.saveContractGaps.length, 0);
  assert.equal(snapshot.items.every((item) => item.isSoldOut === false), true);
  const pageId = snapshot.pages[0]?.id;
  assert.ok(pageId);
  assert.equal(snapshot.mixedContentOrder[pageId]?.every((block) => block.blockType === "category"), true);
});

test("buildCafeAStarterResetSnapshot rejects duplicate starter keys", () => {
  const preset = clonePreset(getStarterPreset("cafe_design_a"));
  const widget = createTestStarterWidget();
  preset.widgets = [widget, { ...widget }];

  const result = buildCafeAStarterResetSnapshot({
    preset,
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  assert.equal(result.ok, false);
  assert.equal(result.errors.some((error) => error.code === "DUPLICATE_PRESET_KEY" && error.field.startsWith("preset.widgets.key")), true);
});

test("buildCafeAStarterResetSnapshot rejects missing mixed-order references", () => {
  const preset = clonePreset(getStarterPreset("cafe_design_a"));
  preset.mixed_content_order = [
    {
      block_type: "widget",
      page_key: "main-menu",
      widget_key: "missing-widget",
      sort_order: 0,
      visible: true,
    },
  ];

  const result = buildCafeAStarterResetSnapshot({
    preset,
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  assert.equal(result.ok, false);
  assert.equal(result.errors.some((error) => error.code === "INVALID_REFERENCE" && error.field.includes("mixed_content_order")), true);
});

test("buildCafeAStarterResetSnapshot rejects missing featured and time-sale references", () => {
  const preset = clonePreset(getStarterPreset("cafe_design_a"));
  preset.featured_item_key = "missing-item";
  if (preset.featured_slides?.[0]) {
    preset.featured_slides[0].featured_item_key = "missing-slide-item";
  }
  if (preset.time_sales?.[0]?.targets?.[0]) {
    preset.time_sales[0].targets[0].target_item_key = "missing-sale-item";
  }

  const result = buildCafeAStarterResetSnapshot({
    preset,
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  assert.equal(result.ok, false);
  assert.equal(result.errors.some((error) => error.field === "preset.featured_item_key"), true);
  assert.equal(result.errors.some((error) => error.field.includes("featured_slides")), true);
  assert.equal(result.errors.some((error) => error.field.includes("time_sales")), true);
});

test("buildCafeAStarterResetSnapshot rejects more than three widgets per page", () => {
  const preset = clonePreset(getStarterPreset("cafe_design_a"));
  const widget = createTestStarterWidget();
  preset.widgets = Array.from({ length: 4 }, (_, index) => ({
    ...widget,
    key: `starter-widget-${index + 1}`,
    sort_order: 5 + index,
  }));
  preset.mixed_content_order = [
    ...(preset.mixed_content_order ?? []).filter((block) => block.block_type === "category"),
    ...preset.widgets.map((starterWidget, index) => ({
      block_type: "widget" as const,
      page_key: starterWidget.page_key,
      widget_key: starterWidget.key,
      sort_order: 100 + index,
      visible: true,
    })),
  ];

  const result = buildCafeAStarterResetSnapshot({
    preset,
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  assert.equal(result.ok, false);
  assert.equal(result.errors.some((error) => error.code === "TOO_MANY_WIDGETS"), true);
});

test("parseCafeAStarterResetFinalSavePayload accepts the versioned reset payload", () => {
  const result = buildCafeAStarterResetSnapshot({
    preset: getStarterPreset("cafe_design_a"),
    idFactory: deterministicIdFactory,
    now: fixedNow,
  });

  if (!result.ok) {
    assert.fail(result.errors.map((error) => `${error.code}:${error.field}`).join(", "));
  }

  const payload = createCafeAStarterResetFinalSavePayload(result.snapshot);
  const parseResult = parseCafeAStarterResetFinalSavePayload(payload);

  assert.equal(parseResult.ok, true);
  if (parseResult.ok) {
    assert.equal(parseResult.payload.source, "cafe_a_starter_reset");
    assert.equal(parseResult.payload.schemaVersion, 1);
    assert.equal(parseResult.payload.snapshot.featuredItemId, result.snapshot.featuredItemId);
  }
});

test("parseCafeAStarterResetFinalSavePayload rejects malformed snapshots before validation", () => {
  const parseResult = parseCafeAStarterResetFinalSavePayload({
    source: "cafe_a_starter_reset",
    schemaVersion: 1,
    snapshot: {
      pages: {},
    },
  });

  assert.equal(parseResult.ok, false);
  assert.equal(parseResult.errors[0]?.code, "INVALID_FINAL_SAVE_PAYLOAD");
});

function clonePreset(preset: StarterPreset): StarterPreset {
  return JSON.parse(JSON.stringify(preset)) as StarterPreset;
}

function createTestStarterWidget(): NonNullable<StarterPreset["widgets"]>[number] {
  return {
    key: "test-widget",
    page_key: "main-menu",
    type: "image_text",
    title: "테스트 안내",
    description: "테스트 위젯입니다.",
    image_url: "/menu-templates/cafe_design_a/malcha.jpg",
    image_path: null,
    visible: true,
    sort_order: 5,
    settings: {
      aspectRatio: "4:3",
      objectFit: "cover",
      textAlign: "left",
      altText: "테스트 이미지",
    },
  };
}

const resettableBasicSamples: [string, string?][] = [
  ["cafe_design_a"], ["cafe_mocha_forest_a"], ["cafe_sunday_line_a"], ["cafe_van_gogh_a"],
  ["restaurant_gnq_a"], ["restaurant_aged_hanwoo_a"], ["restaurant_aonami_a"], ["restaurant_hanago_a"], ["restaurant_toriclub_a"],
  ["fast_food_loop_bagel_a"], ["fast_food_pauls_burger_a"],
  ...["basic-first-column", "basic-top-row", "basic-top-row-left-logo", "basic-center-column", "basic-upper-left", "basic-first-column-album", "basic-top-row-album"]
    .map((designId): [string, string] => ["cafe_design_a", designId]),
];

for (const [templateKey, designId] of resettableBasicSamples) {
  test(`${designId ?? templateKey}: a restored sample can still be saved after rows are deleted`, () => {
    const result = buildCafeAStarterResetSnapshot({ preset: getStarterPreset(templateKey, null, null, designId), idFactory: deterministicIdFactory, now: fixedNow });
    assert.ok(result.ok);
    const { snapshot } = result;
    const ids = {
      categoryIds: snapshot.categories.map((category) => category.id),
      itemIds: snapshot.items.map((item) => item.id),
      widgetIds: snapshot.widgets.map((widget) => widget.id),
    };
    const save = (deleted: string[]) => {
      const kept = (rows: string[]) => new Set(rows.filter((id) => !deleted.includes(id)));
      const parsed = parseCafeAStarterResetFinalSavePayload(JSON.parse(JSON.stringify(createCafeAStarterResetFinalSavePayload(
        keepCafeAStarterResetRows(snapshot, { categoryIds: kept(ids.categoryIds), itemIds: kept(ids.itemIds), widgetIds: kept(ids.widgetIds) }),
      ))));
      assert.ok(parsed.ok, JSON.stringify(parsed.errors));
      return parsed.payload.snapshot;
    };

    assert.deepEqual(save([]), JSON.parse(JSON.stringify({ ...snapshot, timeSales: [] })));
    for (const id of [...ids.categoryIds, ...ids.itemIds, ...ids.widgetIds]) {
      const saved = save([id]);
      assert.ok(![...saved.categories, ...saved.items, ...saved.widgets].some((row) => row.id === id));
      assert.ok(saved.featuredItemId !== id && saved.featuredSlides.every((slide) => slide.featuredItemId !== id));
      assert.equal(saved.featuredSlides.length, snapshot.featuredSlides.length);
    }
    const emptied = save([...ids.categoryIds, ...ids.itemIds, ...ids.widgetIds]);
    assert.equal(emptied.categories.length + emptied.items.length + emptied.widgets.length, 0);
  });
}
