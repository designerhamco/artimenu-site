import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import MenuPreviewDeviceFrame from "../components/menu/MenuPreviewDeviceFrame";
import { catalogDesigns } from "./catalog-designs";

import {
  buildMenuPreviewUrl,
  buildTemplatePreviewUrl,
  DEFAULT_MENU_PREVIEW_DEVICE,
  getMenuPreviewFrame,
  getActualMenuPreviewDevice,
  MENU_PREVIEW_DEVICE_ORDER,
  MENU_PREVIEW_ORIENTATIONS,
  normalizeMenuPreviewDevice,
  normalizeMenuPreviewOrientation,
  normalizeMenuPreviewPaymentMode,
  shouldUseMenuPreviewDeviceFrame,
} from "./menu-preview-devices";

function renderFrame(element: ReturnType<typeof createElement>) {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, {value: {push() {}} as never}, element));
}
const previewFrameSource = readFileSync(
  new URL("../components/menu/MenuPreviewDeviceFrame.tsx", import.meta.url),
  "utf8",
);
const previewGuideSource = readFileSync(
  new URL("../components/menu/MenuPreviewGuide.tsx", import.meta.url),
  "utf8",
);
const displayTemplatePreviewSource = readFileSync(
  new URL("../app/templates/[templateKey]/preview/page.tsx", import.meta.url),
  "utf8",
);
const menuPreviewSource = readFileSync(
  new URL("../app/mypage/menus/[menuId]/preview/page.tsx", import.meta.url),
  "utf8",
);
const actualViewSource = readFileSync(new URL("../components/menu/PreviewActualView.tsx", import.meta.url), "utf8");
const fullscreenControlSource = readFileSync(
  new URL("../components/menu/PreviewFullscreenControl.tsx", import.meta.url),
  "utf8",
);
const displayTemplateSource = readFileSync(
  new URL("../components/menu-templates/DisplayMenuA.tsx", import.meta.url),
  "utf8",
);

test("Display preview opens at its real screen size without device frames", () => {
  assert.equal(shouldUseMenuPreviewDeviceFrame("display_menu_a"), false);
  assert.equal(shouldUseMenuPreviewDeviceFrame("cafe_design_a"), true);
  assert.equal(shouldUseMenuPreviewDeviceFrame("dining_aube_table_a"), true);
});

test("preview device normalization defaults to tablet and supports a display-only PC fallback", () => {
  assert.equal(DEFAULT_MENU_PREVIEW_DEVICE, "tablet");
  assert.equal(normalizeMenuPreviewDevice(undefined), "tablet");
  assert.equal(normalizeMenuPreviewDevice("wide-screen"), "tablet");
  assert.equal(normalizeMenuPreviewDevice(undefined, "pc"), "pc");
  assert.equal(normalizeMenuPreviewDevice("wide-screen", "pc"), "pc");
  assert.equal(normalizeMenuPreviewDevice("pc"), "pc");
  assert.equal(normalizeMenuPreviewDevice("tablet"), "tablet");
  assert.equal(normalizeMenuPreviewDevice("mobile"), "mobile");
});

test("preview selectors order tablet before PC and mobile while display previews keep a PC fallback", () => {
  assert.deepEqual(MENU_PREVIEW_DEVICE_ORDER, ["tablet", "pc", "mobile"]);
  assert.match(displayTemplatePreviewSource, /usesDevicePreviewFrame \? "tablet" : "pc"/);
  assert.match(menuPreviewSource, /usesDevicePreviewFrame \? "tablet" : "pc"/);
});

test("preview orientation defaults to landscape and accepts explicit portrait", () => {
  assert.deepEqual(Object.keys(MENU_PREVIEW_ORIENTATIONS), ["landscape", "portrait"]);
  assert.equal(normalizeMenuPreviewOrientation(undefined), "landscape");
  assert.equal(normalizeMenuPreviewOrientation("upside-down"), "landscape");
  assert.equal(normalizeMenuPreviewOrientation("portrait"), "portrait");
  assert.equal(normalizeMenuPreviewOrientation("landscape"), "landscape");
});

test("mobile payment preview defaults off and accepts explicit opt-in", () => {
  assert.equal(normalizeMenuPreviewPaymentMode(undefined), "off");
  assert.equal(normalizeMenuPreviewPaymentMode("on"), "on");
  assert.equal(normalizeMenuPreviewPaymentMode("enabled"), "off");
});

