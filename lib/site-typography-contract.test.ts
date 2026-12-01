import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import postcss from "postcss";
import {
  SITE_CONTROL_TYPE_STEPS,
  SITE_EMPHASIS_TYPE_STEPS,
  SITE_MANAGEMENT_TYPE_ROLES,
  SITE_READING_TYPE_STEPS,
  SITE_TYPE_ROLES,
  SITE_TYPE_STEPS,
  SITE_WIDE_TYPE_POLICY,
  SITE_MANAGEMENT_INTRO,
  SITE_MANAGEMENT_FONT_POLICY,
  SITE_HOME_HERO_TITLE_POLICY,
  SITE_HOME_SECTION_TITLE_POLICY,
  getSiteWideTypeScale,
  siteTypeSizeCss,
} from "./site-typography";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = join(projectRoot, "app");
const componentsRoot = join(projectRoot, "components");
const typographySource = readFileSync(join(projectRoot, "styles/typography.css"), "utf8");
const themeSource = readFileSync(join(projectRoot, "styles/theme.css"), "utf8");
const siteDesignSource = readFileSync(join(projectRoot, "styles/site-design.css"), "utf8");

const excludedSurfacePrefixes = [
  "%5F%5Fqa/",
  "pickup/",
  "templates/[templateKey]/preview/",
  "templates/cafe_design_a/widget-lab/",
  "components/home/preview-ui/",
];
const activeOriginalSurfaceFiles = new Set([
  "original-pages/Store.tsx",
  "original-pages/branding/GoodsPackagePage.tsx",
  "original-pages/branding/VisualStudioPage.tsx",
  "original-pages/services/ComingSoonServicePage.tsx",
  "original-pages/services/CustomServicePage.tsx",
]);

const excludedMenuRenderPrefixes = ["m/", "menu/"];
const excludedComponentPrefixes = [
  "menu-templates/",
  "public-menu/",
];
const excludedComponentFiles = new Set([
  "menu/MenuPreviewDeviceFrame.tsx",
  "menu/MenuPreviewRenderer.tsx",
]);
const visualPreviewFiles = new Set([
  "components/apply/ApplyOrderForm.tsx",
  "components/templates/TemplateCard.tsx",
]);

function collectTsxFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      return collectTsxFiles(path);
    }

    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

function isSiteUiFile(path: string) {
  const routePath = relative(appRoot, path);

  if (routePath.startsWith("original-pages/")) {
    return activeOriginalSurfaceFiles.has(routePath);
  }

  if (excludedSurfacePrefixes.some((prefix) => routePath.startsWith(prefix))) {
    return false;
  }

  if (excludedMenuRenderPrefixes.some((prefix) => routePath.startsWith(prefix))) {
    return routePath.endsWith("/not-found.tsx");
  }

  return true;
}

function isSiteUiComponent(path: string) {
  const componentPath = relative(componentsRoot, path);

  return !excludedComponentPrefixes.some((prefix) => componentPath.startsWith(prefix))
    && !excludedComponentFiles.has(componentPath);
}

const siteUiFiles = [
  ...collectTsxFiles(appRoot).filter(isSiteUiFile),
  ...collectTsxFiles(componentsRoot).filter(isSiteUiComponent),
];
const approvedHeadingRole = /type-(?:display|page-title|section-title|subsection-title|content-title|item-title|card-title|label)/;

test("현재 OriginalApp 라우트의 활성 페이지를 전역 타이포 계약에 포함한다", () => {
  const routerSource = readFileSync(join(appRoot, "OriginalApp.tsx"), "utf8");
  for (const path of activeOriginalSurfaceFiles) {
    assert.ok(siteUiFiles.includes(join(appRoot, path)), `${path}가 사이트 타이포 검사에서 빠졌습니다.`);
  }
  for (const route of ["/services/custom", "/services/design-customizing", "/services/pro-v1", "/services/qr-order", "/services/smart-call", "/branding/visual-studio", "/branding/goods-package", "/store"]) {
    assert.ok(routerSource.includes(`path=\"${route}\"`), `${route}의 활성 라우트 계약이 바뀌었습니다.`);
  }
});

