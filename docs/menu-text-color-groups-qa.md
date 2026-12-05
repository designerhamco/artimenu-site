# Shared text color groups — 2026-10-24

The catalog preview and menu editor share saved `design.textColors`. Basic keeps six optional groups. Dining exposes eight: pageTitle and price are independent; supporting owns page/category/product descriptions, secondary names and course price guidance. sectionDescription remains decode-only compatibility, with existing supporting ink preferred and v3 edits/reset removing the obsolete field. Category headings/ornaments remain independent. These current Dining roles supersede older combined references below.

| Control | Ownership |
| --- | --- |
| 가게명 | Store text identity |
| 가게 설명·안내 | Store description and notices physically inside the representative surface |
| 카테고리명 | Category headings and ornaments; Basic also owns category descriptions and separate price-option labels |
| 페이지 제목 (Dining) | Body-page titles and Order/Call accent |
| 메뉴 기본정보 (Basic) | Product/featured name, selling price and price explanation |
| 상품명 (Dining) | Item names |
| 가격 (Dining) | Course/menu/option prices |
| 메뉴 설명 (Basic) | Secondary names and product descriptions |
| 페이지·카테고리·메뉴 설명 (Dining) | Page/category/product descriptions, secondary names and course price notes |
| 하단 안내·위젯 | Menu-area notices and widget title/body |

Missing groups preserve the original native/legacy role colors. Representative image/placeholder featured names and prices retain white, descriptions white at 82%; chips and sold-out attenuation remain independent. Price notes such as ICE ONLY follow product ink, while real option labels follow category ink. Legacy five-group settings preserve their combined notice/widget color until edited; new six-group edits use `textColorGroupsVersion: 2` so an absent/reset information color stays native. New color changes do not rewrite font roles, sizes, weights, spacing, customer content or image geometry. Old three-group preview URLs remain supported. The form validator rejects invalid colors before persistence, preserves unrelated Design JSON and supports older forms without the new controls. Both typography/design reset paths clear the new explicit overrides. There is no customer-data migration or schema change.

Original time-sale prices use the local selling-price hue blended at 60% concentration with the local panel background. The concentration increases until 4.5:1 contrast is reached where the chosen price hue permits it; the final fallback retains the selected price hue. Featured prices use the existing dark photo fade. Strike-through and text sizes are unchanged. Countdown character updates do not trigger the color observer.

## Verification

- Unit suite: 831 passing, including validation, JSON save/read/reset, preview isolation, legacy role preservation, default product/description separation and original-price contrast.
- TypeScript and Production build passed. ESLint has no errors; the two existing unused-variable warnings are unrelated.
- Production-build DOM matrix: 39 Basic cases (six list/album defaults plus seven designer templates at actual 1280 × 720 PC, 1180 × 820 tablet and 390 × 844 mobile). All available brand/category/option/product/price/price-note/secondary/description/representative/widget fields matched their selected color, with no horizontal overflow.
- Narrow/wide mobile: seven native templates each at actual 320 × 844 Korean and 430 × 844 English; no secondary-color mismatch or horizontal overflow.
- Independence checks: MOCHA FOREST, LOOP BAGEL and ROSY ORANGE, each with no override and one of menu-description, representative-description, product and category overrides. Neighboring groups retained their native colors.
- Notices: top-row notices use the representative color; ordinary menu-footer notices use the menu-description color. ROSY mobile notices inside the representative block use its representative color.
- The picker leaves iframe colors unchanged until Apply; reset removes the temporary override from the preview URL. Menu editor restores saved colors in its controls and uses the same staged picker.
- Dining A/B cover text and Dining B course/product/price-description text follow the same groups. The former duplicate cover-description picker is replaced by the representative-description group; old saved cover colors remain compatible.
- Basic Order follows category ink. Current Dining Order/circular Call use page-title ink; rectangular Call text/border use that same ink.
- Production QA fixture remains 404. The local fixture never reads or writes a customer menu.