test("tablet landscape swaps the real iframe viewport dimensions", () => {
  assert.deepEqual(getMenuPreviewFrame("tablet", "portrait"), {
    label: "태블릿",
    width: 820,
    height: 1180,
  });
  assert.deepEqual(getMenuPreviewFrame("tablet", "landscape"), {
    label: "태블릿",
    width: 1180,
    height: 820,
  });
  assert.deepEqual(getMenuPreviewFrame("mobile", "landscape"), {
    label: "모바일",
    width: 390,
    height: 844,
  });
});

test("preview selector renders labeled PC, tablet, and mobile device icons", () => {
  const html = renderFrame(createElement(MenuPreviewDeviceFrame, {
    device: "pc",
    orientation: "landscape",
    menuId: "4f7be4a1-90db-4e1f-987d-e91385f0bf91",
    query: {},
  }));

  assert.match(html, /aria-label="미리보기 기기 선택"/);
  assert.match(html, /data-site-icon="computer-line"/);
  assert.match(html, /data-site-icon="tablet-line"/);
  assert.match(html, /data-site-icon="smartphone-line"/);
  assert.match(html, />PC</);
  assert.match(html, />태블릿</);
  assert.match(html, />모바일</);
  assert.ok(html.indexOf("태블릿") < html.indexOf(">PC<"));
  assert.ok(html.indexOf(">PC<") < html.indexOf("모바일"));
  assert.doesNotMatch(html, /메뉴판 목록/);
  assert.match(html, /실제 화면 보기/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /view=actual&amp;embedded=1/);
  assert.doesNotMatch(html, /1440 × 900/);
  assert.match(html, /기기 선택 도구 닫기/);
  assert.match(html, /aria-expanded="true"/);
  assert.doesNotMatch(html, /메뉴판 확대·축소/);
  assert.doesNotMatch(html, /data-preview-zoom-controls/);
  assert.match(html, /tabindex="0"/);
});

test("actual-screen entry stays available in all catalog and saved preview modes", () => {
  for (const device of MENU_PREVIEW_DEVICE_ORDER) {
    for (const props of [{ templateKey: "cafe_design_a" }, { menuId: "saved-menu", menuTemplateKey: "cafe_design_a" }]) {
      const html = renderFrame(createElement(MenuPreviewDeviceFrame, { ...props, device, orientation: "landscape", query: {} }));
      assert.ok(html.includes('data-preview-detached-link'));
    }
  }
});

test("scrollable tablet and mobile preview frames are keyboard focusable", () => {
  for (const device of ["tablet", "mobile"] as const) {
    const html = renderFrame(createElement(MenuPreviewDeviceFrame, {
      device,
      orientation: "landscape",
      menuId: "4f7be4a1-90db-4e1f-987d-e91385f0bf91",
      query: {},
    }));

    assert.match(html, /tabindex="0"/);
  }
});