test("마이페이지와 편집·운영 화면은 동일한 관리 화면 타이포 범위를 사용한다", () => {
  for (const role of SITE_MANAGEMENT_TYPE_ROLES) {
    assert.ok(SITE_TYPE_STEPS.includes(role.size));
    if (role.key === "caption") {
      const caption = SITE_TYPE_ROLES.find(sharedRole => sharedRole.key === role.key)!;
      assert.equal(role.size, caption.mobile);
      assert.equal(role.desktopSize, caption.desktop);
      continue;
    }
    assert.match(siteDesignSource, new RegExp(`\\.site-management-scope[\\s\\S]*?--type-${role.key}-size: var\\(--site-type-${role.size}\\);`));
  }
  assert.match(siteDesignSource, /\.site-management-scope[\s\S]*?--text-copy: var\(--site-type-16\);/);
  assert.match(siteDesignSource, /\.site-management-scope[\s\S]*?--text-support: var\(--site-type-14\);/);
  assert.match(siteDesignSource, /\.site-management-scope\s*\{[^}]*--type-nav-size: var\(--site-type-15\);/);
  assert.match(siteDesignSource, /\.site-management-scope :where\(input, textarea, select\)[\s\S]*?font-size: var\(--ui-field-font-size\);/);
  const management = postcss.parse(siteDesignSource);
  const scopes = new Map<string, Map<string, string>>();
  management.walkRules(".site-management-scope", rule => {
    const width = rule.parent?.type === "atrule" ? rule.parent.params : "base";
    const values = new Map<string, string>();
    rule.walkDecls(decl => { values.set(decl.prop, decl.value); });
    scopes.set(width, values);
  });
  const base = scopes.get("base")!;
  const { title, description } = SITE_MANAGEMENT_INTRO;
  assert.equal(base.get("--type-page-title-size"), `var(--site-type-${title.mobile})`);
  assert.equal(title.tablet, title.mobile);
  assert.equal(scopes.get("(min-width: 1024px)")?.get("--type-page-title-size"), `var(--site-type-${title.desktop})`);
  assert.equal(base.get("--type-page-description-size"), `var(--site-type-${description.size})`);
  assert.equal(base.get("--type-body-lg-size"), `var(--site-type-${description.size})`);
  assert.equal(base.get("--site-leading-page-description"), String(description.lineHeight));
  assert.equal(base.get("--site-weight-page-description"), "var(--font-weight-regular)");

  for (const file of collectTsxFiles(join(appRoot, "mypage"))) {
    const source = readFileSync(file, "utf8");
    for (const main of source.match(/<main\b[^>]*>/g) ?? []) {
      assert.match(main, /site-management-scope/, `${relative(projectRoot, file)}의 관리 화면 루트에 공통 타이포 범위가 없습니다.`);
    }
    for (const overlay of source.match(/className="[^"]*site-dialog-overlay[^"]*"/g) ?? []) {
      assert.match(overlay, /site-management-scope/, `${relative(projectRoot, file)}의 관리 대화창에 공통 타이포 범위가 없습니다.`);
    }
  }

  for (const file of collectTsxFiles(join(componentsRoot, "mypage"))) {
    const source = readFileSync(file, "utf8");
    for (const main of source.match(/<main\b[^>]*>/g) ?? []) {
      assert.match(main, /site-management-scope/, `${relative(projectRoot, file)}의 관리 화면 루트에 공통 타이포 범위가 없습니다.`);
    }
    for (const overlay of source.match(/className="[^"]*site-dialog-overlay[^"]*"/g) ?? []) {
      assert.match(overlay, /site-management-scope/, `${relative(projectRoot, file)}의 관리 대화창에 공통 타이포 범위가 없습니다.`);
    }
  }
});

