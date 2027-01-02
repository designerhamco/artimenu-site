import assert from "node:assert/strict";
import test from "node:test";

import { translateMenuText } from "./menu-ui-copy";
import { ENGLISH_FONT_OPTIONS } from "./font-options";
import { getStarterPageSettings, getStarterPreset } from "./menu-starter-presets";
import { TEMPLATE_BADGE_STYLE_PRESETS } from "./template-badge-styles";
import { getSinglePageStarterTranslations } from "./template-demo-data/single-page-starter-translations";
import { mergeTypographySettings } from "./template-typography-presets";

const SINGLE_PAGE_DENSITY_CONTRACT = {

  cafe_design_a: [4, 4, 4, 4, 6],
  cafe_mocha_forest_a: [4, 6, 4, 4, 4],
  cafe_sunday_line_a: [4, 4, 2, 4, 6],
  cafe_van_gogh_a: [4, 4, 4, 4, 4, 6],
  cafe_round_focus_a: [4, 4, 4, 4, 4],
  fast_food_loop_bagel_a: [6, 4, 4, 4],
} as const;

for (const [templateKey, expectedCategoryCounts] of Object.entries(SINGLE_PAGE_DENSITY_CONTRACT)) {
  test(`${templateKey} starter keeps a balanced single-page menu density`, () => {
    const preset = getStarterPreset(templateKey);
    assert.equal(preset.pages.length, 1);

    const categories = preset.pages[0]?.categories ?? [];
    assert.deepEqual(
      categories.map((category) => category.items.length),
      [...expectedCategoryCounts],
    );

    const itemKeys = categories.flatMap((category) => category.items.map((item) => item.key));
    assert.equal(itemKeys.every((key) => typeof key === "string" && key.length > 0), true);
    assert.equal(new Set(itemKeys).size, itemKeys.length);
    if (templateKey === "fast_food_loop_bagel_a") {
      const items = categories.flatMap((category) => category.items);
      assert.equal(items.every((item) => !item.set_name), true, "secondary names start hidden");
      const descriptionlessItems = new Set([
        "plain-cream-cheese",
        "scallion-cream-cheese",
        "honey-walnut-cream-cheese",
        "strawberry-cream-cheese",
        "americano",
        "cafe-latte",
        "vanilla-bean-latte",
        "lemon-sparkling",
      ]);
      assert.equal(
        items.every((item) => descriptionlessItems.has(item.key ?? "") ? !item.description.trim() : Boolean(item.description.trim())),
        true,
      );
    } else if (templateKey === "cafe_mocha_forest_a" || templateKey === "cafe_sunday_line_a" || templateKey === "cafe_van_gogh_a" || templateKey === "cafe_round_focus_a") {
      const items = categories.flatMap((category) => category.items);
      assert.equal(items.every((item) => !item.set_name?.trim()), true);
      if (templateKey === "cafe_mocha_forest_a") {
        assert.equal(items.every((item) => Boolean(item.description?.trim())), true);
        const mochaBadges = new Map(
          items.filter((item) => item.badge_label?.trim()).map((item) => [item.key, item.badge_label] as const),
        );
        assert.deepEqual(mochaBadges, new Map([
          ["forest-mocha", "시그니처"],
          ["hazelnut-cream-latte", "베스트"],
          ["dark-chocolate-brownie", "추천"],
        ]));
      } else {
        assert.equal(items.every((item) => Boolean(item.description.trim())), true);
      }
    } else {
      assert.equal(
        categories.flatMap((category) => category.items).every((item) => Boolean(item.set_name?.trim())),
        true,
        `${templateKey}: every starter item needs a secondary-language name`,
      );
    }

    const itemByKey = new Map(
      categories.flatMap((category) => category.items.map((item) => [item.key, item] as const)),
    );

    for (const sale of preset.time_sales ?? []) {
      for (const target of sale.targets ?? []) {
        const item = itemByKey.get(target.target_item_key);
        assert.ok(item, `${templateKey}: missing promotion target ${target.target_item_key}`);
        assert.notEqual(
          item.badge_label?.trim().toLocaleLowerCase(),
          sale.badge_text?.trim().toLocaleLowerCase(),
          `${templateKey}: ${target.target_item_key} repeats the promotion badge`,
        );
      }
    }
  });
}

