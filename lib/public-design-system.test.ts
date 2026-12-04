import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSource = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const globalsSource = readSource("../app/globals.css");
const typographySource = readSource("../styles/typography.css");
const themeSource = readSource("../styles/theme.css");
const rootLayoutSource = readSource("../app/layout.tsx");
const navbarSource = readSource("../app/components/layout/Navbar.tsx");
const officialNavbarSource = readSource("../components/layout/OfficialSiteNavbar.tsx");
const footerSource = readSource("../app/components/layout/Footer.tsx");
const termsSource = readSource("../app/terms/page.tsx");
const privacySource = readSource("../app/privacy/page.tsx");
const faqSource = readSource("../components/support/SupportCenter.tsx");
const faqComponentSource = readSource("../app/components/common/FAQ.tsx");
const applySource = readSource("../app/apply/page.tsx");
const templatesSource = readSource("../app/templates/page.tsx");
const templateGallerySource = readSource("../components/apply/TemplateGallery.tsx");
const pricingSource = readSource("../app/pricing/page.tsx");
const customSource = readSource("../app/custom/page.tsx");
const mypageSource = readSource("../app/mypage/page.tsx");
const mypageLoadingSource = readSource("../app/mypage/loading.tsx");
const mypageErrorSource = readSource("../app/mypage/error.tsx");
const mypageStaffSource = readSource("../app/mypage/staff/page.tsx");
const mypageNewMenuSource = readSource("../app/mypage/menus/new/page.tsx");
const mypageEditSource = readSource("../app/mypage/menus/[menuId]/edit/page.tsx");
const mypageImportSource = readSource("../app/mypage/menus/[menuId]/import/page.tsx");
const mypageConvertSource = readSource("../app/mypage/menus/[menuId]/convert/page.tsx");
const mypagePreviewSource = readSource("../app/mypage/menus/[menuId]/preview/page.tsx");
const operationPageSources = [
  "calls",
  "orders",
  "pickup",
  "sales",
  "tables",
  "qr",
].map((section) => readSource(`../app/mypage/menus/[menuId]/${section}/page.tsx`));
const storeOperationsShellSource = readSource("../components/mypage/StoreOperationsShell.tsx");

test("공통 헤더와 푸터는 페이지와 같은 사이트 컨테이너 여백을 쓴다", () => {
  assert.match(navbarSource, /site-container relative flex h-full/);
  assert.match(footerSource, /site-container/);
  assert.match(faqComponentSource, /<div className="site-container">/);
  assert.doesNotMatch(faqComponentSource, /md:max-w-6xl/);
  assert.match(faqSource, /<div className="site-container">/);
});