Preview labels now read “이미지·텍스트칩 라운드” and “가게명·가게 설명 정렬”. The radius scope is shown once; the old duplicate labels and radius/alignment footer copy are removed. Radius behavior, logo handling and featured-product left alignment are unchanged.

Sample-only DOM records were saved outside the worktree under `/private/tmp/menu-color*.json` and `/private/tmp/menu-colors*.json` for this verification session. Live release verification is recorded in the pull request/task result.

## 2026-10-24 color ownership correction

- A price token now carries its source kind: real option or price note. Identical text such as HOT can belong to either source; classification never guesses from the displayed wording. Category ink reaches only actual option labels. Price notes (for example ICE ONLY) use product ink.
- The representative photo/placeholder caption owns local white variables for both the explicit six-group scheme and legacy typography colors. Name/price remain white; description remains 82% white. The existing sold-out attenuation and independently chosen chip colors remain intact.
- Menu-area notices and widget title/body share the new information group. Description-only edits leave them unchanged; information-only edits leave descriptions and representative notices unchanged. Old five-group saved/preview colors retain their former appearance until explicitly edited. Both reset actions also remove the group-version marker.
- Final Production build, 831 tests, and changed-file ESLint pass. A token regression covers same-text note/option distinction, hidden-option fallback and category columns. Serialization covers independent information save/read/reset and legacy settings. Editor component rendering includes the sixth submitted control.
- Actual DOM matrix: 39 cases at 1280×720 PC, 1180×820 tablet and 390×844 mobile, spanning six neutral defaults and seven native designs. Verified 192 price notes, 18 rendered featured captions, 72 widget text nodes and 68 notice blocks against their expected owner colors; zero mismatch or horizontal overflow.
- Independent-edit comparisons: 40 baseline/supporting-only/information-only/category-only cases, spanning first-column, top-row, upper-left, MOCHA FOREST and ROSY ORANGE at tablet/mobile sizes. Neighbor groups, including representative notices, retained their baseline colors.
- Narrow/wide mobile: all seven native designs at actual 320×844 Korean and 430×844 English; all selected owner colors correct and zero horizontal overflow.
- The new information picker was exercised through its HEX field and Apply button: the iframe URL stayed unchanged during staging, then only menu notices/widget copy received the selected color. Native descriptions and white featured copy stayed intact. Dining A/B cover colors remained correct. No customer record was saved during verification.

Sample evidence is under `/private/tmp/price-note-color-matrix.json` and `/private/tmp/price-color-independence.json` for this session.

## Category ownership — 2026-11-01

2026-11-25 approved extension: Basic common decorations retain this automatic ownership by default and can explicitly override only the chosen stroke through **직접 지정**. Heading/description text and all other lines retain their own ink. **기본색 유지** restores the existing link. See `docs/basic-menu-decorations-contract.md`; the current rendered checks are in `scripts/qa-menu-decorations.mjs`.

Category descriptions move from menu-area supporting ink to the actual category-heading ink. Category-owned lines and ornaments above/below/beside a heading share that exact ink through `currentColor`, including REAL MATCHA's underline, retained category dividers, Dining course rules and Display category rules. Basic description hooks also cover retained shared preview/multi-page primitives. Existing supporting overrides no longer recolor category descriptions. Description fonts, sizes, line heights, spacing and unrelated colors remain independent.

The rendered-design sampler excludes category descriptions when reading the menu-description picker default. New standalone category ornaments use `data-menu-category-decoration`; future template authors must preserve this ownership as specified in AGENTS.md and the shared spacing contract. No new saved field or customer-data migration is required.

Validation: `npm test` (979 passing), TypeScript, changed-file ESLint, `check:site-ui` and Production build passed. `scripts/qa-category-ink.mjs` exercises all 19 active Basic/Dining designer/default/list/album designs with descriptions explicitly enabled, using actual DOM viewports after fonts/layout settle. It compares category descriptions and painted rules to actual heading ink, checks category/supporting independence, native picker defaults and unchanged description typography, and includes legacy/reset/category-only plus narrow/wide Korean/English cases. Display's four visible category rules were separately checked against their heading ink at 1920×1080. Browser traffic rejects API writes.