test("인증 화면은 제목만 허용하며 계정 보조 링크는 기존 읽기 역할을 유지한다", () => {
  for (const route of ["sign-in", "sign-up", "forgot-password", "find-account", "reset-password", "auth/recovery"]) {
    const source = readFileSync(join(appRoot, route, "page.tsx"), "utf8");
    assert.match(source, /<div className="site-auth-header">[\s\S]*?<h1 className="type-page-title"/);
    if (route === "find-account") assert.match(source, /<p className="type-page-description /);
  }

  const signInSource = readFileSync(join(appRoot, "sign-in/page.tsx"), "utf8");
  assert.match(signInSource, /className="type-body-sm[^"]*"[\s\S]*?비밀번호를 잊으셨나요\?/);
  assert.match(signInSource, /className="type-body-sm[^"]*"[\s\S]*?계정이 없나요\?/);
});

test("디자인 시스템은 글자 역할 이름과 화면 예시를 같은 계약으로 설명한다", () => {
  const gallerySource = readFileSync(join(componentsRoot, "design-system/SiteComponentGallery.tsx"), "utf8");
  const foundationsSource = readFileSync(join(componentsRoot, "design-system/DesignFoundations.tsx"), "utf8");
  const emphasizedBody = SITE_TYPE_ROLES.find((role) => role.key === "body-lg");
  const pageDescription = SITE_TYPE_ROLES.find((role) => role.key === "page-description");

  assert.equal(emphasizedBody?.label, "강조 본문");
  assert.equal(pageDescription?.label, "페이지 설명");
  assert.match(gallerySource, /<SitePageHeader[^>]*description="디자인 기준과 실제 사이트/);
  assert.match(foundationsSource, /type-page-description[^>]*>페이지 제목 바로 아래에 필요한 소개 문장/);
  assert.match(foundationsSource, /type-body-lg[^>]*>섹션의 짧은 소개 문장/);
  assert.match(typographySource, /\.type-body,\s*\n\.site-body\s*\{/);
  assert.doesNotMatch(typographySource, /\.type-body-lg,\s*\n\.site-body\s*\{/);
});

test("일반 페이지는 공통 제목을 쓰며 필요한 설명만 같은 읽기 역할을 쓴다", () => {
  const pageDescriptionFiles = [
    "sign-in/page.tsx",
    "templates/page.tsx",
    "pricing/page.tsx",
    "apply/page.tsx",
    "apply/_components/PaidApplyPage.tsx",
    "apply/custom/page.tsx",
    "apply/display/page.tsx",
    "products/[slug]/page.tsx",
    "support/chat/page.tsx",
    "success/page.tsx",
    "design-review/page.tsx",
    "original-pages/services/CustomServicePage.tsx",
  ];

  for (const route of pageDescriptionFiles) {
    const source = readFileSync(join(appRoot, route), "utf8");
    assert.match(
      source,
      /<SitePage(?:Header)?\b|<h1 className="type-page-title[^\"]*"/,
      `${route}의 페이지 제목 설명이 공통 역할을 사용하지 않습니다.`,
    );
  }

  for (const component of [
    "marketing/MarketingPages.tsx",
    "support/SupportCenter.tsx",
  ]) {
    const source = readFileSync(join(componentsRoot, component), "utf8");
    assert.match(source, /<SitePage(?:Header)?\b|<h1[^>]*className="type-page-title"[\s\S]{0,220}?<p className="type-page-description/);
  }

  const detailSource = readFileSync(join(appRoot, "templates/[templateKey]/page.tsx"), "utf8");
  assert.ok(detailSource.includes("type-body ${styles.templateDescription}"));
  assert.ok(detailSource.includes("${styles.included} type-body-sm"));
  assert.ok(detailSource.includes("type-body-sm ${styles.billingNote}"));
  assert.match(detailSource, /className="type-plan-title"/);
  assert.match(detailSource, /<Button asChild size="lg">/);
  const featureSource = readFileSync(join(componentsRoot, "templates/TemplateFeatureAccordion.tsx"), "utf8");
  assert.ok(featureSource.includes("type-body ${styles.lede}"));
});

test("마이페이지와 직원 관리는 같은 제목 경계를 사용하고 매장 운영은 공통 헤더를 유지한다", () => {
  const accountShell = readFileSync(join(componentsRoot, "mypage/AccountPageContent.tsx"), "utf8");
  assert.match(accountShell, /<SitePageHeader title=\{title\} align="start"[^>]*breadcrumbs=/);
  for (const path of ["mypage/page.tsx", "mypage/staff/page.tsx"]) {
    assert.match(readFileSync(join(appRoot, path), "utf8"), /<AccountPageContent sidebar=/);
  }
  const operationsShellSource = readFileSync(join(componentsRoot, "mypage/StoreOperationsShell.tsx"), "utf8");
  assert.match(operationsShellSource, /<SitePage\b[^>]*typography="management"/);
  const shellSource = readFileSync(join(componentsRoot, "layout/SitePage.tsx"), "utf8");
  assert.match(shellSource, /const heading = [\s\S]*?<SitePageHeader/);
  assert.match(shellSource, /<main className=\{[^\n]*typography === "management" \? " site-management-scope"[^\n]*>[\s\S]*?<SiteAccountLayout heading=\{heading\}[\s\S]*?<\/main>/);
});

test("활성 사이트 UI의 h1부터 h6까지 승인된 의미 기반 타이포 역할만 사용한다", () => {
  for (const path of siteUiFiles) {
    const source = readFileSync(path, "utf8");
    const headings = source.match(/<(?:motion\.)?h[1-6]\b[^>]*>/g) ?? [];

    for (const heading of headings) {
      assert.match(
        heading,
        approvedHeadingRole,
        `${relative(projectRoot, path)}의 ${heading}에 승인된 타이포 역할이 없습니다.`,
      );
      assert.doesNotMatch(
        heading,
        /\b(?:text-(?:xs|sm|base|lg|xl|[2-9]xl)|font-(?:thin|light|normal|medium|semibold|bold|extrabold|black)|leading-|tracking-)/,
        `${relative(projectRoot, path)}의 ${heading}이 의미 역할과 임의 타이포 유틸리티를 함께 사용합니다.`,
      );
    }
  }
});

test("사이트 UI는 900 굵기와 임의 숫자 글자 크기를 사용하지 않는다", () => {
  for (const path of siteUiFiles) {
    const routePath = relative(projectRoot, path);
    const source = readFileSync(path, "utf8");

    assert.doesNotMatch(source, /\bfont-(?:black|extrabold)\b/, `${routePath}에 승인되지 않은 과도한 굵기가 있습니다.`);

    if (!visualPreviewFiles.has(routePath)) {
      assert.doesNotMatch(source, /\btext-\[[0-9][^\]]*\]/, `${routePath}에 토큰을 우회한 임의 글자 크기가 있습니다.`);
    }
  }
});

test("새 라우트 페이지는 숫자형 유틸리티 대신 의미 기반 글자 역할을 사용한다", () => {
  const rawTypeUtility = /\btext-(?:xs|sm|base|lg|xl|[2-9]xl)\b/;
  for (const path of siteUiFiles) {
    if (!path.startsWith(appRoot) || !path.endsWith("/page.tsx")) continue;
    assert.doesNotMatch(
      readFileSync(path, "utf8"),
      rawTypeUtility,
      `${relative(projectRoot, path)}가 의미 역할 대신 숫자형 글자 유틸리티를 사용합니다.`,
    );
  }
});

test("본문용 Tailwind 크기 유틸리티가 승인된 기초 토큰에 연결된다", () => {
  for (const [utility, token] of [
    ["xs", "100"],
    ["sm", "200"],
    ["base", "300"],
    ["lg", "400"],
    ["xl", "500"],
    ["2xl", "600"],
    ["3xl", "700"],
    ["4xl", "800"],
    ["5xl", "900"],
    ["6xl", "1000"],
    ["7xl", "1100"],
  ]) {
    assert.match(typographySource, new RegExp(`--font-size-${token}:`));
    assert.match(themeSource, new RegExp(`--text-${utility}: var\\(--font-size-${token}\\);`));
  }
});

test("사이트 본문 역할은 메뉴판 기초 크기와 독립적으로 가독성 하한을 유지한다", () => {
  for (const [token, size] of [["body", 16], ["body-lg", 18], ["body-sm", 14], ["caption", 13]]) {
    assert.ok(typographySource.includes(`--type-${token}-size: var(--site-type-${size});`));
  }
  for (const [token, size] of [["100", "0.75rem"], ["200", "0.875rem"], ["300", "1rem"]]) {
    assert.ok(typographySource.includes(`--font-size-${token}: ${size};`));
  }
  for (const [utility, token] of [["copy", "body"], ["support", "body-sm"], ["meta", "caption"]]) {
    assert.ok(themeSource.includes(`--text-${utility}: var(--type-${token}-size);`));
  }
  for (const path of siteUiFiles) {
    const routePath = relative(projectRoot, path);
    if (visualPreviewFiles.has(routePath)) continue;
    assert.doesNotMatch(readFileSync(path, "utf8"), /\btext-(?:xs|sm)\b/, `${routePath}는 사이트 본문 역할 대신 작은 기초 유틸리티를 사용합니다.`);
  }
});

test("읽기·컨트롤·강조 크기는 중복 없이 정해진 단계만 사용한다", () => {
  assert.deepEqual(SITE_READING_TYPE_STEPS, [13,14,16,18,20]);
  assert.deepEqual(SITE_CONTROL_TYPE_STEPS, [14,16]);
  assert.deepEqual(SITE_EMPHASIS_TYPE_STEPS, [24,28,32,36,44]);
  assert.deepEqual(SITE_TYPE_STEPS, [13,14,15,16,18,20,24,28,32,36,44]);

  const roles = new Map<string, (typeof SITE_TYPE_ROLES)[number]>(SITE_TYPE_ROLES.map(role => [role.key, role]));
  for (const key of ["body"]) {
    const role = roles.get(key);
    assert.deepEqual([role?.mobile, role?.tablet, role?.desktop], [16,16,16]);
  }
  for (const key of ["body-sm", "card-body", "dialog-body"]) {
    const role = roles.get(key);
    assert.deepEqual([role?.mobile, role?.tablet, role?.desktop], [14,14,14]);
  }
  for (const key of ["label", "control"]) {
    const role = roles.get(key);
    assert.deepEqual([role?.mobile, role?.tablet, role?.desktop], [14,14,14]);
  }
  assert.deepEqual(
    SITE_MANAGEMENT_TYPE_ROLES.map(role => [role.key, role.size]),
    [
      ["section-title", 24],
      ["subsection-title", 20],
      ["content-title", 18],
      ["item-title", 16],
      ["body", 16],
      ["body-sm", 14],
      ["label", 14],
      ["caption", 13],
      ["metric", 24],
    ],
  );
  for (const key of ["caption", "footnote", "card-detail"]) {
    const role = roles.get(key);
    assert.deepEqual([role?.mobile, role?.tablet, role?.desktop], [13, 13, 14]);
  }
  assert.doesNotMatch(siteDesignSource, /--type-(?:caption|card-detail)-size: var\(--site-type-13\)/);
  for (const removed of [17,22,26]) {
    assert.doesNotMatch(typographySource, new RegExp(`--site-type-${removed}:`));
    assert.doesNotMatch(siteDesignSource, new RegExp(`--site-type-${removed}\\)`));
  }
});


test("컴포넌트 밀도 조정은 사이트 탐색·페이지 제목·본문 크기를 축소하지 않는다", () => {
  const roles = new Map<string, (typeof SITE_TYPE_ROLES)[number]>(SITE_TYPE_ROLES.map(role => [role.key, role]));
  for (const [key, sizes] of [
    ["nav", [15,15,16]],
    ["display", [28,28,32]],
    ["page-title", [28,32,36]],
    ["section-title", [24,24,28]],
    ["subsection-title", [20,20,24]],
    ["content-title", [18,18,18]],
    ["item-title", [18,18,18]],
    ["page-description", [18,18,20]],
    ["body-lg", [18,18,20]],
    ["body", [16,16,16]],
  ] as const) {
    const role = roles.get(key);
    assert.deepEqual([role?.mobile, role?.tablet, role?.desktop], sizes, key);
    postcss.parse(typographySource).walkDecls(`--type-${key}-size`, declaration => {
      const selector = declaration.parent?.type === "rule" && declaration.parent.selector;
      if (selector === '.site-marketing-page[data-marketing-page="home"]' && key === "display") {
        assert.equal(declaration.value, "var(--site-home-hero-title-size)");
      } else if (selector === '.site-marketing-page[data-marketing-page="home"]' && key === "section-title") {
        assert.equal(declaration.value, "var(--site-home-section-title-size)");
      } else {
        assert.equal(selector, ":root", `${key} must not inherit a compact control scope`);
      }
      assert.doesNotMatch(declaration.value, /--(?:type-control-size|ui-field-font-size)/, key);
    });
  }
});

test("all semantic roles resolve to the reference steps at each breakpoint", () => {
  const css = postcss.parse(typographySource);
  for (const px of SITE_TYPE_STEPS) assert.ok(typographySource.includes(`--site-type-${px}: ${px / 16}rem;`));
  for (const [width, device] of [[390, "mobile"], [820, "tablet"], [1440, "desktop"]] as const) {
    const values = new Map<string, string>();
    css.walkRules(":root", rule => {
      const parent = rule.parent;
      if (parent?.type === "atrule") {
        const minimum = Number(parent.params.match(/min-width: (\d+)px/)?.[1]);
        if (width < minimum) return;
      }
      rule.walkDecls(decl => { values.set(decl.prop, decl.value); });
    });
    assert.equal(values.get("--site-home-section-title-size"), `var(--site-type-${SITE_HOME_SECTION_TITLE_POLICY[device]})`, `home chapter at ${width}`);
    for (const role of SITE_TYPE_ROLES) {
      assert.ok(SITE_TYPE_STEPS.includes(role[device]));
      const expected = role.key === "page-title" ? "--site-home-section-title-size" : `--site-type-${role[device]}`;
      assert.equal(values.get(`--type-${role.key}-size`), `var(${expected})`, `${role.key} at ${width}`);
    }
  }
  assert.equal(siteTypeSizeCss(2), "var(--site-type-13)");
  assert.equal(siteTypeSizeCss(999), "var(--site-type-44)");
  assert.equal(siteTypeSizeCss(15.2), "var(--site-type-15)");
});

test("공통 역할의 굵기·행간·자간은 라이브러리 표와 실제 CSS가 일치한다", () => {
  const roots = new Map<string, string>();
  const declarations = new Map<string, Map<string, string>>();
  const controls = readFileSync(join(projectRoot, "styles/ui-system.css"), "utf8");
  for (const source of [typographySource, controls]) postcss.parse(source).walkRules(rule => {
    if (rule.selector === ":root" && rule.parent?.type === "root") rule.walkDecls(decl => { roots.set(decl.prop, decl.value); });
    for (const selector of rule.selectors ?? []) {
      const values = declarations.get(selector) ?? new Map<string, string>();
      for (const node of rule.nodes ?? []) if (node.type === "decl") values.set(node.prop, node.value);
      declarations.set(selector, values);
    }
  });
  const resolved = (value: string | undefined): string | undefined => {
    const token = value?.match(/^var\((--[\w-]+)\)$/)?.[1];
    return token ? resolved(roots.get(token)) : value;
  };
  for (const role of SITE_TYPE_ROLES) {
    const values = declarations.get(`.${role.className}`);
    assert.equal(Number(resolved(values?.get("font-weight"))), role.weight, `${role.key} weight`);
    assert.equal(Number(resolved(values?.get("line-height"))), role.lineHeight, `${role.key} leading`);
    const tracking = resolved(values?.get("letter-spacing"));
    assert.ok(typeof tracking === "string" && tracking.endsWith("em"), `${role.key} tracking is font-relative`);
    assert.equal(parseFloat(tracking), parseFloat(role.letterSpacing), `${role.key} tracking`);
  }
  assert.match(controls, /\.site-button:is\(\.site-button-lg\.site-button-primary, \[data-purpose="primary-action"\]\) \{\s*font-size: var\(--type-primary-button-size, var\(--type-primary-control-size\)\);/);
  assert.match(controls, /body:has\(\[data-site-header\]\) \{[^}]*--type-primary-button-size: var\(--site-type-16\);/);
  assert.match(siteDesignSource, /\.site-tabs-outline\[data-purpose="state"\]\.site-tab-size-lg \{[^}]*--site-tab-height: var\(--ui-control-height-header\);[^}]*--site-segment-font: var\(--type-control-size\);/);
  assert.match(typographySource, /@media \(min-width: 1024px\) \{[\s\S]*?--type-primary-control-size: var\(--site-type-16\);/);
  assert.match(siteDesignSource, /\.site-management-scope\s*\{[^}]*--type-primary-control-size: var\(--type-control-size\);/);
  assert.match(siteDesignSource, /\.site-page-tabs\[data-purpose="page"\]:is\(\.site-tab-size-md, \.site-tab-size-lg\) \{[^}]*--site-tab-font: var\(--site-type-18\);[^}]*--site-tab-height: var\(--ui-control-height-header\);/);
  assert.equal(SITE_TYPE_ROLES.find(role => role.key === "price")?.weight, 700);
});

test("사이트 행간·자간은 명시적인 사이트 역할에만 적용하고 메뉴판 기초와 body를 바꾸지 않는다", () => {
  postcss.parse(typographySource).walkRules(rule => {
    if (rule.selector === ":root") return;
    if (!rule.nodes.some(node => node.type === "decl" && ["font-weight", "line-height", "letter-spacing"].includes(node.prop))) return;
    for (const selector of rule.selectors ?? []) assert.match(selector, /^\.(?:type-|site-|text-)/);
  });
  assert.doesNotMatch(typographySource, /--menu-|\.(?:menu-typography|aube-table-root|cafe-a-)/);
  const menuDirs = [join(componentsRoot, "menu-templates"), join(componentsRoot, "public-menu")];
  for (const dir of menuDirs) for (const file of collectTsxFiles(dir)) {
    const source = readFileSync(file, "utf8");
    const attributes = source.match(/className=(?:"[^"]*"|'[^']*'|\{`[^`]*`\})/g) ?? [];
    for (const attribute of attributes) for (const role of SITE_TYPE_ROLES) {
      assert.doesNotMatch(attribute, new RegExp(`\\b${role.className}\\b`), `${relative(projectRoot, file)} uses site role ${role.className}`);
    }
  }
});

test("global wide tokens match the policy displayed in both library views", () => {
  const layout = readFileSync(join(projectRoot,"app/layout.tsx"),"utf8");
  const globals = readFileSync(join(projectRoot,"app/globals.css"),"utf8");
  assert.match(layout,/import "\.\/globals\.css"/);
  assert.match(globals,/@import "\.\.\/styles\/typography\.css"/);
  const wide = new Map<string,string>();
  postcss.parse(typographySource).walkAtRules("media", rule => {
    if (rule.params !== `(min-width: ${SITE_WIDE_TYPE_POLICY.startWidth}px)`) return;
    rule.walkDecls(decl => { if (decl.prop.startsWith("--site-type-")) wide.set(decl.prop,decl.value); });
  });
  assert.equal(wide.size,SITE_TYPE_STEPS.length);
  for (const base of SITE_TYPE_STEPS) {
    const match = wide.get(`--site-type-${base}`)?.match(/^clamp\(([\d.]+)rem, calc\(([\d.]+)rem \+ ([\d.]+)vw\), ([\d.]+)rem\)$/);
    assert.ok(match);
    const [,minimum,fixed,fluid,maximum] = match.map(Number);
    for (const width of [1600,1920,2560,2600,3440,7680]) {
      const actual = Math.min(maximum*16, Math.max(minimum*16,fixed*16+fluid*width/100));
      assert.ok(Math.abs(actual-base*getSiteWideTypeScale(width))<.0001,`${base}px at ${width}`);
    }
  }
  for (const path of ["DesignFoundations.tsx","SiteComponentGallery.tsx"]) {
    assert.match(readFileSync(join(componentsRoot,"design-system",path),"utf8"),/<WideScreenRules /);
  }
});

test("neutral text remains readable on every shared light surface", () => {
  const controls = readFileSync(join(projectRoot, "styles/ui-system.css"), "utf8");
  const color = (name: string) => {
    const hex = controls.match(new RegExp(`--ui-${name}: (#[0-9a-f]{6})`))?.[1];
    assert.ok(hex, `missing neutral color ${name}`);
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  };
  for (const ink of ["text", "text-muted", "text-subtle"]) for (const surface of ["surface", "surface-muted", "surface-soft"]) {
    assert.ok((color(surface) + .05) / (color(ink) + .05) >= 4.5, `${ink} on ${surface} must remain readable`);
  }
});


test("UI CSS cannot introduce private or fluid font sizes outside the reference scale", () => {
  const graphicClasses = new Set([...readFileSync(join(projectRoot, "components/marketing/MarketingVisual.tsx"), "utf8").matchAll(/styles\.([A-Za-z0-9_]+)/g)].map(match => match[1]));
  const failures: string[] = [];
  function walk(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name);
      const local = relative(projectRoot, file);
      if (entry.isDirectory()) { if (!/menu-templates|public-menu|original-pages/.test(local)) walk(file); continue; }
      if (!file.endsWith(".css") || ["app/globals.css", "styles/fonts.css", "styles/theme.css", "styles/tailwind.css"].includes(local)) continue;
      const sheet = postcss.parse(readFileSync(file, "utf8"));
      if (local !== "styles/typography.css") sheet.walkDecls(/^--site-type-\d+$/, decl => { failures.push(`${local} overrides shared ${decl.prop}`); });
      sheet.walkDecls("font-size", decl => {
        const selector = decl.parent?.type === "rule" ? decl.parent.selector : "";
        const graphic = (local === "components/marketing/marketing.module.css" && selector.split(",").every(part => [...part.matchAll(/\.([A-Za-z0-9_-]+)/g)].some(match => graphicClasses.has(match[1]))))
          || (local === "app/components/home/TabletTemplateCarousel.module.css" && decl.value.includes("cqw"))
          || (local === "app/components/layout/Footer.module.css" && selector === ".wordmark");
        if (!graphic && decl.value !== "var(--ui-field-font-size)" && !/^(var\(--(?:type-|site-type-|site-tab-|site-segment-)|inherit$|initial$|unset$)/.test(decl.value)) failures.push(`${local} ${selector}: ${decl.value}`);
      });
    }
  }
  for (const directory of ["app", "components", "styles"]) walk(join(projectRoot, directory));
  assert.deepEqual(failures, []);
});


test("reading UI cannot use off-scale large utilities or private numeric type sizes", () => {
  for (const path of siteUiFiles) {
    const routePath = relative(projectRoot, path);
    if (visualPreviewFiles.has(routePath)) continue;
    assert.doesNotMatch(readFileSync(path, "utf8"), /\btext-(?:3xl|5xl|6xl|7xl|8xl|9xl)\b/, `${routePath} introduces an off-scale type utility`);
  }
});


test("animated home uses one title style while the larger hero role remains available", () => {
  assert.deepEqual([SITE_HOME_HERO_TITLE_POLICY.mobile, SITE_HOME_HERO_TITLE_POLICY.tablet, SITE_HOME_HERO_TITLE_POLICY.desktop], [32,44,56]);
  const source = readFileSync(join(projectRoot, "components/marketing/MarketingPages.tsx"), "utf8");
  const home = source.slice(source.indexOf("export function MarketingHome"));
  assert.doesNotMatch(home, /titleRole="hero"/);
  assert.match(home, /data-marketing-page="home"/);
  assert.deepEqual(Object.values(SITE_HOME_SECTION_TITLE_POLICY), [28, 32, 36]);
  assert.match(typographySource, /\.site-marketing-page\[data-marketing-page="home"\]\s*\{[^}]*--type-section-title-size: var\(--site-home-section-title-size\);/);
  assert.match(home, /<HomeHeroMotion \/>/);
  const motion = readFileSync(join(projectRoot, "components/marketing/HomeHeroMotion.tsx"), "utf8");
  assert.match(motion, /Heading=chapter===0\?"h1":"h2"/);
  assert.match(motion, /<Heading className="type-section-title">\{scene.title\}<\/Heading>/);
  assert.match(readFileSync(join(projectRoot, "components/layout/SitePageHeader.tsx"), "utf8"), /titleRole === "hero" \? "type-display" : "type-page-title"/);
  assert.match(typographySource, /--site-home-hero-title-size: clamp\(3\.5rem, calc\(2\.8rem \+ \.7vw\), 3\.9375rem\)/);
});

test("공식 사이트의 주요 제목과 소개 문장은 화면 폭별 공통 위계를 따른다", () => {
  const css = postcss.parse(typographySource);
  const titleRoles = SITE_TYPE_ROLES.filter(role => "tabletLetterSpacing" in role);
  for (const role of titleRoles) {
    assert.equal(role.weight, 700);
    assert.equal(role.lineHeight, 1.28);
    assert.equal(role.tabletLetterSpacing, "-0.05em");
  }
  css.walkRules(".site-marketing-page", rule => {
    assert.ok(!rule.nodes.some(node => node.type === "decl" && node.prop.endsWith("-size")));
  });
  const breakpoint = css.nodes.find(node => node.type === "atrule" && node.params === "(min-width: 768px)");
  assert.match(breakpoint?.toString() ?? "", /--site-tracking-title: -0\.05em;/);
  const description = SITE_TYPE_ROLES.find(role => role.key === "page-description")!;
  const lead = SITE_TYPE_ROLES.find(role => role.key === "body-lg")!;
  const body = SITE_TYPE_ROLES.find(role => role.key === "body")!;
  const title = SITE_TYPE_ROLES.find(role => role.key === "page-title")!;
  const section = SITE_TYPE_ROLES.find(role => role.key === "section-title")!;
  for (const device of ["mobile", "tablet", "desktop"] as const) {
    assert.ok(title[device] > section[device]);
    assert.ok(section[device] > description[device]);
    assert.equal(description[device], lead[device]);
    assert.ok(lead[device] > body[device]);
  }
});

test("management hierarchy separates major titles, working headings and supporting copy without changing public fonts", () => {
  const roles = new Map(SITE_MANAGEMENT_TYPE_ROLES.map(role => [role.key, role]));
  assert.equal(roles.get("section-title")?.weight, 600);
  assert.equal(roles.get("subsection-title")?.weight, 600);
  assert.equal(roles.get("content-title")?.weight, 600);
  assert.equal(roles.get("body")?.weight, 400);
  assert.equal(roles.get("metric")?.weight, 600);
  assert.equal(SITE_MANAGEMENT_FONT_POLICY.family, "Pretendard");
  assert.match(typographySource, /--font-family-site-ui: "ArtiMenu Site Latin"/);
  assert.match(typographySource, /--font-family-management-ui: "Pretendard"/);
  assert.match(siteDesignSource, /\.site-management-scope\s*\{[^}]*--font-family-site-ui: var\(--font-family-management-ui\)/);
  assert.match(siteDesignSource, /\.site-management-scope\s*\{[^}]*font-variant-numeric: tabular-nums/);
  assert.match(siteDesignSource, /--site-leading-reading-support: 1\.5/);
  assert.match(siteDesignSource, /--site-weight-section-title: var\(--font-weight-semibold\)/);
});


test("헤더 레이어는 주메뉴보다 작은 탐색과 주메뉴 이하의 계정 제목을 쓴다", () => {
  const role = (key: string) => SITE_TYPE_ROLES.find(item => item.key === key)!;
  const nav = role("nav"), layer = role("menu-nav"), title = role("menu-title");
  assert.equal(layer.desktop, 14);
  assert.ok(layer.desktop < nav.desktop);
  assert.ok(title.desktop <= nav.desktop);
  assert.equal(title.weight, 600);
  assert.equal(layer.weight, 500);
  const account = readFileSync(join(componentsRoot, "account/AccountMenuPanel.tsx"), "utf8");
  assert.match(account, /className="type-menu-title"/);
  assert.doesNotMatch(account, /type-content-title/);
});