test("catalog and saved previews expose the same common toolbar for each device", () => {
  for (const device of MENU_PREVIEW_DEVICE_ORDER) {
    const common = { device, orientation: "landscape" as const, query: {} };
    const labels = (html: string) => {
      const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
      assert.doesNotMatch(header, /수정하기|전체화면/);
      const deviceNav = header.match(/<nav aria-label="미리보기 기기 선택"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
      assert.match(deviceNav, /site-preview-control-group/);
      assert.equal(deviceNav.match(/<a\s/g)?.length, device === "tablet" ? 4 : 3);
      assert.equal(deviceNav.includes("data-preview-tablet-orientation-toggle"), device === "tablet");
      return [...header.matchAll(/<a([^>]*)>([\s\S]*?)<\/a>/g)].filter(([, attributes]) => !attributes.includes("data-preview-layout-mode")).map(([, attributes, inner]) =>
        attributes.match(/aria-label="([^"]*)"/)?.[1] ?? inner.replace(/<[^>]*>/g, "").trim());
    };
    const saved = labels(renderFrame(createElement(MenuPreviewDeviceFrame, { ...common, menuId: "saved-menu" })));
    const catalog = labels(renderFrame(createElement(MenuPreviewDeviceFrame, { ...common, templateKey: "cafe_design_a" })));
    assert.deepEqual(saved, catalog);
    assert.equal(saved.length, device === "tablet" ? 5 : 4);
  }
});

test("catalog Call, Order and layout experiments remain in the top toolbar independently of the options tab", () => {
  for (const device of MENU_PREVIEW_DEVICE_ORDER) for (const previewOptions of ["features", "design"]) {
    const html = renderFrame(createElement(MenuPreviewDeviceFrame, { device, orientation: "landscape", templateKey: "cafe_design_a", query: { previewOptions } }));
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    assert.match(header, /data-preview-call-toggle/);
    assert.match(header, /data-preview-order-toggle/);
    if (device === "mobile") assert.doesNotMatch(header, /data-preview-layout-mode/);
    else {
      assert.match(header, /data-preview-layout-mode="orderedBalancedFit"/);
      assert.match(header, /data-preview-layout-mode="orderedFit"/);
    }
    assert.doesNotMatch(html.replace(header, ""), /data-preview-call-toggle|data-preview-order-toggle|data-preview-layout-mode/);
  }
});

test("preview workspaces do not launch the actual-screen zoom guide", () => {
  for (const source of [previewFrameSource, displayTemplatePreviewSource, menuPreviewSource]) assert.doesNotMatch(source, /<MenuPreviewGuide/);
  assert.match(fullscreenControlSource, /<BrowserZoomGuide/);
  assert.match(fullscreenControlSource, /브라우저 오른쪽 상단의 더보기/);
  assert.match(fullscreenControlSource, /setGuideOpen\(false\)/);
  assert.match(fullscreenControlSource, /if \(isFullscreen\) return displayHint/);
});

test("browser guide uses a filled round profile and restores the address pill without guest text", () => {
  assert.doesNotMatch(previewGuideSource, /UserRound/);
  assert.match(previewGuideSource, /data-preview-guide-profile=""/);
  assert.match(previewGuideSource, /data-preview-guide-profile-icon=""/);
  assert.match(previewGuideSource, /rounded-full bg-zinc-300/);
  assert.match(previewGuideSource, /className="h-5 w-5 text-zinc-100"/);
  assert.doesNotMatch(previewGuideSource, /bg-gradient-to-b from-zinc-400 to-zinc-500/);
  assert.match(previewGuideSource, /text-zinc-100/);
  assert.match(previewGuideSource, /<circle[^>]*fill="currentColor"/);
  assert.match(previewGuideSource, /<path[^>]*fill="currentColor"/);
  assert.match(previewGuideSource, /h-8 min-w-0 flex-1 rounded-full/);
  assert.doesNotMatch(previewGuideSource, /게스트/);
});

test("Display preview preserves its bottom-edge pagination independently of the mobile entry notice", () => {
  assert.doesNotMatch(displayTemplatePreviewSource, /<MenuPreviewGuide/);
  assert.match(displayTemplateSource, /clientY >= window\.innerHeight \* 0\.82/);
  assert.match(displayTemplateSource, /data-display-preview-pagination=""/);
  assert.match(displayTemplateSource, /onPointerLeave=\{displayControls\.leave\}/);
});

test("device selector is open by default and collapses upward into a compact handle", () => {
  assert.match(previewFrameSource, /useState\(true\)/);
  assert.doesNotMatch(previewFrameSource, /onMouseEnter=/);
  assert.doesNotMatch(previewFrameSource, /onMouseLeave=/);
  assert.match(previewFrameSource, /data-preview-device-toolbar=""/);
  assert.match(previewFrameSource, /data-preview-device-toolbar-content=""/);
  assert.match(previewFrameSource, /pointer-events-none opacity-0/);
  assert.match(previewFrameSource, /tabIndex=\{showToolbar \? undefined : -1\}/);
  assert.match(previewFrameSource, /width: showToolbar \? "100%" : "5rem"/);
  assert.match(previewFrameSource, /translateY\(calc\(-100% \+ 1\.75rem\)\)/);
  assert.match(previewFrameSource, /transition-\[width,transform\] duration-300 ease-out/);
  const deviceIconSource = readFileSync(new URL("../components/menu/PreviewDeviceIcon.tsx", import.meta.url), "utf8");
  assert.match(previewFrameSource, /<PreviewOrientationIcon \/>/);
  assert.match(deviceIconSource, /<svg[\s\S]*viewBox="0 0 383\.39 383\.38"/);
  assert.match(deviceIconSource, /preserveAspectRatio="xMidYMid meet"/);
  assert.match(deviceIconSource, /fill="currentColor"/);
  assert.match(deviceIconSource, /M168\.78,354\.99/);
  assert.match(previewFrameSource, /data-preview-tablet-orientation-toggle=""/);
  assert.match(previewFrameSource, /orientation === "landscape" \? "portrait" : "landscape"/);
  assert.match(previewFrameSource, /태블릿을 \$\{MENU_PREVIEW_ORIENTATIONS\[nextTabletOrientation\]\}로 회전/);
  assert.doesNotMatch(previewFrameSource, /태블릿 방향 선택/);
  assert.match(previewFrameSource, /flex w-full items-center gap-1\.5 pl-1/);
  // 2026-12-06 sheet ⑪: a white bar fixed to the top edge (bottom line in the module CSS), no floating shadow.
  assert.match(previewFrameSource, /overflow-hidden bg-white text-black/);
  assert.doesNotMatch(previewFrameSource, /shadow-\[0_8px_24px/);
  assert.doesNotMatch(previewFrameSource, /bg-zinc-950\/90|rounded-2xl border border-white/);
  assert.doesNotMatch(previewFrameSource, /flex w-full flex-col items-center/);
  assert.doesNotMatch(previewFrameSource, /backdrop-blur-xl/);
  assert.doesNotMatch(previewFrameSource, /border-l border-white\/20 pl-2/);
  assert.match(actualViewSource, /data-preview-detached-link=""/);
  assert.match(actualViewSource, /target="_blank"/);
  assert.match(actualViewSource, /rel="noopener noreferrer"/);
  assert.match(previewFrameSource, /<PreviewActualView href=\{detachedUrl\}/);
  assert.match(previewFrameSource, /className="h-full w-full border-0 bg-white"/);
  assert.doesNotMatch(previewFrameSource, /PreviewFullscreenControl|data-preview-edit-link|수정하기/);
  assert.doesNotMatch(previewFrameSource, /data-preview-zoom-controls/);
  assert.doesNotMatch(previewFrameSource, /PREVIEW_ZOOM_STORAGE_PREFIX/);
});

test("framed preview URLs preserve only supported preview parameters", () => {
  assert.equal(
    buildMenuPreviewUrl(
      "menu / 한글",
      { lang: "en", page: "2", debugCafeA: "1" },
      { device: "mobile" },
    ),
    "/mypage/menus/menu%20%2F%20%ED%95%9C%EA%B8%80/preview?lang=en&page=2&debugCafeA=1&device=mobile",
  );
});

test("actual previews avoid recursive framing while preserving the return device", () => {
  assert.equal(
    buildMenuPreviewUrl("menu-a", { lang: "ko" }, { actual: true, embedded: true, device: "mobile" }),
    "/mypage/menus/menu-a/preview?lang=ko&device=mobile&view=actual&embedded=1",
  );
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { actual: true }),
    "/mypage/menus/menu-a/preview?view=actual",
  );
});