Final Production-build matrix: 152/152 passed, zero page errors, zero API writes and no horizontal overflow. Actual viewports were PC 1440×900, tablet 1180×820 and mobile 390×844, plus seven native Basic designs at 320×844 Korean / 430×932 English. Paired category/supporting comparisons preserve product-description ink, description font size/line height and the supporting picker's native color. Legacy category colors, category-only edits and reset/native palettes also passed. Evidence: `/private/tmp/category-ink-complete/report.json` and REAL MATCHA screenshots in the same folder.

## Current viewing-option names — 2026-11-01

Keep the released labels: 가게명 / 카테고리명 / 메뉴 기본정보 / 가게 설명·안내 / 메뉴 설명 / 하단 안내·위젯. The category rule adds category descriptions and ornaments to 카테고리명; 메뉴 설명 owns secondary names and product descriptions. Internal six-group keys and saved JSON remain unchanged. Catalog and editor share `MENU_TEXT_COLOR_LABELS`; browser checks and this ownership table use those same current names.


## Dining cover ownership — 2026-11-10

Dining cover description and notices 1/2/3 use representative ink (가게 설명·안내), including its legacy cover-description fallback. Dining information ink is labeled 위젯 and controls only widget title/body. Catalog and editor use the same context-aware label helper. Basic retains 하단 안내·위젯 and all existing notice ownership; no saved field/key or customer data is migrated. Native color sampling includes cover notices when the description is absent.

## Mobile representative-surface notice ownership — 2026-11-13

The shared `data-menu-mobile-representative` boundary includes centered top-row mobile notices. They use representative ink even if information ink is also explicitly set. Left-logo notices remain in the menu footer and keep information ink. This corrects the missed mobile boundary without moving notices, changing saved color keys, or automatically selecting new colors. The full surface and both explicit groups are checked by `scripts/qa-mobile-representative-surfaces.mjs`.

## Product separator ownership — 2026-11-17

Van Gogh product separators follow the menu-description/supporting color, including custom saved/preview values and description-hidden states. Category rules remain category-owned. Test these inks independently with distinct supporting, category and product/price colors; compare the actual separator pseudo-element with product descriptions. Separators must occur only between same-category products in one physical column, centered inside the existing gap, with no terminal/orphan lines or added height. Verify PC/tablet grouped and fill layouts, narrow/wide mobile, multi-line/image/promotion rows and excluded-template defaults.

Run `node scripts/qa-van-gogh-item-separators.mjs`; set `VAN_GOGH_SEPARATOR_QA_BASE` for a different server, or `VAN_GOGH_SEPARATOR_QA_SMOKE=1` for deployment checks. The report records actual viewport sizes, each rule and gap, and zero layout-height change when rule paint is disabled. Mobile image rows are exercised; native PC/tablet keep their existing image suppression.

## 2026-11-19 time-sale accent regression

The legacy saved supporting-text selector must not recolor sale messages, deadlines, remaining time or digital countdowns. Their ink (including the clock and digits) follows the associated promotion-chip background, with saved/preview chip overrides authoritative. The supporting role still controls their typography. `scripts/qa-time-sale-color-contract.mjs` compares computed browser colors on Basic standard/native designs and repeats the assertion with a saved supporting-color override; custom preview chip colors are checked independently. Catalog thumbnails are regenerated after the correction.

베이직 기본 디자인의 리스트형·앨범형 기간할인 문구와 카운트다운은 2026-11-19 승인 기준으로 Pretendard는 900, 다른 선택 서체는 해당 패밀리의 최대 제공 굵기를 사용한다. 단일 굵기 서체는 합성 없이 그 굵기를 유지한다. 설명 글자의 크기·서체 선택과 칩 배경색을 따르는 문구색은 기존 규칙을 적용한다. 기본 Pretendard 검사는 900을 확인하고, `scripts/qa-basic-sale-fonts.mjs`는 다른 서체의 실제 최대 굵기 파일도 확인한다.