test("approved single-page starters keep their sixty-minute stock closeout countdown", () => {
  const expectedCloseoutKeys = new Map([
    ["cafe_design_a", "classic-butter-scone-closeout"],
    ["cafe_mocha_forest_a", "dark-chocolate-brownie-closeout"],
    ["cafe_sunday_line_a", "brown-butter-scone-closeout"],
    ["cafe_van_gogh_a", "tiramisu-last-call"],
    ["cafe_round_focus_a", "truffle-fries-last-call"],
    ["fast_food_loop_bagel_a", "plain-cream-cheese-closeout"],
  ]);

  for (const [templateKey, expectedSaleKey] of expectedCloseoutKeys) {
    const preset = getStarterPreset(templateKey);
    const closeout = preset.time_sales?.find((sale) => sale.key === expectedSaleKey);
    assert.ok(closeout, `${templateKey}: stock closeout`);
    assert.equal(closeout.duration_minutes, 60, `${templateKey}: stock closeout duration`);
    assert.equal(closeout.time_display_mode, "countdown", `${templateKey}: stock closeout display mode`);
    assert.match(
      closeout.badge_text ?? "",
      templateKey === "cafe_round_focus_a" ? /LAST CALL/ : templateKey === "cafe_van_gogh_a" ? /LAST CALL/ : templateKey === "fast_food_loop_bagel_a" ? /^SALE$/ : /재고 마감/,
      `${templateKey}: stock closeout badge`,
    );
  }

});