test("preview URLs preserve landscape only for tablet frames", () => {
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { device: "tablet", orientation: "landscape" }),
    "/mypage/menus/menu-a/preview?device=tablet&orientation=landscape",
  );
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { device: "mobile", orientation: "landscape" }),
    "/mypage/menus/menu-a/preview?device=mobile",
  );
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { device: "tablet", orientation: "portrait" }),
    "/mypage/menus/menu-a/preview?device=tablet&orientation=portrait",
  );
});

test("customer preview URLs ignore legacy PG experiments", () => {
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { device: "mobile", paymentMode: "on" }),
    "/mypage/menus/menu-a/preview?device=mobile",
  );
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { device: "mobile", paymentMode: "off" }),
    "/mypage/menus/menu-a/preview?device=mobile",
  );
  assert.equal(
    buildMenuPreviewUrl("menu-a", {}, { device: "pc", paymentMode: "on" }),
    "/mypage/menus/menu-a/preview?device=pc",
  );
});

test("template previews open in device frames without carrying recursive frame parameters", () => {
  assert.equal(
    buildTemplatePreviewUrl(
      "cafe_sunday_line_a",
      { lang: "en", copyQa: "long", device: "mobile", view: "actual" },
      { device: "tablet", orientation: "portrait" },
    ),
    "/templates/cafe_sunday_roasters_a/preview?copyQa=long&lang=en&device=tablet&orientation=portrait",
  );
  assert.equal(
    buildTemplatePreviewUrl("dining_aube_table_a", {}, { device: "pc", actual: true, embedded: true }),
    "/templates/dining_aube_table_a/preview?device=pc&view=actual&embedded=1",
  );
});


