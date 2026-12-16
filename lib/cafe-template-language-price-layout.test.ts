import { readCafeTemplateSource } from "./test-helpers/cafe-template-source";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const templateSource = readCafeTemplateSource();
const globalStylesSource = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const balancedLayoutSource = readFileSync(
  new URL("../components/menu-templates/cafe-a-balanced-layout.ts", import.meta.url),
  "utf8",
);
const languageSwitcherSource = readFileSync(
  new URL("../components/menu-templates/shared/MenuLanguageSwitcher.tsx", import.meta.url),
  "utf8",
);
const onePageCallControlsSource = readFileSync(
  new URL("../components/menu-templates/one-page/OnePageCallControls.tsx", import.meta.url),
  "utf8",
);
const typographySettingsSource = readFileSync(
  new URL("../components/mypage/menu-editor/TypographySettingsForm.tsx", import.meta.url),
  "utf8",
);

test("원페이지 템플릿의 핵심 타이포그래피와 간격은 화면 크기에 따라 유동적으로 조절된다", () => {
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography \{[\s\S]*--cafe-a-category-title-size: clamp\([^;]*cqw[^;]*\);[\s\S]*--cafe-a-menu-title-size: clamp\([^;]*cqw[^;]*\);[\s\S]*container-type: inline-size;/,
  );
  assert.match(
    globalStylesSource,
    /--board-padding: clamp\(2rem, 4\.2vmin, 4\.25rem\);/,
  );
  assert.match(
    globalStylesSource,
    /--sunday-line-column-gap: clamp\(1\.75rem, 3vw, 3\.5rem\);/,
  );
  assert.match(
    globalStylesSource,
    /--round-focus-mobile-inset: clamp\(1\.75rem, 5vw, 6rem\);/,
  );
  assert.match(
    globalStylesSource,
    /--mocha-mobile-section-rhythm: clamp\(1\.25rem, 5\.8vw, 1\.75rem\);/,
  );
  assert.doesNotMatch(
    globalStylesSource,
    /--mocha-mobile-(?:section-rhythm|category-header-item-gap|item-divider-(?:above|below)-gap):\s*[\d.]+px;/,
  );
  assert.match(globalStylesSource, /--cafe-a-category-title-size: clamp\(1\.26rem,[^;]*cqw[^;]*1\.56rem\);/);
  assert.match(globalStylesSource, /--cafe-a-linked-supporting-copy-base-size:[^;]*vmin/);
  assert.doesNotMatch(globalStylesSource, /--cafe-a-category-title-size:\s*[\d.]+px;/);
});

test("원페이지 내부 페이지명은 디자인 문구로 임의 노출하지 않는다", () => {
  assert.doesNotMatch(templateSource, /showPageTitles/);
  assert.doesNotMatch(templateSource, /pageGroup\.page\.title/);
});

test("Rosy Orange는 내용 열 수에 따라 중앙 레일을 동적으로 배치한다", () => {
  assert.match(templateSource, /columns=\{isRoundFocus \? renderFitState\.columns : 2\}/);
  assert.doesNotMatch(templateSource, /isRoundFocus\s*\? \[2\]/);
  assert.match(
    globalStylesSource,
    /round_focus"\] \.cafe-a-desktop-fit-board\[data-fit-columns="2"\][\s\S]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);[\s\S]*\.cafe-a-fixed-rail \{[\s\S]*grid-column: 2;/,
  );
  assert.match(
    globalStylesSource,
    /round_focus"\] \.cafe-a-desktop-fit-board\[data-fit-columns="3"\][\s\S]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);[\s\S]*\.cafe-a-fixed-rail \{[\s\S]*grid-column: 2;/,
  );
  assert.match(
    globalStylesSource,
    /round_focus"\] \.cafe-a-desktop-fit-board\[data-fit-columns="4"\][\s\S]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);[\s\S]*\.cafe-a-fixed-rail \{[\s\S]*grid-column: 3;/,
  );
  assert.match(balancedLayoutSource, /Number\.isFinite\(safeColumns\) \? Math\.max\(1, Math\.floor\(safeColumns\)\) : 1/);
});