test("starter-specific image and promotion presentation stays intentional", () => {
  const loopBagel = getStarterPreset("fast_food_loop_bagel_a");
  const loopBagelItems = loopBagel.pages[0]?.categories.flatMap((category) => category.items) ?? [];
  assert.equal(loopBagel.site.restaurant_name, "LOOP BAGEL");
  assert.equal(loopBagel.site.restaurant_category, "패스트푸드");
  assert.equal(loopBagel.site.restaurant_type, "fast_food");
  assert.equal(loopBagelItems.length, 18);
  assert.equal(loopBagelItems.every((item) => !item.set_name), true);
  assert.equal(loopBagelItems.every((item) => !item.price_options?.length), true);
  const loopBagelDrinks = loopBagel.pages[0]?.categories.find((category) => category.key === "coffee-drinks");
  assert.equal(
    loopBagel.pages[0]?.categories
      .filter((category) => category.key !== "coffee-drinks")
      .flatMap((category) => category.items)
      .every((item) => Boolean(item.image_url)),
    true,
  );
  assert.equal(loopBagelDrinks?.price_columns, undefined);
  assert.equal(loopBagelDrinks?.items.every((item) => !item.price_column_values?.length), true);
  assert.equal(loopBagelDrinks?.items.every((item) => !item.description.trim()), true);
  const loopBagelCreamCheese = loopBagel.pages[0]?.categories.find((category) => category.key === "cream-cheese");
  assert.equal(loopBagelCreamCheese?.description, undefined);
  assert.equal(loopBagelCreamCheese?.description_visible, undefined);
  assert.equal(loopBagelCreamCheese?.items.every((item) => !item.description.trim()), true);
  const loopBagelEggCheeseHam = loopBagel.pages[0]?.categories
    .flatMap((category) => category.items)
    .find((item) => item.key === "egg-cheese-bagel");
  assert.equal(loopBagelEggCheeseHam?.name, "에그 햄치즈 베이글");
  assert.equal(loopBagelEggCheeseHam?.description, "에그와 햄, 체더 치즈를 담은 든든한 베이글 샌드위치");
  assert.equal(loopBagelEggCheeseHam?.image_url, "/menu-templates/fast_food_loop_bagel_a/egg-ham-cheese-bagel.png");
  const loopBagelCheddarCheese = loopBagel.pages[0]?.categories
    .flatMap((category) => category.items)
    .find((item) => item.key === "cheddar-cheese-bagel");
  assert.equal(loopBagelCheddarCheese?.name, "체더 치즈 베이글");
  assert.equal(loopBagelCheddarCheese?.description, "고소한 체더 치즈를 반죽과 토핑에 더해 짭짤하게 구운 베이글");
  assert.equal(loopBagelCheddarCheese?.price, 4500);
  assert.equal(loopBagelCheddarCheese?.image_url, "/menu-templates/fast_food_loop_bagel_a/cheddar-cheese-bagel.png");
  assert.deepEqual(
    loopBagel.pages[0]?.categories.map((category) => category.key),
    ["classic-bagels", "bagel-sandwiches", "cream-cheese", "coffee-drinks"],
  );
  assert.equal(loopBagel.pages[0]?.categories.some((category) => category.key === "signature-bagels"), false);
  assert.equal(
    loopBagelItems.some((item) => ["loop-signature-bagel", "salt-butter-bagel", "blueberry-cream-bagel", "everything-bagel"].includes(item.key ?? "")),
    false,
  );
  assert.deepEqual(
    loopBagel.pages[0]?.categories.find((category) => category.key === "classic-bagels")?.items.map((item) => item.image_url),
    [
      "/menu-templates/fast_food_loop_bagel_a/classic-plain-bagel.png",
      "/menu-templates/fast_food_loop_bagel_a/onion-bagel.png",
      "/menu-templates/fast_food_loop_bagel_a/blueberry-bagel.png",
      "/menu-templates/fast_food_loop_bagel_a/black-olive-bagel.png",
      "/menu-templates/fast_food_loop_bagel_a/cheddar-cheese-bagel.png",
      "/menu-templates/fast_food_loop_bagel_a/sesame-bagel.webp",
    ],
  );
  assert.deepEqual(
    loopBagel.pages[0]?.categories.find((category) => category.key === "bagel-sandwiches")?.items.map((item) => item.image_url),
    [
      "/menu-templates/fast_food_loop_bagel_a/egg-ham-cheese-bagel.png",
      "/menu-templates/fast_food_loop_bagel_a/basil-chicken-bagel-sandwich.png",
      "/menu-templates/fast_food_loop_bagel_a/salmon-dill-bagel-sandwich-v2.png",
      "/menu-templates/fast_food_loop_bagel_a/mushroom-melt-bagel-sandwich.png",
    ],
  );
  assert.deepEqual(
    loopBagelCreamCheese?.items.map((item) => item.image_url),
    [
      "/menu-templates/fast_food_loop_bagel_a/plain-cream-cheese.png",
      "/menu-templates/fast_food_loop_bagel_a/scallion-cream-cheese.png",
      "/menu-templates/fast_food_loop_bagel_a/honey-walnut-cream-cheese.png",
      "/menu-templates/fast_food_loop_bagel_a/strawberry-cream-cheese.webp",
    ],
  );
  assert.equal(loopBagelDrinks?.items.every((item) => !item.image_url), true);
  assert.equal(loopBagel.featured_item_key, "plain-bagel");
  assert.equal(loopBagel.featured_slides?.some((slide) => slide.featured_item_key === "loop-signature-bagel"), false);
  assert.deepEqual(loopBagel.time_sales?.map((sale) => sale.key), ["egg-cheese-morning-deal", "plain-cream-cheese-closeout"]);
  assert.equal(loopBagel.time_sales?.[0]?.badge_text, "SALE");
  assert.equal(loopBagel.time_sales?.[1]?.badge_text, "SALE");
  assert.equal(loopBagelItems.find((item) => item.key === "basil-chicken-bagel")?.badge_label, "NEW");
  const loopTranslations = getSinglePageStarterTranslations("fast_food_loop_bagel_a");
  for (const locale of ["en", "zh", "ja"] as const) {
    assert.equal(loopTranslations?.[locale].promotions["egg-cheese-morning-deal"]?.badgeText, translateMenuText("SALE", locale));
    assert.equal(loopTranslations?.[locale].promotions["plain-cream-cheese-closeout"]?.badgeText, translateMenuText("SALE", locale));
  }
  assert.deepEqual(loopBagel.time_sales?.[1]?.targets, [
    { target_item_key: "plain-cream-cheese", target_item_name: "플레인 크림치즈", target_price_column_key: "40g", sale_price: 1000 },
    { target_item_key: "plain-cream-cheese", target_item_name: "플레인 크림치즈", target_price_column_key: "80g", sale_price: 1500 },
  ]);
  assert.equal(
    loopBagel.featured_slides?.some(
      (slide) => !slide.featured_item_key && !slide.featured_item_name
        && slide.image_url === "/menu-templates/fast_food_loop_bagel_a/featured-baked-fresh-every-day.webp",
    ),
    true,
  );
  assert.equal(
    mergeTypographySettings("fast_food_loop_bagel_a", loopBagel.site.settings?.typography).english_font_key,
    "bagel-fat-one",
  );
  assert.equal(
    mergeTypographySettings("fast_food_loop_bagel_a", loopBagel.site.settings?.typography).korean_font_key,
    "pretendard",
  );
  assert.equal(ENGLISH_FONT_OPTIONS.some((option) => option.value === "bagel-fat-one" && option.label === "Bagel Fat One"), true);
  assert.equal(loopBagel.time_sales?.every((sale) => sale.badge_background_color === "#4354EF"), true);
  assert.equal(
    Object.values(TEMPLATE_BADGE_STYLE_PRESETS.fast_food_loop_bagel_a ?? {}).every(
      (style) => style?.background_color === "#4354EF" && style.text_color === "#FFFFFF",
    ),
    true,
  );

  const roundFocus = getStarterPreset("cafe_round_focus_a");
  assert.equal(roundFocus.site.restaurant_name, "ROSY ORANGE");
  assert.equal(roundFocus.site.restaurant_category, "바/주점");
  assert.equal(roundFocus.site.restaurant_type, "pub_bar");
  assert.equal(roundFocus.site.intro_title, "ROSY ORANGE");
  assert.equal(roundFocus.site.menu_cover_title, "ROSY ORANGE");
  assert.equal(roundFocus.site.settings?.footer_notice_1, "Wi-Fi · ROSY_GUEST");
  assert.equal(roundFocus.site.settings?.footer_notice_2, "Instagram · @rosy.orange");
  assert.equal(roundFocus.site.settings?.footer_notice_3, "논알코올 칵테일로 변경 가능합니다.");
  const roundHouseSpecials = roundFocus.pages[0]?.categories.find((category) => category.key === "signature-cocktails");
  assert.equal(roundHouseSpecials?.items.length, 4);
  assert.equal(roundHouseSpecials?.items.every((item) => Boolean(item.image_url)), true);
  const roundHouseWhiteWine = roundFocus.pages[0]?.categories
    .flatMap((category) => category.items)
    .find((item) => item.key === "house-white-wine");
  assert.equal(roundHouseWhiteWine?.badge_label, undefined);
  assert.equal(roundFocus.menu_cover_enabled, false);
  assert.equal(roundFocus.featured_slides?.length, 0);
  assert.ok(roundFocus.widgets?.every(widget => widget.type === "image_text"));
  const roundBarBites = roundFocus.pages[0]?.categories.find((category) => category.key === "bar-bites");
  assert.equal(roundBarBites?.items.length, 4);
  assert.equal(roundBarBites?.items.every((item) => Boolean(item.image_url)), true);
  assert.deepEqual(roundFocus.time_sales?.map((sale) => sale.badge_text), ["HAPPY HOUR", "LAST CALL"]);
  assert.equal(roundFocus.time_sales?.every((sale) => sale.badge_background_color === "#F47A32"), true);
  assert.equal(
    Object.values(TEMPLATE_BADGE_STYLE_PRESETS.cafe_round_focus_a ?? {}).every(
      (style) => style?.background_color === "#F47A32" && style.text_color === "#111111",
    ),
    true,
  );
  const roundTranslations = getSinglePageStarterTranslations("cafe_round_focus_a");
  for (const locale of ["en", "zh", "ja"] as const) {
    assert.equal(roundTranslations?.[locale].promotions["classic-highball-happy-hour"]?.badgeText, translateMenuText("HAPPY HOUR", locale));
    assert.equal(roundTranslations?.[locale].promotions["truffle-fries-last-call"]?.badgeText, translateMenuText("LAST CALL", locale));
  }
  const roundFocusLastBlock = roundFocus.mixed_content_order?.at(-1);
  assert.equal(roundFocusLastBlock?.block_type, "widget");
  assert.equal(roundFocusLastBlock?.block_type === "widget" ? roundFocusLastBlock.widget_key : null, "cafe_round_focus_a-store-guide");

  const mochaForest = getStarterPreset("cafe_mocha_forest_a");
  assert.equal(mochaForest.widgets?.[0]?.type, "image");
  assert.equal(mochaForest.widgets?.[0]?.image_url, "/menu-templates/cafe_mocha_forest_a/mellow-widget-resized.png");
  assert.equal(mochaForest.widgets?.[0]?.settings?.aspectRatio, "2:1");
  assert.equal(mochaForest.widgets?.[0]?.settings?.objectFit, "contain");
  assert.equal(mochaForest.widgets?.[0]?.settings?.objectPosition, "bottom-right");
  assert.equal(mochaForest.widgets?.[0]?.settings?.placement, "flow");
  assert.equal(mochaForest.menu_cover_enabled, false, "the representative area starts off");
  assert.equal(mochaForest.featured_item_key, "forest-mocha");
  assert.deepEqual(mochaForest.featured_slides?.map((slide) => slide.featured_item_key), ["forest-mocha", "hazelnut-cream-latte", "dark-chocolate-brownie"]);
  assert.equal(mochaForest.menu_cover_visible_pc, true);
  assert.equal(mochaForest.menu_cover_visible_tablet, true);
  assert.equal(mochaForest.menu_cover_visible_mobile, true);
  const mochaSignatureItems = mochaForest.pages[0]?.categories.find((category) => category.key === "signature-coffee")?.items ?? [];
  assert.equal(mochaSignatureItems.every((item) => !item.image_url), true);
  assert.equal(mochaSignatureItems.every((item) => Boolean(item.description?.trim())), true);
  assert.equal(mochaSignatureItems.find((item) => item.key === "forest-mocha")?.badge_label, "시그니처");
  assert.equal(mochaSignatureItems.find((item) => item.key === "hazelnut-cream-latte")?.badge_label, "베스트");
  const mochaTranslations = getSinglePageStarterTranslations("cafe_mocha_forest_a");
  for (const locale of ["en", "zh", "ja"] as const) {
    assert.equal(mochaTranslations?.[locale].promotions["americano-morning-deal"]?.badgeText, ({en:"MORNING DEAL",zh:"早晨优惠",ja:"モーニング"} as const)[locale]);
    assert.equal(mochaTranslations?.[locale].promotions["dark-chocolate-brownie-closeout"]?.badgeText, ({en:"LAST BATCH",zh:"即将售罄",ja:"まもなく完売"} as const)[locale]);
  }
  const mochaForestLastBlock = mochaForest.mixed_content_order?.at(-1);
  assert.equal(mochaForestLastBlock?.block_type, "widget");
  assert.equal(mochaForestLastBlock?.block_type === "widget" ? mochaForestLastBlock.widget_key : null, "mocha-forest-image-widget");

  const sundayLine = getStarterPreset("cafe_sunday_line_a");
  const sundayItems = sundayLine.pages[0]?.categories.flatMap((category) => category.items) ?? [];
  assert.deepEqual(
    sundayLine.featured_slides?.map((slide) => ({
      imageUrl: slide.image_url,
      itemKey: slide.featured_item_key ?? null,
    })),
    [
      {
        imageUrl: "/menu-templates/cafe_sunday_line_a/mello-crema-cream-latte.png",
        itemKey: "mello-cream-latte",
      },
      {
        imageUrl: "/menu-templates/cafe_sunday_line_a/mello-crema-brown-sugar-latte.png",
        itemKey: "brown-sugar-cream-latte",
      },
    ],
  );
  assert.deepEqual(
    sundayLine.time_sales?.map((timeSale) => timeSale.badge_background_color),
    ["#F76A03", "#F76A03"],
  );
  for (const itemKey of ["mello-cream-latte", "salted-maple-latte"]) {
    assert.equal(sundayItems.find((item) => item.key === itemKey)?.image_url, undefined);
  }
  assert.equal(sundayItems.find((item) => item.key === "matcha-cream-latte")?.badge_label, undefined);

  const vanGogh = getStarterPreset("cafe_van_gogh_a");
  assert.equal(vanGogh.site.restaurant_name, "VAN GOGH");
  assert.equal(vanGogh.site.restaurant_type, "restaurant");
  const vanGoghPizza = vanGogh.pages[0].categories.find(category => category.key === "pizza")!;
  assert.deepEqual(vanGoghPizza.price_columns, [{ key: "regular", label: "REGULAR" }, { key: "large", label: "LARGE" }]);
  for (const item of vanGoghPizza.items) assert.deepEqual(item.price_column_values, [
    { key: "regular", price: item.price }, { key: "large", price: item.price + 8000 },
  ]);
  assert.ok(vanGogh.pages[0].categories.find(category => category.key === "secondi")!.items.every(item => item.price_note === "WITH SIDE"));
  assert.equal(vanGogh.menu_cover_enabled, false);
  assert.equal(vanGogh.menu_cover_visible_pc, false);
  assert.equal(vanGogh.menu_cover_visible_tablet, false);
  assert.equal(vanGogh.menu_cover_visible_mobile, false);
  assert.equal(vanGogh.site.cover_image_url, "");
  assert.equal(vanGogh.featured_item_key, undefined);
  assert.equal(vanGogh.featured_slides?.length, 0);
  assert.ok(vanGogh.widgets?.every(widget => widget.type === "image_text"));
  // The renewal lives in preview-settable design values; the native defaults stay for saved menus.
  const vanGoghTypography = mergeTypographySettings("cafe_van_gogh_a");
  assert.equal(vanGoghTypography.english_font_key, "belleza");
  const vanGoghDesign = getStarterPageSettings(vanGogh).design as Record<string, unknown>;
  assert.equal(vanGoghDesign.englishFont, "yeseva-one");
  assert.deepEqual(vanGoghDesign.textColors, { brand: "#C8191F", category: "#2B2B2B", product: "#C8191F", price: "#4A4A4A", representative: "#4A4A4A", supporting: "#757575", information: "#6B6B6B" });
  assert.equal(vanGogh.time_sales?.every((sale) => sale.badge_background_color === "#C8191F"), true);
  assert.equal(vanGogh.pages[0]?.categories[0]?.name, "ANTIPASTI");
  assert.equal(vanGogh.pages[0]?.categories[0]?.items[0]?.name, "부라타 카프레제");
  assert.equal(
    vanGogh.pages.flatMap((page) => page.categories.flatMap((category) => category.items)).some(
      (item) => Boolean(item.badge_label?.trim()) || item.recommended === true,
    ),
    false,
  );

  const mochaMorningDeal = mochaForest.time_sales?.find((sale) => sale.key === "americano-morning-deal");
  assert.equal(mochaMorningDeal?.badge_background_color, "#ECEAB7");
});