test("actual-screen links infer the current viewport and strip saved interactive experiments", () => {
  for (const device of MENU_PREVIEW_DEVICE_ORDER) {
    const html = renderFrame(createElement(MenuPreviewDeviceFrame, {
      device, orientation: "portrait", menuId: "menu-a",
      query: { lang: "en", page: "2", callPreview: "on" },
    }));
    const link = html.match(/<a[^>]*data-preview-detached-link=""[^>]*>/)?.[0] ?? "";
    const href = link.match(/href="([^"]*)"/)?.[1].replaceAll("&amp;", "&");
    assert.equal(href, `/mypage/menus/menu-a/preview?lang=en&page=2&view=actual&embedded=1&detached=1`);
    assert.match(html, new RegExp(`src="[^\"]*device=${device}`));
    const starterUrl = buildTemplatePreviewUrl("fast_food_loop_bagel_a", {
      device, orientation: "portrait", lang: "en", callPreview: "on",
    }, { actual: true, embedded: true });
    assert.doesNotMatch(starterUrl, /[?&](device|orientation)=/);
    assert.match(starterUrl, /callPreview=on/);
  }
  assert.equal(getActualMenuPreviewDevice(undefined), undefined);
  assert.equal(getActualMenuPreviewDevice("unknown"), undefined);
  for (const device of MENU_PREVIEW_DEVICE_ORDER) assert.equal(getActualMenuPreviewDevice(device), device);
});

test("detached actual previews expose a user-triggered fullscreen control", () => {
  assert.match(fullscreenControlSource, /document\.documentElement\.requestFullscreen\(\)/);
  assert.match(fullscreenControlSource, /event\.key === "Escape" && document\.fullscreenElement/);
  assert.match(fullscreenControlSource, /data-preview-fullscreen-control=""/);
  assert.match(displayTemplatePreviewSource, /isDetachedView \? <PreviewFullscreenControl displayGuide=\{isDisplayMenuTemplate\(templateKey\)\} \/> : null/);
  assert.match(menuPreviewSource, /isDetachedView \? <PreviewFullscreenControl \/> : null/);
  assert.match(buildTemplatePreviewUrl("cafe_design_a", {}, { actual: true, embedded: true, detached: true }), /view=actual&embedded=1&detached=1$/);
});

test("layout comparisons survive device, feature and detached preview changes", () => {
  for (const device of ["pc", "tablet", "mobile"] as const) {
    for (const build of [() => buildTemplatePreviewUrl("cafe_real_matcha_paged_test", {layoutMode: "orderedFit", pageTest: "widgets", callPreview: "on"}, {device, actual: true, embedded: true, orderPreview: true})]) {
      const params = new URL(build(), "https://example.com").searchParams;
      assert.equal(params.get("layoutMode"), "orderedFit");
      assert.equal(params.get("orderPreview"), "on");
      assert.equal(params.get("callPreview"), "on");
    }
  }
  assert.match(buildTemplatePreviewUrl("cafe_real_matcha_paged_test", {layoutMode: "orderedFit"}, {layoutMode: "orderedBalancedFit"}), /layoutMode=orderedBalancedFit/);
});


test("every Basic and Dining design rotates both catalog and saved tablet previews", () => {
  for (const design of catalogDesigns.filter(design => design.service !== "display")) {
    for (const orientation of ["landscape", "portrait"] as const) {
      for (const element of [
        createElement(MenuPreviewDeviceFrame, { templateKey: design.templateKey, device: "tablet", orientation, query: design.kind === "standard" ? { design: design.id } : {} }),
        createElement(MenuPreviewDeviceFrame, { menuId: "saved-menu", menuTemplateKey: design.templateKey, menuDesignId: design.id, device: "tablet", orientation, query: {} }),
      ]) {
        const html = renderFrame(element);
        assert.match(html, /data-preview-tablet-orientation-toggle/, design.id);
        assert.match(html, new RegExp(`orientation=${orientation}`), design.id);
        assert.match(html, new RegExp(`aria-label="태블릿을 ${orientation === "landscape" ? "세로" : "가로"}로 회전"`), design.id);
      }
    }
  }
});