test("Rosy Orange는 보조언어를 숨기고 제목 위계를 보장한다", () => {
  assert.match(globalStylesSource, /round_focus"\] \.cafe-a-menu-meta \{\s*display: none !important;/);
  assert.doesNotMatch(globalStylesSource, /round_focus[\s\S]{0,220}\.cafe-a-menu-copy[\s\S]{0,220}display:\s*flex/);
  assert.match(globalStylesSource, /round_focus"\] \.cafe-a-menu-item-image-slot \{\s*border-radius: 0;/);
  assert.match(
    globalStylesSource,
    /round_focus"\] :is\([\s\S]*\.cafe-a-category-title[\s\S]*\) \{\s*color: var\(--menu-role-category-color, #a42e2e\);/,
  );
  assert.match(
    globalStylesSource,
    /round_focus"\] :is\([\s\S]*\.cafe-a-fixed-rail,[\s\S]*header[\s\S]*\) \.cafe-a-store-title \{\s*color: #a42e2e;/,
  );
  assert.match(
    globalStylesSource,
    /round_focus"\] \.cafe-a-balanced-menu-grid \.cafe-a-category-title \{[\s\S]*calc\(var\(--cafe-a-linked-item-name-size\)[\s\S]*1\.5\)/,
  );
});

test("원페이지 언어 UI는 실제 가게명과 카테고리명 색상을 공통으로 따른다", () => {
  assert.match(
    templateSource,
    /tone=\{isMochaForestSkin\(data\.templateSkin\) \? "inverse" : "default"\}/,
  );
  assert.match(languageSwitcherSource, /tone\?: "default" \| "inverse";/);
  assert.match(
    languageSwitcherSource,
    /tone === "inverse"[\s\S]*"text-\[#F4EDDC\] hover:bg-\[#F4EDDC\]\/10 focus-visible:ring-\[#F4EDDC\]\/40"/,
  );
  assert.match(languageSwitcherSource, /data-language-menu-surface=""/);
  assert.match(languageSwitcherSource, /data-language-menu-item=""/);
  assert.match(
    globalStylesSource,
    /\[data-template-language-control\] button[\s\S]*color: var\(--cafe-a-language-trigger-ink, var\(--menu-role-brand-color, #191c1b\)\) !important;/,
  );
  assert.match(globalStylesSource, /\[data-language-menu-surface\] \[data-language-menu-item\][\s\S]*var\(--cafe-a-language-menu-ink, var\(--menu-role-category-color, #191c1b\)\)/);
  assert.match(onePageCallControlsSource, /--cafe-a-language-trigger-ink", brandColor/);
  assert.match(onePageCallControlsSource, /--cafe-a-language-menu-ink", categoryColor/);
  assert.doesNotMatch(globalStylesSource, /--cafe-a-language-menu-ink: var\(--mocha-forest-brown/);
});

test("모카 포레스트 모바일은 데스크톱과 같은 베이지·와인 역할 색상을 사용한다", () => {
  assert.match(globalStylesSource, /--mocha-panel-primary: #eceab7;[\s\S]*background: var\(--mocha-forest-ivory, #792839\);/);
  assert.match(
    globalStylesSource,
    /@media \(max-width: 1023px\)[\s\S]*\.cafe-a-fit-menu-grid :is\([\s\S]*\.cafe-a-category-title,[\s\S]*\.cafe-a-menu-title,[\s\S]*\.cafe-a-menu-price,[\s\S]*color: var\(--mocha-panel-primary\);/,
  );
  assert.match(
    globalStylesSource,
    /@media \(max-width: 1023px\)[\s\S]*\.cafe-a-fit-menu-grid :is\([\s\S]*\.cafe-a-menu-description,[\s\S]*\.cafe-a-description-text,[\s\S]*color: var\(--mocha-panel-supporting\);/,
  );
});

test("하단 언어 선택 UI는 목록을 위로 열어 화면 밖 잘림을 막는다", () => {
  assert.match(templateSource, /data-cafe-a-sunday-language-dock=""[\s\S]*menuPlacement="top"/);
  assert.match(
    templateSource,
    /className="cafe-a-round-focus-language-control"[\s\S]*menuPlacement="top"[\s\S]*menuAlign="left"/,
  );
});

test("원페이지 모바일 언어 UI는 모든 스킨에서 제목과 분리된 상단 행을 사용한다", () => {
  assert.match(templateSource, /data-cafe-a-mobile-language-row=""/);
  assert.match(templateSource, /data-cafe-a-mobile-language-row=""[\s\S]*data-cafe-a-store-description=""/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-mobile-language-row \{[\s\S]*justify-content: flex-end;[\s\S]*width: 100%;/,
  );
});

test("오브 커피는 설명 아래, 모카 포레스트는 가게명 위에 PC·태블릿 언어 UI를 둔다", () => {
  assert.match(
    templateSource,
    /!isCenterColumn && !isAubeCoffee[\s\S]*data-cafe-a-rail-language-row=""[\s\S]*<CafeLanguageHoverControl data=\{data\} \/>[\s\S]*<StoreIdentity/,
  );
  assert.match(
    templateSource,
    /!isCenterColumn && isAubeCoffee[\s\S]*cafe-a-rail-language-row-after-description[\s\S]*justify-start[\s\S]*<CafeLanguageHoverControl data=\{data\} menuAlign="left"/,
  );
});

test("재고 마감 카운트다운은 레이아웃이 흔들리지 않는 디지털 타이머를 사용한다", () => {
  assert.match(templateSource, /formatTimeSaleDigitalCountdownLabel\(activeEndsAtMs, nowMs\)/);
  assert.match(templateSource, /data-cafe-a-time-sale-digital-timer=/);
  assert.match(templateSource, /role=\{isDigitalCountdown \? "timer" : undefined\}/);
  assert.match(globalStylesSource, /\.cafe-a-time-sale-digital-value \{[\s\S]*font-variant-numeric: tabular-nums;[\s\S]*inline-size: 8ch;/);
});

test("구형 태블릿 배율은 제외 엔진에 남고 원페이지는 공통 fit 계약으로 차단한다", () => {
  assert.match(templateSource, /TABLET_LANDSCAPE_MAX_FIT_FONT_SCALE = 1\.34/);
  assert.match(templateSource, /getTemplateFitFontCandidates\(FIT_FONT_SCALE_CANDIDATES\)/);
  assert.match(templateSource, /getPreviewFitFontScaleCandidates\(candidates, data\.previewDevice === "tablet"\)/);
  assert.match(templateSource, /data-preview-device=\{data\.previewDevice\}/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\)\[data-preview-device="tablet"\] \{[\s\S]*--cafe-a-device-type-scale: 1\.12;/,
  );
  assert.match(
    globalStylesSource,
    /data-cafe-a-adaptive-fit="true"\] \{[\s\S]*--cafe-a-device-type-scale: 1 !important;/,
  );
  assert.match(
    globalStylesSource,
    /@media \(min-width: 1024px\) \{[\s\S]*\.cafe-a-typography\[data-preview-device="tablet"\][\s\S]*--cafe-a-shell-category-title-boost: 1\.1;[\s\S]*--cafe-a-shell-menu-copy-boost: 0\.9;/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\]\[data-cafe-a-skin="sunday_line"\] \{[\s\S]*--cafe-a-store-title-device-scale: 0\.94;/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\]\[data-cafe-a-skin="round_focus"\] \{[\s\S]*--cafe-a-device-type-scale: 1\.04;/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\]\[data-cafe-a-skin="round_focus"\] \{[\s\S]*--cafe-a-shell-category-title-boost: 1\.18;[\s\S]*--cafe-a-shell-menu-copy-boost: 1\.08;/,
  );
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="round_focus"\] \.cafe-a-menu-item-align-center :is\([\s\S]*\.cafe-a-menu-copy,[\s\S]*\.cafe-a-price-area[\s\S]*\) \{\s*align-self: start;/,
  );
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="round_focus"\] \{[\s\S]*--cafe-a-shell-category-title-boost: 1\.18;[\s\S]*--cafe-a-shell-menu-copy-boost: 1\.04;/,
  );
  assert.match(globalStylesSource, /--round-focus-brand-boost: 1\.1;/);
  assert.match(
    globalStylesSource,
    /--round-focus-panel-bg: linear-gradient\([\s\S]*#f5ebce 0%,[\s\S]*#fcc36e 50%,[\s\S]*#c43e34 100%[\s\S]*\);/,
  );
  assert.match(
    globalStylesSource,
    /round_focus"\]:is\(\[data-preview-device="pc"\], :not\(\[data-preview-device\]\)\) \{\s*--cafe-a-device-type-scale: 1\.06;/,
  );
  assert.match(
    globalStylesSource,
    /cafe-a-round-focus-mobile-notices \{[\s\S]*padding-bottom: clamp\(28px, 7vw, 44px\);[\s\S]*padding-top: clamp\(24px, 6vw, 36px\);/,
  );
  assert.match(globalStylesSource, /\.cafe-a-store-title \{[\s\S]*var\(--cafe-a-store-title-device-scale, 1\)/);
  assert.match(globalStylesSource, /\.cafe-a-topline-title \{[\s\S]*var\(--cafe-a-store-title-device-scale, 1\)/);
});

test("모카 포레스트의 구형 장치 배율은 원페이지 공통 fit 계약보다 우선하지 않는다", () => {
  assert.match(
    globalStylesSource,
    /data-template-key="cafe_mocha_forest_a"\]\[data-cafe-a-skin="mocha_forest"\]:not\(\[data-preview-device="tablet"\]\) \{[\s\S]*--cafe-a-device-type-scale: 1\.04;/,
  );
  assert.match(
    globalStylesSource,
    /data-cafe-a-adaptive-fit="true"\] \{[\s\S]*--cafe-a-device-type-scale: 1 !important;/,
  );
  assert.match(
    globalStylesSource,
    /data-template-key="cafe_mocha_forest_a"\]\[data-cafe-a-skin="mocha_forest"\]\[data-preview-device="tablet"\] \{[\s\S]*--cafe-a-mocha-tablet-product-text-scale: 0\.97;/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] \.cafe-a-menu-title \{[^}]*var\(--cafe-a-mocha-tablet-product-text-scale\)[^}]*var\(--fit-menu-wrap-scale, 1\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] \.cafe-a-featured-title \{[^}]*var\(--cafe-a-mocha-tablet-product-text-scale\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] \.cafe-a-menu-meta \{[\s\S]*var\(--cafe-a-mocha-tablet-product-text-scale\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] :is\(\.cafe-a-menu-description, \.cafe-a-time-sale-time-text\) \{[^}]*var\(--cafe-a-mocha-tablet-product-text-scale\)[^}]*var\(--fit-menu-wrap-scale, 1\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] \.cafe-a-cover-hero \.cafe-a-featured-description \{[^}]*var\(--cafe-a-mocha-tablet-product-text-scale\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] \.cafe-a-menu-price \{[^}]*var\(--cafe-a-mocha-tablet-product-text-scale\)[^}]*var\(--fit-menu-wrap-scale, 1\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] \.cafe-a-featured-price \{[^}]*var\(--cafe-a-mocha-tablet-product-text-scale\)/,
  );
  assert.match(
    globalStylesSource,
    /data-preview-device="tablet"\] :is\([\s\S]*\.cafe-a-menu-chip,[\s\S]*\.cafe-a-price-label[\s\S]*var\(--cafe-a-mocha-tablet-product-text-scale\)/,
  );
});

test("모카 포레스트 태블릿에서만 상품명 칩이 밀릴 때 긴 단일 가격 옵션을 세로로 배치한다", () => {
  assert.match(templateSource, /function useAdaptiveTabletPriceOptionLayout\(/);
  assert.match(templateSource, /previewDevice === "tablet"/);
  assert.match(templateSource, /querySelectorAll<HTMLElement>\("\.cafe-a-menu-badge"\)/);
  assert.match(templateSource, /badgeRect\.top >= titleRect\.bottom \+ 0\.5/);
  assert.match(
    templateSource,
    /templateKey === "cafe_mocha_forest_a" &&\s*!usesPriceColumns &&\s*priceTokens\.length === 1 &&\s*Boolean\(priceTokens\[0\]\?\.label\.trim\(\)\)/,
  );
  assert.match(templateSource, /data-cafe-a-tablet-price-layout=\{stackPriceOption \? "stacked" : undefined\}/);
  assert.match(
    globalStylesSource,
    /data-cafe-a-tablet-price-layout="stacked"\] \.cafe-a-price-pair \{[\s\S]*align-items: flex-end;[\s\S]*flex-direction: column;/,
  );
});

test("대표 영역은 모든 기기에서 대응 메뉴 역할과 같은 크기를 따른다", () => {
  assert.match(globalStylesSource, /--cafe-a-linked-item-name-size:/);
  assert.match(globalStylesSource, /\.cafe-a-typography:not\(\.brew-chapter-template\) \{[\s\S]*--cafe-a-featured-role-scale: 1;/);
  assert.doesNotMatch(globalStylesSource, /--cafe-a-featured-role-scale: 1\.25;/);
  assert.match(globalStylesSource, /\.cafe-a-cover-hero \.cafe-a-featured-title \{[\s\S]*font-size: calc\(var\(--cafe-a-linked-item-name-size\) \* var\(--cafe-a-featured-role-scale\) \* var\(--cafe-a-device-type-scale\)\);/);
  assert.match(globalStylesSource, /\.cafe-a-menu-title, \.cafe-a-featured-title\) \{[\s\S]*font-size: calc\(var\(--cafe-a-linked-item-name-size\) \* var\(--cafe-a-device-type-scale\)\);/);
  assert.doesNotMatch(globalStylesSource, /--featured-title-ratio:/);
});

test("원페이지 보조언어명은 공통 보조서체를 유지하면서 조금 더 굵게 표시한다", () => {
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography \.cafe-a-menu-meta \{[\s\S]*font-family: var\(--menu-role-supporting-font-family, inherit\);[\s\S]*font-weight: 600;/,
  );
});

test("원페이지 템플릿의 상품·대표·안내 텍스트는 역할별 단일 타이포그래피 계약을 사용한다", () => {
  assert.match(globalStylesSource, /--cafe-a-linked-supporting-copy-size:/);
  assert.match(globalStylesSource, /--cafe-a-linked-price-size:/);
  assert.match(globalStylesSource, /\.cafe-a-menu-price-size-default \{[\s\S]*--cafe-a-menu-price-size:[^;]*vmin/);
  assert.doesNotMatch(globalStylesSource, /\.cafe-a-menu-price-size-(?:spacious|default|compact|ultra-compact) \{[^}]*--cafe-a-menu-price-size:[^;]*cqw/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) :is\(\.cafe-a-menu-title, \.cafe-a-featured-title\) \{[^}]*line-height: 1\.375;/,
  );
  assert.match(globalStylesSource, /\.cafe-a-cover-hero \.cafe-a-featured-title \{[\s\S]*var\(--cafe-a-featured-role-scale\)/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) \.cafe-a-menu-description \{[^}]*font-size: calc\(var\(--cafe-a-linked-supporting-copy-size\) \* var\(--cafe-a-device-type-scale\) \* var\(--fit-menu-wrap-scale, 1\)\);[^}]*line-height: 1\.45;/,
  );
  assert.match(globalStylesSource, /\.cafe-a-cover-hero \.cafe-a-featured-description \{[\s\S]*var\(--cafe-a-featured-role-scale\)/);
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="mocha_forest"\]\) \.cafe-a-cover-hero \.cafe-a-featured-description \{[\s\S]*var\(--cafe-a-sunday-supporting-ratio\)/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) :is\(\.cafe-a-menu-price, \.cafe-a-featured-price\) \{[^}]*font-weight: var\(--menu-role-price-font-weight, 700\);/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) :is\(\.cafe-a-menu-badge, \.cafe-a-featured-badge\) \{[\s\S]*font-size: calc\(var\(--cafe-a-linked-item-name-size\)[^;]*0\.62\);/,
  );
  assert.match(globalStylesSource, /\.cafe-a-cover-hero \.cafe-a-featured-price \{[\s\S]*var\(--cafe-a-featured-role-scale\)/);
  assert.match(globalStylesSource, /\.cafe-a-cover-hero \.cafe-a-featured-badge \{[\s\S]*font-size: calc\(var\(--cafe-a-linked-item-name-size\)[^;]*0\.62\);/);
  assert.match(templateSource, /function getMenuPriceSizeClassName\(density: MenuLayoutDensity\)/);
  assert.match(templateSource, /cafe-a-featured-price \$\{getMenuPriceSizeClassName\(density\)\}/);
  assert.match(templateSource, /data-cafe-a-menu-description=""/);
  assert.match(templateSource, /data-cafe-a-category-description=""/);
  assert.match(templateSource, /data-cafe-a-menu-badge=""/);
  assert.match(templateSource, /data-cafe-a-featured-badge=""/);
  assert.match(templateSource, /<Badge[^>]*className=\{titleClassName\}/);
  assert.match(templateSource, /<HeroOverlayBadge[^>]*className=\{getMenuTitleSizeClassName\(density\)\}/);
  assert.doesNotMatch(globalStylesSource, /--featured-price-ratio:/);
});

test("원페이지 템플릿 옵션명은 가격 열 중앙에, 가격은 오른쪽 끝선에 맞춘다", () => {
  assert.match(
    globalStylesSource,
    /\.cafe-a-menu-price \{[\s\S]*font-variant-numeric: tabular-nums;/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-price-column-heading \{[\s\S]*justify-self: end;[\s\S]*position: relative;[\s\S]*text-align: center;[\s\S]*width: max-content;/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-price-column-header,[\s\S]*\.cafe-a-price-columns-grid \{[\s\S]*grid-template-columns: repeat\(var\(--cafe-a-price-column-count\), max-content\);/,
  );
  assert.match(globalStylesSource, /--cafe-a-price-column-gap: 0\.625rem;/);
  assert.match(
    globalStylesSource,
    /--cafe-a-price-column-gap: clamp\(0\.48rem, calc\(0\.625rem \* var\(--fit-menu-gap-scale\)\), 0\.72rem\);/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-price-column-sizer \{[\s\S]*display: grid;[\s\S]*grid-area: price-column;[\s\S]*letter-spacing: normal;[\s\S]*visibility: hidden;/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-price-column-heading-label,\s*\.cafe-a-typography \.cafe-a-price-column-label-sizer \{[^}]*font-size: var\(--cafe-a-price-column-label-font-size\);[^}]*inset: 0;[^}]*justify-content: center;/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-price-column-cell \{[\s\S]*display: grid;[\s\S]*grid-template-areas: "price-column";[\s\S]*justify-self: end;[\s\S]*text-align: right;[\s\S]*width: max-content;/,
  );
  assert.match(
    templateSource,
    /function getCategoryPriceRailColumns\([\s\S]*widthCandidates: Array\.from\(candidatesByColumnId\.get\(column\.id\) \?\? \[\]\)/,
  );
  assert.match(
    templateSource,
    /function getColumnTimeSalePrice\([\s\S]*isTimeSaleCurrentlyActive\(timeSale\.promotion, nowMs\)/,
  );
  assert.match(
    templateSource,
    /<PriceColumnWidthSizer[\s\S]*candidates=\{priceRailColumns\?\.\[index\]\?\.widthCandidates/,
  );
  assert.doesNotMatch(globalStylesSource, /cafe-a-price-rail-safe-gap/);
});

test("가격 옵션명은 카테고리명 역할 색상을 그대로 공유한다", () => {
  const linkedCategoryColor = "var(--cafe-a-category-heading-color, var(--menu-role-category-color, #191c1b))";
  assert.match(
    globalStylesSource,
    new RegExp(`\\.cafe-a-category-title \\{[\\s\\S]*color: ${linkedCategoryColor.replace(/[()]/g, "\\$&")};`),
  );
  assert.match(
    globalStylesSource,
    new RegExp(`\\.cafe-a-price-column-header \\{[\\s\\S]*color: ${linkedCategoryColor.replace(/[()]/g, "\\$&")};`),
  );
  assert.match(
    globalStylesSource,
    /\.brew-chapter-option-header \{[\s\S]*color: var\(--menu-role-category-color, var\(--brew-chapter-ink\)\);/,
  );
  assert.match(
    typographySettingsSource,
    /\["HOT", "ICE"\][\s\S]*getColorAwareMiniStyle\("category", \{[\s\S]*color: "var\(--menu-role-category-color, #191c1b\)"/,
  );
});

test("이미지 메뉴는 세 메뉴 열을 우선하고 네 번째 메뉴 열은 안전한 최후 후보로만 사용한다", () => {
  assert.match(
    templateSource,
    /const imageMenuMaximumColumns = Math\.min\([\s\S]*layoutRules\.maxColumns\[fitLayoutDevice\]/,
  );
  assert.doesNotMatch(templateSource, /template_key === "fast_food_loop_bagel_a" \? 4 : 3/);
  assert.match(templateSource, /const FIT_COLUMN_CANDIDATES = \[2, 3, 4\] as const;/);
  assert.match(
    templateSource,
    /selectOnePageFitTierState\(\{[\s\S]*preferredSelectedState,[\s\S]*preferredReadableFallbackState,[\s\S]*rescueSelectedState,[\s\S]*preferredFallbackState,[\s\S]*rescueFallbackState,[\s\S]*emergencyState/,
  );
  assert.match(
    templateSource,
    /getImageMenuColumnCandidates\(menuWidth, visibleFitBlockCount, imageMenuMaximumColumns\)/,
  );
  assert.match(
    templateSource,
    /if \(width < 760\) return \[2\];[\s\S]*const maxColumns = Math\.min\(maximumColumns, groupCount\);/,
  );
});

test("화면 채움은 열 수와 글자·간격 배율을 함께 평가하고 실제 넘침 없는 확대만 허용한다", () => {
  assert.match(
    templateSource,
    /const ORDERED_BALANCED_FIT_FONT_SCALE_CANDIDATES = \[\s*1\.34,[\s\S]*0\.64,[\s\S]*\] as const;/,
  );
  assert.match(
    templateSource,
    /function getOrderedBalancedFitGapScale\(fontScale: number, menuWidth: number\)[\s\S]*return getFitGapScale\(fontScale\);/,
  );
  assert.match(
    templateSource,
    /const targetGapPenalty =[\s\S]*ORDERED_BALANCED_TARGET_MAX_VISIBLE_GAP[\s\S]*const averageFillPenalty =[\s\S]*measurement\.visibleAverageFillRatio/,
  );
  assert.match(
    templateSource,
    /boardElement\.style\.setProperty\("--fit-menu-font-scale"[\s\S]*boardElement\.style\.setProperty\("--fit-menu-gap-scale"[\s\S]*const boostedMeasurement = getCafeAActualDomCropMeasurement[\s\S]*!boostedMeasurement\.overflow/,
  );
});

test("반복 줄바꿈은 메뉴 상품 글자만 제한적으로 보정하고 제목 위계는 유지한다", () => {
  assert.match(templateSource, /getCafeAMenuWrapDensityDecisionForColumns/);
  assert.match(templateSource, /data-fit-wrap-scale=\{safeRenderFitState\.wrapScale\}/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-ordered-menu-flow \.cafe-a-menu-title \{[\s\S]*var\(--fit-menu-wrap-scale\)/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-balanced-menu-grid \.cafe-a-menu-description \{[\s\S]*var\(--fit-menu-wrap-scale\)/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-balanced-menu-grid \.cafe-a-category-title \{[\s\S]*var\(--cafe-a-template-category-title-scale, 1\)\)[\s\S]*\}/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-balanced-menu-grid \[data-cafe-a-widget-body\] \{[\s\S]*var\(--cafe-a-linked-supporting-copy-size\)[\s\S]*\}/,
  );
});

test("네 번째 메뉴 열 구조 후보는 캐시나 수렴 방어보다 안전한 세 열 후보에 우선하지 않는다", () => {
  assert.match(
    templateSource,
    /cachedState\.columns <= ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS/,
  );
  assert.match(
    templateSource,
    /const isPreferredTierUpgrade =[\s\S]*currentState\.columns > ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS[\s\S]*nextState\.columns <= ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS/,
  );
  assert.match(
    templateSource,
    /const isReturningToSeenSafeCandidate =[\s\S]*!isPreferredTierUpgrade &&/,
  );
  assert.match(
    templateSource,
    /const \[orderedBalancedInitialColumns, setOrderedBalancedInitialColumns\] = useState\([\s\S]*ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS/,
  );
  assert.match(
    templateSource,
    /const imageModeInitialColumns =[\s\S]*Math\.min\([\s\S]*orderedBalancedInitialColumns[\s\S]*imageModeMaximumColumns/,
  );
  assert.match(
    templateSource,
    /const itemGapPenalty =[\s\S]*\* 12;[\s\S]*const textGapPenalty =[\s\S]*\* 6;[\s\S]*const priceGapPenalty =[\s\S]*\* 4;/,
  );
});

test("선데이 라인 데스크톱 언어 UI는 가격 우측 끝선에 보이는 영역을 맞춘다", () => {
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography\[data-cafe-a-skin="sunday_line"\] \.cafe-a-sunday-language-dock \{[\s\S]*right: -0\.4375rem;/,
  );
});

test("선데이 라인은 화면 채움 중에도 카테고리·메뉴·설명의 타이포 위계와 상단 설명 비율을 유지한다", () => {
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="sunday_line"\][\s\S]*\.cafe-a-category-title \{[\s\S]*var\(--cafe-a-linked-item-name-size\)[\s\S]*1\.22/,
  );
  assert.match(globalStylesSource, /data-cafe-a-skin="sunday_line"[\s\S]*--cafe-a-shell-category-title-boost: 1\.24;/);
  assert.match(globalStylesSource, /data-cafe-a-skin="sunday_line"[\s\S]*--cafe-a-shell-menu-copy-boost: 0\.94;/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-topline-description,[\s\S]*\.cafe-a-topline-notice-text \{[\s\S]*font-size: calc\(var\(--cafe-a-linked-supporting-copy-size\) \* var\(--cafe-a-device-type-scale\)\)/,
  );
  assert.match(globalStylesSource, /data-layout-mode="orderedFit"[^}]*--cafe-a-linked-supporting-copy-size: clamp\(/);
  assert.match(globalStylesSource, /data-layout-mode="balanced"[^}]*data-layout-mode="orderedBalancedFit"[^}]*--cafe-a-linked-supporting-copy-size: clamp\(/);
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="sunday_line"[^}]*:is\(\.cafe-a-ordered-menu-flow, \.cafe-a-balanced-menu-grid\) \.cafe-a-category-title \{[\s\S]*2\.12rem/,
  );
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="sunday_line"[^}]*\.cafe-a-ordered-menu-flow \.cafe-a-menu-description,[\s\S]*font-size: calc\(var\(--cafe-a-linked-supporting-copy-size\) \* var\(--cafe-a-device-type-scale\)\)/,
  );
  assert.match(templateSource, /cafe-a-menu-description cafe-a-featured-description/);
  assert.match(templateSource, /cafe-a-menu-description cafe-a-store-description cafe-a-rail-description/);
  assert.match(templateSource, /className=\{`cafe-a-desktop-fit-board \$\{titleSizeClassName\} \$\{descriptionSizeClassName\}/);
});

test("오브 커피와 모카 포레스트는 선데이 라인의 장치별 글자 위계를 공유한다", () => {
  assert.match(templateSource, /data-template-key=\{data\.menuSite\.template_key \?\? undefined\}/);
  assert.match(templateSource, /const titleSizeClassName = getMenuTitleSizeClassName\(density\);/);
  assert.match(templateSource, /className=\{`menu-typography cafe-a-typography \$\{titleSizeClassName\}/);
  assert.match(globalStylesSource, /data-template-key="cafe_design_a"[^}]*--cafe-a-template-category-title-scale: 1;/);
  assert.match(globalStylesSource, /data-cafe-a-skin="mocha_forest"[^}]*--cafe-a-template-category-title-scale: 1\.08;/);
  assert.match(globalStylesSource, /--cafe-a-template-secondary-copy-scale: 1;/);
  assert.match(globalStylesSource, /--cafe-a-template-supporting-copy-scale: 1;/);
  assert.match(globalStylesSource, /--cafe-a-template-option-label-scale: 1;/);
  assert.match(globalStylesSource, /--cafe-a-template-shared-supporting-copy-base-size: clamp\(0\.76rem,/);
  assert.match(globalStylesSource, /--cafe-a-sunday-category-ratio: 1\.34;[\s\S]*--cafe-a-sunday-secondary-ratio: 0\.68;[\s\S]*--cafe-a-sunday-supporting-ratio: 0\.81;[\s\S]*--cafe-a-sunday-price-ratio: 1\.04;[\s\S]*--cafe-a-sunday-option-ratio: 0\.62;/);
  assert.match(globalStylesSource, /data-preview-device="tablet"[^}]*--cafe-a-store-title-device-scale: 0\.94;[\s\S]*--cafe-a-sunday-category-ratio: 1\.4;[\s\S]*--cafe-a-sunday-secondary-ratio: 0\.63;[\s\S]*--cafe-a-sunday-supporting-ratio: 0\.72;[\s\S]*--cafe-a-sunday-price-ratio: 1\.04;[\s\S]*--cafe-a-sunday-option-ratio: 0\.53;/);
  assert.match(globalStylesSource, /not\(\[data-preview-device="tablet"\]\)[^{]*\{[^}]*--cafe-a-sunday-category-ratio: 1\.5;[\s\S]*--cafe-a-sunday-secondary-ratio: 0\.64;[\s\S]*--cafe-a-sunday-supporting-ratio: 0\.71;[\s\S]*--cafe-a-sunday-price-ratio: 1;[\s\S]*--cafe-a-sunday-option-ratio: 0\.56;/);
  assert.match(globalStylesSource, /\.cafe-a-desktop-fit-board \.cafe-a-store-title \{[\s\S]*5\.4vh/);
  assert.match(globalStylesSource, /header \.cafe-a-store-title \{[\s\S]*11vw/);
  assert.match(globalStylesSource, /\.cafe-a-category-title \{[\s\S]*var\(--cafe-a-sunday-category-ratio\)[\s\S]*var\(--cafe-a-template-category-title-scale, 1\)/);
  assert.match(globalStylesSource, /\.cafe-a-menu-meta \{[\s\S]*var\(--cafe-a-sunday-secondary-ratio\)/);
  assert.match(globalStylesSource, /\.cafe-a-menu-description,[\s\S]*var\(--cafe-a-sunday-supporting-ratio\)/);
  assert.match(globalStylesSource, /\.cafe-a-featured-price\) \{[\s\S]*var\(--cafe-a-sunday-price-ratio\)/);
  assert.match(globalStylesSource, /\.cafe-a-price-label[\s\S]*var\(--cafe-a-sunday-option-ratio\)/);
});

test("단일 페이지별 미세 조정은 유동 간격과 동일 열 계약을 유지한다", () => {
  assert.match(globalStylesSource, /--sunday-line-row-gap: calc\(var\(--board-padding\) \+ clamp\(0\.25rem, 0\.55vmin, 0\.5rem\)\);/);
  assert.match(globalStylesSource, /data-cafe-a-skin="sunday_line"[^}]*\.cafe-a-desktop-fit-board[^}]*row-gap: var\(--sunday-line-row-gap\);/);
  assert.equal((globalStylesSource.match(/grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/g) ?? []).length >= 4, true);
  assert.doesNotMatch(globalStylesSource, /data-cafe-a-skin="round_focus"[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\((?:180|190)px, var\(--round-focus-center-width\)\) minmax\(0, 1fr\);/);
  assert.match(globalStylesSource, /data-cafe-a-skin="round_focus"[^}]*--board-padding: clamp\(2\.25rem, 5\.2vmin, 3\.5rem\);/);
  assert.match(globalStylesSource, /--round-focus-column-gap: clamp\(1\.75rem, 3\.2vw, 3\.75rem\);/);
  assert.match(globalStylesSource, /--round-focus-column-inset: clamp\(0\.5rem, 0\.7vw, 0\.75rem\);/);
  assert.match(
    globalStylesSource,
    /\.cafe-a-center-rail-menu-grid > \.cafe-a-balanced-column \{[\s\S]*padding: var\(--round-focus-column-block-start\) var\(--round-focus-column-inset\)[\s\S]*var\(--round-focus-column-block-end\);/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-fixed-rail \{[\s\S]*padding: var\(--round-focus-column-block-start\) var\(--round-focus-center-inset\)[\s\S]*var\(--round-focus-column-block-end\);/,
  );
  assert.match(globalStylesSource, /data-cafe-a-skin="mocha_forest"[^}]*--cafe-a-category-separation-ratio: 3;/);
  assert.match(
    globalStylesSource,
    /data-cafe-a-skin="mocha_forest"[^}]*\.cafe-a-balanced-column \{[\s\S]*padding-block: calc\(var\(--board-padding\) \+ clamp\(0\.3rem, 0\.65vmin, 0\.55rem\)\);[\s\S]*padding-inline: calc\(var\(--board-padding\) \+ clamp\(0\.35rem, 0\.75vmin, 0\.65rem\)\);/,
  );
  assert.doesNotMatch(globalStylesSource, /data-cafe-a-widget-placement="bottom"/);
});

test("데스크톱 맞춤 엔진은 안정화와 DOM 잘림 검증을 통과하기 전까지 로딩 화면을 보여준다", () => {
  assert.match(templateSource, /type CafeDesignAFitPresentationState = "loading" \| "ready" \| "reload"/);
  assert.match(templateSource, /const FIT_PRESENTATION_FONT_WAIT_MS = 1500;/);
  assert.match(templateSource, /fontTimeoutId = window\.setTimeout\(waitForStableLayout, FIT_PRESENTATION_FONT_WAIT_MS\)/);
  assert.match(templateSource, /verificationScheduled = true;/);
  assert.match(templateSource, /if \(!isMochaForest && !hasBoundedFitSpacing && actualCropMeasurement\.bottomGap > 12\)/);
  assert.match(templateSource, /orderedBalancedSeenStateRef/);
  assert.match(templateSource, /isReturningToSeenSafeCandidate/);
  assert.match(templateSource, /data-fit-presentation-state=\{fitPresentationState\}/);
  assert.match(templateSource, /getCafeAActualDomCropMeasurement\(boardElement, menuElement, cropTolerance\)/);
  assert.match(templateSource, /hasFlushBottomContent/);
  assert.match(templateSource, /hasFlushBottomContent \? -cropTolerance : menuRegionSafetyGap/);
  assert.match(templateSource, /fontFamily: "var\(--font-family-site\)"/);
  assert.match(
    globalStylesSource,
    /\.menu-typography \[data-cafe-a-fit-presentation\],\s*\.menu-typography \[data-cafe-a-fit-presentation\] \* \{\s*font-family: "Pretendard", "Noto Sans KR", system-ui, sans-serif !important;/,
  );
  assert.match(templateSource, /최적의 배치를 찾고 있어요/);
  assert.match(templateSource, /메뉴와 글자 크기를 화면에 맞추고 있습니다/);
  assert.match(templateSource, /animate-spin[^"]*motion-reduce:animate-none/);
  assert.match(templateSource, /fitPresentationSafetyScale > FIT_PRESENTATION_MIN_SAFETY_SCALE/);
  assert.match(templateSource, /findHighestSafeFitPresentationScale\(\{/);
  assert.match(templateSource, /renderFitState\.fontScale \* candidateScale/);
  assert.match(templateSource, /renderFitState\.gapScale \* candidateScale/);
  assert.match(templateSource, /hasFitPresentationReadyRef\.current/);
  assert.match(templateSource, /if \(!hasFitPresentationReadyRef\.current\) \{/);
  assert.match(templateSource, /setFitPresentationState\("reload"\)/);
  assert.match(templateSource, /화면을 다시 불러와 주세요/);
  assert.match(templateSource, /새로고침하면 메뉴판 배치를 다시 계산합니다/);
  assert.match(templateSource, /onClick=\{\(\) => window\.location\.reload\(\)\}/);
  assert.match(templateSource, />\s*새로고침\s*<\/button>/);
});

test("ordered balanced fit은 안전 후보 순회를 제한해 로딩 상태에서 수렴한다", () => {
  assert.match(templateSource, /const ORDERED_BALANCED_SAFE_CONVERGENCE_LIMIT = 3;/);
  assert.match(
    templateSource,
    /seenKeys\.size >= ORDERED_BALANCED_SAFE_CONVERGENCE_LIMIT[\s\S]*!currentState\.overflow[\s\S]*!nextState\.overflow[\s\S]*!orderedBalancedRejectedCandidateRef\.current\.has\(currentKey\)/,
  );
  assert.match(templateSource, /"fonts" in document && document\.fonts\.status !== "loaded" && !fontReadyScheduled/);
  assert.match(templateSource, /const MOCHA_FOREST_MENU_REGION_SAFETY_GAP = 0;/);
  assert.match(
    templateSource,
    /boardElement\.closest\('\[data-cafe-a-skin="mocha_forest"\]'\)[\s\S]*MOCHA_FOREST_MENU_REGION_SAFETY_GAP[\s\S]*BALANCED_VISIBLE_GAP/,
  );
  assert.match(templateSource, /isMochaForest && menuWidth >= 760[\s\S]*\? \[3\]/);
});

test("줄바꿈 밀도 보정은 최종 메뉴 텍스트 역할에 실제로 반영된다", () => {
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) \.cafe-a-menu-title\s*\{[\s\S]*?font-size:[^;]*var\(--fit-menu-wrap-scale, 1\)/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) \.cafe-a-menu-description\s*\{[\s\S]*?font-size:[^;]*var\(--fit-menu-wrap-scale, 1\)/,
  );
  assert.match(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) \.cafe-a-menu-price\s*\{[\s\S]*?font-size:[^;]*var\(--fit-menu-wrap-scale, 1\)/,
  );
  assert.doesNotMatch(
    globalStylesSource,
    /\.cafe-a-typography:not\(\.brew-chapter-template\) \.cafe-a-featured-title\s*\{[^}]*var\(--fit-menu-wrap-scale, 1\)/,
  );
});

test("notice paragraphs that are themselves the notices box still use the saved Korean face for English", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  // Top-row headers render one <p class="cafe-a-description-text cafe-a-topline-notices">, so a descendant-only rule misses it.
  assert.match(css, /\.cafe-a-description-text:is\(\.cafe-a-footer-info, \.cafe-a-topline-notices[^)]*\) \.cafe-a-script-en \{\s*font-family: var\(--menu-font-ko\)/);
});