test("starter chip languages remain intentional in every locale", () => {
  const realMatchaItems = getStarterPreset("cafe_design_a").pages[0]?.categories.flatMap((category) => category.items) ?? [];
  assert.equal(realMatchaItems.find((item) => item.key === "real-matcha-cream-latte")?.badge_label, "시그니처");
  assert.equal(realMatchaItems.find((item) => item.key === "nutty-cream-latte")?.badge_label, "베스트");
});

test("feature starters include full widgets without changing Mocha's character widget", () => {
  for (const key of ["cafe_design_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "cafe_round_focus_a", "fast_food_loop_bagel_a", "restaurant_onue_a", "dining_aube_table_a", "dining_aube_table_b"]) {
    const widgets = getStarterPreset(key).widgets ?? [];
    assert.ok(widgets.length > 0, `${key} has a widget`);
    assert.ok(widgets.every(widget => widget.type === "image_text" && widget.image_url && widget.title && widget.description), `${key} demonstrates image and supporting copy together`);
  }
  assert.ok(getStarterPreset("cafe_mocha_forest_a").widgets?.every(widget => widget.type === "image"));
});

test("ONUE starters demonstrate complete product copy, a wine price rail and both wine-colored sale modes", () => {
  const preset = getStarterPreset("restaurant_onue_a");
  const categories = preset.pages.flatMap(page => page.categories);
  const items = categories.flatMap(category => category.items);
  assert.ok(items.every(item => item.set_name && item.description));
  // Drinks and wine start without pictures; every food item keeps one.
  for (const category of categories) assert.ok(category.items.every(item => ["drinks", "wine"].includes(category.key ?? "") ? item.image_url === null : Boolean(item.image_url)), category.key);
  // Columns only where they read naturally: wine by the glass or bottle.
  assert.deepEqual(categories.filter(category => category.price_columns?.length).map(category => category.price_columns?.map(column => column.label)), [["Glass", "Bottle"]]);
  assert.ok(items.some(item => item.price_note));
  assert.deepEqual(new Set(preset.time_sales?.map(sale => sale.time_display_mode)), new Set(["countdown", "message"]));
  assert.ok(preset.time_sales?.every(sale => sale.badge_background_color === "#713F36"));
});


test("Loop and MELLOW retain registered translations without secondary rows", () => {
  for (const templateKey of ["cafe_mocha_forest_a", "fast_food_loop_bagel_a"]) {
    const english = getSinglePageStarterTranslations(templateKey)!.en.items;
    const first = getStarterPreset(templateKey);
    for (const menuItem of first.pages.flatMap(page => page.categories.flatMap(category => category.items))) {
      assert.ok(english[menuItem.key!].name);
      assert.equal(menuItem.set_name, undefined);
    }
    first.pages[0].categories[0].items[0].set_name = "CUSTOMER EDIT";
    assert.notEqual(getStarterPreset(templateKey).pages[0].categories[0].items[0].set_name, "CUSTOMER EDIT", "reads do not mutate the starter source");
  }
});

test("every Basic starter demonstrates complete category price rails and notes", () => {
  for (const key of [...Object.keys(SINGLE_PAGE_DENSITY_CONTRACT), "restaurant_onue_a"]) {
    const categories = getStarterPreset(key).pages.flatMap(page => page.categories);
    assert.ok(categories.some(category => category.price_columns?.length), `${key}: category price options example`);
    assert.ok(categories.some(category => category.items.some(item => item.price_note)), `${key}: price note example`);
    for (const category of categories) {
      const columns = category.price_columns ?? [];
      if (columns.length) {
        assert.ok(columns.length <= 3);
        for (const item of category.items) assert.deepEqual(item.price_column_values?.map(value => value.key), columns.map(column => column.key), `${key}/${category.key}/${item.key}: all category prices`);
      }
      if (category.items.some(item => item.price_note)) assert.ok(category.items.every(item => item.price_note), `${key}/${category.key}: notes cover the full category`);
    }
  }
});

test("Maison Marais starter is a printed menu card made of preview-settable values only", () => {
  const preset = getStarterPreset("dining_aube_table_b");
  const page = getStarterPageSettings(preset) as Record<string, unknown>;
  const design = page.design as Record<string, unknown>;
  assert.equal(design.backgroundColor, "#F4EFE6");
  assert.equal(design.sidebarBackgroundColor, "#5E1A24");
  assert.equal(design.englishFont, "fahkwang");
  assert.equal(design.koreanFont, "pretendard");
  assert.equal(design.diningTextColorGroupsVersion, 3);
  assert.deepEqual((design.decorations as Record<string, { visible?: boolean }>).priceLeader, { visible: false });
  assert.equal(page.multi_page_cover_background_color, "#F4EFE6");
  assert.equal(page.cover_image_visible, false);
  assert.equal(page.multi_page_cover_background_opacity, 100);
  // Text-only card: every dish starts without an image; the native template defaults stay for saved menus.
  assert.ok(preset.pages.every(p => p.categories.every(c => c.items.every(i => i.image_url === null))));
  assert.equal(mergeTypographySettings("dining_aube_table_b").english_font_key, "cormorant-garamond");
});