test("actual view opens a normal browser tab with a dismissible guide hidden during fullscreen", () => {
  assert.match(actualViewSource, /target="_blank"/);
  assert.doesNotMatch(actualViewSource, /requestFullscreen|onClick|<dialog|실제 화면 닫기/);
  assert.match(fullscreenControlSource, /전체화면 보기/);
  assert.match(fullscreenControlSource, /ESC/);
  assert.match(fullscreenControlSource, /href="\/guides"/);
  assert.doesNotMatch(fullscreenControlSource, /Minimize2|>전체화면 종료</);
  assert.match(fullscreenControlSource, />닫기</);
});


test("catalog and saved preview collapse arrows stay bare in both states without losing shared centered targets", () => {
  for (const props of [
    {templateKey: "cafe_design_a", query: {}},
    {menuId: "4f7be4a1-90db-4e1f-987d-e91385f0bf91", query: {}},
  ]) {
    const html = renderFrame(createElement(MenuPreviewDeviceFrame, {device: "tablet", orientation: "landscape", ...props}));
    assert.match(html, /aria-expanded="true" aria-label="기기 선택 도구 닫기" class="site-icon-control site-preview-control site-preview-toolbar-toggle" data-icon-appearance="bare"/);
  }
  const css = readFileSync(new URL("../styles/ui-system.css", import.meta.url), "utf8");
  assert.match(css, /\.site-preview-control\.site-preview-toolbar-toggle \{[^}]*top: 50%;[^}]*transform: translateY\(-50%\);/);
  assert.match(css, /\.site-preview-toolbar-toggle\[aria-expanded="false"\] \{[^}]*width: 3rem; height: 1.75rem; min-height: 1.75rem;/);
  assert.match(css, /@media \(max-width: 767px\) \{ \[data-preview-device-toolbar\] \{ --ui-preview-control-height: var\(--ui-control-height-header\);/);
  assert.doesNotMatch(previewFrameSource, /right-2 top-2|site-icon-control absolute/);
  const togglePaint = css.match(/\.site-preview-control\.site-preview-toolbar-toggle \{([^}]+)\}/)![1];
  assert.match(togglePaint, /border: 0; background: transparent; box-shadow: none;/);
  assert.doesNotMatch(css, /\.site-preview-toolbar-toggle:(?:hover|active)[^{]*\{[^}]*background:/);
  const barePaint = css.slice(css.indexOf("/* Bare is a paint choice"));
  assert.match(barePaint, /:is\(\.site-icon-control, \.site-button\.site-button-icon\):not\(\[data-icon-appearance="framed"\]\):is\(:hover, :active/);
  assert.match(barePaint, /background: transparent !important;/);
});

// The actual preview remains manual; only public signage may rotate itself.
test("display actual previews keep manual bottom navigation and a dedicated onboarding layer", () => {
  assert.doesNotMatch(displayTemplateSource, /isPlaybackPreview/);
  // 2026-12-07: public displays no longer rotate; they show the same manual controls as the preview.
  assert.match(displayTemplateSource, /const showPreviewSelector = displayPages\.length > 1;/);
  assert.doesNotMatch(displayTemplateSource, /setInterval\(\(\) => \{\s*setSelectedPageId/);
  assert.match(displayTemplateSource, /<MenuViewerPagination/);
  assert.match(fullscreenControlSource, /!guideOpen \|\| isFullscreen/);
  const hint = readFileSync(new URL("../components/menu/DisplayBottomControlsGuide.tsx", import.meta.url), "utf8");
  assert.match(hint, /showModal\(\)/);
  assert.match(hint, /페이지 이동과 언어 메뉴/);
  assert.match(hint, /onCancel/);
  const css = readFileSync(new URL("../components/menu/DisplayBottomControlsGuide.module.css", import.meta.url), "utf8");
  assert.match(css, /prefers-reduced-motion: reduce/);
});