test("모바일 푸터는 핵심 정보만 먼저 보이고 상세 묶음은 기본 접힘으로 제공한다", () => {
  const footerStyles = readSource("../app/components/layout/Footer.module.css");

  assert.match(footerSource, /className=\{styles\.mobileSections\}/);
  assert.match(footerSource, /<details key=\{group\.title\} className=\{styles\.disclosure\}>/);
  assert.match(footerSource, /<summary><span>사업자 정보<\/span><ChevronDown/);
  assert.doesNotMatch(footerSource, /<details[^>]*\sopen/);
  assert.match(footerStyles, /\.mobileSections \{ display: none; \}/);
  assert.match(footerStyles, /@media \(max-width: 767px\) \{[\s\S]*?\.desktopNavigation, \.desktopBusiness \{ display: none; \}/);
  assert.match(footerStyles, /\.disclosure\[open\] summary svg \{ transform: rotate\(180deg\); \}/);
  assert.match(footerSource, /<h2 className="type-content-title">\{group\.title\}<\/h2>/);
  assert.match(footerStyles, /\.group li a \{[^}]*font-size: var\(--type-body-sm-size\);/);
  assert.match(footerStyles, /\.business \{[^}]*font-size: var\(--type-body-sm-size\);/);
  assert.match(footerStyles, /\.legal \{[^}]*font-size: var\(--type-body-sm-size\);/);
});

test("넓은 화면의 페이지 여백은 헤더와 같은 최대 폭 기준을 계산한다", () => {
  assert.match(globalsSource, /\.site-gutter\s*\{[\s\S]*padding-inline:\s*max\(/);
  assert.match(globalsSource, /calc\(\(100vw - var\(--site-content-max\)\) \/ 2 \+ var\(--site-gutter\)\)/);
});

test("공통 헤더는 Next 링크만 사용해 페이지 본문을 한 번에 전환한다", () => {
  assert.match(navbarSource, /from 'next\/link'/);
  assert.match(navbarSource, /usePathname/);
  assert.doesNotMatch(navbarSource, /from 'react-router'/);
  assert.doesNotMatch(officialNavbarSource, /BrowserRouter|ReloadNextRouteOnNavigate|router\.replace/);
  assert.match(rootLayoutSource, /data-scroll-behavior="smooth"/);
});

test("마이페이지와 주요 서브페이지는 같은 사이트 여백 계약을 사용한다", () => {
  for (const source of [
    mypageSource,
    mypageLoadingSource,
    mypageErrorSource,
    mypageStaffSource,
    mypageNewMenuSource,
    mypageEditSource,
    mypageImportSource,
    mypageConvertSource,
    mypagePreviewSource,
    storeOperationsShellSource,
  ]) {
    assert.match(source, /<SitePage\b|site-gutter|<AccountPageContent/);
  }

  for (const source of operationPageSources) {
    assert.match(source, /StoreOperationsShell|OrderPointManagementPage/);
  }

  assert.match(mypageStaffSource, /<OfficialSiteNavbar \/>/);
  assert.match(mypageStaffSource, /<Footer \/>/);
});

test("전역 여백은 최대 폭 요소 안에 중복 적용하지 않는다", () => {
  assert.doesNotMatch(mypageNewMenuSource, /site-gutter[^"\n]*max-w/);
  assert.match(mypageNewMenuSource, /site-gutter w-full/);
  assert.match(mypageNewMenuSource, /mx-auto w-full max-w-\[var\(--site-content-width\)\]/);
});

test("공개 신청 페이지의 검정 CTA는 지원 화면과 구분된다", () => {
  assert.doesNotMatch(faqSource, /className="site-dark-cta/);
  assert.match(applySource, /className="site-dark-cta/);
  // 2026-12-04 renewal: the template list ends with the slim renewal band instead of the large dark CTA.
  assert.match(templatesSource, /<AmCatalogBand/);
});

test("만들기 템플릿 썸네일은 공통 갤러리 외곽선만 사용한다", () => {
  // 2026-12-04: the catalog card is the common renewal template card.
  assert.match(readSource("../components/templates/CatalogDesignCard.tsx"), /<AmTemplateCard\b/);
  assert.doesNotMatch(templateGallerySource, /rounded-2xl border border-zinc-200 bg-zinc-100/);
});

test("주요 공개 페이지는 표준 페이지 타이틀을 사용한다", () => {
  for (const source of [termsSource, privacySource, faqSource, pricingSource, customSource]) {
    assert.match(source, /SitePageHeader|(?:site|type)-page-title/);
  }

  assert.doesNotMatch(termsSource, /text-5xl/);
  assert.doesNotMatch(privacySource, /text-5xl/);
});

test("사이트 UI는 의미 기반 타이포 역할과 영문·숫자 Tenor Sans, 한글·기호 Pretendard를 사용한다", () => {
  for (const role of [
    "type-display",
    "type-page-title",
    "type-section-title",
    "type-subsection-title",
    "type-content-title",
    "type-body-lg",
    "type-body",
    "type-body-sm",
    "type-label",
    "type-nav",
    "type-caption",
  ]) {
    assert.match(typographySource, new RegExp(`\\.${role}`));
  }

  assert.match(typographySource, /--font-family-site-ui:\s*"ArtiMenu Site Latin",\s*"Pretendard",\s*"Noto Sans KR"/);
  // Menu viewer/renderer references retain their original unrestricted stack.
  assert.match(typographySource, /--font-family-site:\s*"Tenor Sans",\s*"Pretendard",\s*"Noto Sans KR"/);
  const fontsSource = readSource("../styles/fonts.css");
  assert.match(fontsSource, /family=Tenor\+Sans&/);
  assert.match(fontsSource, /font-family: "ArtiMenu Site Latin";[^}]*unicode-range: U\+0030-0039, U\+0041-005A, U\+0061-007A;/);
  assert.match(globalsSource, /body\s*\{[^}]*font-family: var\(--font-family-site-ui\)/);
  assert.match(themeSource, /body\s*\{[^}]*font-family: var\(--font-family-site-ui\)/);
  assert.doesNotMatch(typographySource, /Outfit/);
  assert.doesNotMatch(themeSource, /Global Typography Scale/);
  assert.doesNotMatch(themeSource, /h1\s*\{[\s\S]*@apply text-4xl/);
  assert.match(themeSource, /button,\s*\n\s*input,\s*\n\s*textarea,\s*\n\s*select\s*\{\s*font:\s*inherit/);
  assert.doesNotMatch(globalsSource, /button,\s*\n\s*input,\s*\n\s*textarea,\s*\n\s*select\s*\{\s*font:\s*inherit/);
});


test("marketing gutters stay shared and homepage content uses the canonical container cap", () => {
  const source = readSource("../components/marketing/MarketingPages.tsx");
  const styles = readSource("../components/marketing/marketing.module.css");
  assert.match(source, /<SitePageHeader/);
  assert.doesNotMatch(source, /className="type-display"|styles\.heroHeading|styles\.serviceHero/);
  assert.match(source, /site-marketing-container/);
  assert.match(readSource("../components/marketing/UsageGuides.tsx"), /site-marketing-container/);
  assert.match(globalsSource, /\.site-marketing-container \{[^}]*padding-inline: var\(--site-gutter\);/);
  assert.doesNotMatch(globalsSource.match(/\.site-marketing-container \{[^}]*\}/)?.[0] ?? "", /max-width/);
  assert.match(globalsSource, /\.site-marketing-page\[data-marketing-page="home"\] \.site-marketing-container \{\s*max-width: var\(--site-content-max\);/);
  assert.match(styles, /\.hero \{\s*padding-block: var\(--site-page-heading-top\)/);
  assert.doesNotMatch(styles, /max-width: (?:70|72|80)rem/);
});

test("mobile footer keeps contact entry points while shortening its disclosure layout", () => {
  const css = readSource("../app/components/layout/Footer.module.css");
  assert.match(footerSource, /mobileGroups\.map/);
  assert.doesNotMatch(footerSource, /<summary><span>고객지원<\/span>/);
  assert.match(footerSource, /\["1:1 문의", "\/mypage\/inquiries"\]/);
  assert.match(footerSource, /className=\{styles\.businessContact\}/);
  assert.match(footerSource, /href="tel:01036460642"/);
  assert.match(footerSource, /const supportEmail = "admin@dndcommerce\.co\.kr"/);
  assert.match(footerSource, /href=\{`mailto:\$\{supportEmail\}`\}/);
  assert.match(css, /\.group ul \{ grid-template-columns: minmax\(0, 1fr\); gap: 0;/);
  assert.match(css, /\.group li a, \.legal a, \.businessContact a \{ min-height: var\(--ui-control-height-header\);/);
  assert.match(css, /padding: var\(--site-space-detail\) 0 var\(--site-space-title-copy\)/);
});
