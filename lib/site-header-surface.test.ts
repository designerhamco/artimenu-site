import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getSiteHeaderSurface, hasHeroBehindHeader, isHomeHeroHeaderOverlay, isHomeServiceHeaderOverlay } from "./site-header-policy";

const navbarSource = readFileSync(
  new URL("../app/components/layout/Navbar.tsx", import.meta.url),
  "utf8",
);
const navbarStyles = readFileSync(
  new URL("../app/components/layout/Navbar.module.css", import.meta.url),
  "utf8",
);

test("공통 헤더는 스크롤 전 투명하고 스크롤 후 흰색 배경만 변경한다", () => {
  assert.match(navbarSource, /data-scrolled=\{isScrolled\}/);
  assert.match(navbarSource, /window.scrollY > 24/);
  assert.match(navbarStyles, /\.shell \{[^}]*background: transparent;/);
  assert.match(navbarStyles, /\.shell\[data-scrolled="true"\] \{ background: var\(--ui-surface\); \}/);
  assert.match(navbarStyles, /\.panel \{[^}]*background: transparent;/);
  assert.doesNotMatch(navbarSource, /isFloating|supportsGlassSiteHeader|data-floating/);
  assert.doesNotMatch(navbarStyles, /data-floating|backdrop-filter/);
  assert.match(navbarStyles, /prefers-reduced-motion: reduce/);
});

test("다이닝 소개만 상단 검정 배경과 흰색 헤더를 사용하며 스크롤하면 기본 색으로 복원한다", () => {
  for (const path of ["/services/dining", "/services/dining/"]) assert.equal(getSiteHeaderSurface(path), "dark");
  for (const path of ["/", "/services/basic", "/services/display", "/faq", "/templates", "/mypage", "/templates/dining_aube_table_a/preview"]) assert.equal(getSiteHeaderSurface(path), "default");
  assert.match(navbarStyles, /\.shell\[data-header-surface="dark"\]\[data-scrolled="false"\] \{[^}]*color: #fff;/);
  const spacerSource = readFileSync(new URL("../components/layout/OfficialSiteNavbar.tsx", import.meta.url), "utf8");
  assert.match(spacerSource, /site-header-spacer" data-header-surface=\{getSiteHeaderSurface\(pathname\)\}/);
});

test("스크롤 배경 변경은 기존 로고·액션·알림·모바일 메뉴를 재배치하지 않는다", () => {
  assert.match(navbarSource, /className=\{`[^`]*\$\{styles.brand\}`\}/);
  assert.match(navbarSource, /data-site-header-actions/);
  assert.doesNotMatch(navbarStyles, /data-scrolled[^}]*display: none/);
  assert.match(navbarSource, /<PopoverContent[^\n]*site-notification-popover/);
  assert.match(navbarSource, /<NotificationPanel compact/);
  assert.match(navbarSource, /<MobileSiteMenu/);
  assert.match(navbarSource, /if \(window.innerWidth >= 1280\)/);
});

test("home overlay follows the complete story boundary and only 주문·주방 관리 shares it", () => {
  assert.equal(isHomeHeroHeaderOverlay("/operations",900,64),true);
  assert.equal(isHomeHeroHeaderOverlay("/operations",64,64),false);
  assert.deepEqual(["/","/operations","/operations/","/basic","/mypage/operations"].map(hasHeroBehindHeader),[true,true,true,false,false]);
  for (const bottom of [5000,4000,3000,2000,1000,73]) assert.equal(isHomeHeroHeaderOverlay("/",bottom,72),true);
  for (const bottom of [72,0,-20,null,NaN,Infinity]) assert.equal(isHomeHeroHeaderOverlay("/",bottom,72),false);
  assert.equal(isHomeHeroHeaderOverlay("/",65,64),true);
  assert.equal(isHomeHeroHeaderOverlay("/",64,64),false);
  for (const path of ["/services/basic","/services/dining","/services/display","/templates","/mypage"]) assert.equal(isHomeHeroHeaderOverlay(path,5000,72),false);
});

test("service header becomes transparent only over dark panels and restores at either boundary", () => {
  for (const [top,bottom] of [[0,2700],[0.1875,2700],[0.984375,2700],[-900,1800],[-1800,900],[-2400,73]]) assert.equal(isHomeServiceHeaderOverlay("/",top,bottom,72),true);
  for (const [top,bottom] of [[1,2701],[72,2772],[-2628,72],[-2700,0],[NaN,900],[0,Infinity]]) assert.equal(isHomeServiceHeaderOverlay("/",top,bottom,72),false);
  assert.equal(isHomeServiceHeaderOverlay("/",null,null,72),false);
  for (const path of ["/services/basic","/services/dining","/services/display","/templates"]) assert.equal(isHomeServiceHeaderOverlay(path,-10,900,72),false);
});

test("header and footer keep one width on every page; only the page body uses the home column", () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  for (const file of ["Navbar.tsx", "Navbar.module.css", "Footer.tsx", "Footer.module.css"]) assert.doesNotMatch(read(`app/components/layout/${file}`), /home-column|footer-column|--site-column-max/);
  for (const page of ["page", "pricing/page", "faq/page", "guides/page", "templates/[templateKey]/page"]) assert.doesNotMatch(read(`app/${page}.tsx`), /<Footer [a-z]/);
  assert.match(read("app/templates/page.tsx"), /column="gallery"/);
  for (const css of ["pricing", "support"]) assert.match(read(`components/renewal/${css}.css`), /max-width: var\(--site-column-max\)/);
});

test("the long introduction pages share the home page's 맨 위로 button", async () => {
  const { hasScrollTopButton } = await import("./site-header-policy");
  for (const path of ["/", "/basic", "/dining", "/display", "/operations", "/basic/"]) assert.equal(hasScrollTopButton(path), true, path);
  for (const path of ["/templates", "/faq", "/mypage", "/basic/preview"]) assert.equal(hasScrollTopButton(path), false, path);
});
