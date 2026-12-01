# 아티메뉴 Basic 초기 엔진 규칙 (과거 기록)

> Historical engine baseline. The canvas-fit/shrink/fill candidate and bottom-widget rules below describe retained earlier engines, not the current active Basic contained-reading policy. Start with [template-docs-index.md](../../template-docs-index.md), [template-spacing-contract.md](../../template-spacing-contract.md) and [menu-template-architecture.md](../../menu-template-architecture.md). Current layout modes retain their registered names/default; do not restore obsolete measurement, docking or skin assumptions from this record.

## 1. Purpose

This document records the current CafeA behavior and uses it as the baseline for future ArtiMenu Basic templates.

The goal is to make future Basic templates, such as CafeB or CafeC, reuse the verified Basic layout engine rules and change only the visual skin tokens and sample data when the structure is compatible.

This is a documentation baseline, not a refactor. Current CafeA code still mixes engine logic and skin styling across `components/menu-templates/CafeDesignA.tsx` and `app/globals.css`.

## 2. Current baseline: CafeA

CafeA is the current stable Basic template baseline.

Current baseline files:

- Renderer and fit/fill logic: `components/menu-templates/CafeDesignA.tsx`
- Desktop/mobile visual tokens: `app/globals.css`
- Basic layout mode order and default: `lib/menu-layout-modes.ts`
- Template capabilities: `lib/template-capabilities.ts`
- Starter/reset data flow: `lib/menu-starter-presets.ts`
- Demo data: `lib/template-demo-data/cafe-design-a.ts`
- Badge visuals: `lib/template-badge-styles.ts`
- Typography preset connection: `lib/template-typography-presets.ts`
- Preview layout query handling: `app/templates/[templateKey]/preview/page.tsx`
- Editor layout mode UI: `components/mypage/menu-editor/MenuManagementSection.tsx`

CafeA desktop/tablet uses a fixed-height board at `lg` and above. Mobile uses a separate `lg:hidden` vertical-scroll layout. Desktop fit/fill is not applied strongly to mobile.

## 3. Layout modes

Basic templates expose two customer-facing layout modes:

- `orderedBalancedFit`: 묶음형 자동 배치
- `orderedFit`: 채움형 배치

`orderedBalancedFit` is the Basic default. `orderedFit` is the secondary option. This order is defined by `BASIC_LAYOUT_MODE_ORDER` in `lib/menu-layout-modes.ts`, and the default is `BASIC_DEFAULT_LAYOUT_MODE = "orderedBalancedFit"`.

Existing saved values must be respected. Missing, invalid, or legacy layout values should fall back to `orderedBalancedFit` through `BASIC_LAYOUT_MODE_ALIASES` and `normalizePcTabletLayoutMode` instead of forcing a data rewrite.

### orderedBalancedFit / 묶음형 자동 배치

Engine rules:

- Preserve category registration order.
- Preserve item order inside each category.
- Keep category blocks intact.
- Do not split a category block across columns.
- Use contiguous category partitions.
- Every column must start with a category block, not an orphan menu item.
- All columns share the same `fontScale` and `gapScale`.
- The selected column count is an output of the scoring process, not the goal.

### orderedFit / 채움형 배치

Engine rules:

- Preserve registration order.
- Use CSS multi-column flow.
- Menu/category flow may continue into the next column.
- Use `column-fill: auto` and `break-inside` behavior.
- Treat the first column as the primary visual fill column.
- All columns share the same `fontScale` and `gapScale`.

Internal legacy values such as `balanced` or `balancedExperimental` may still exist for fallback/preview compatibility, but they are not the current customer-facing Basic standard.

## 4. Fit presentation safety

Desktop fit engines measure multiple column, font, and spacing candidates against the live DOM. Those intermediate candidates must never be exposed as a customer-visible animation.

- Keep the desktop board mounted so measurements remain real, but cover it with the fit-presentation layer until the layout is safe.
- Reset presentation to `loading` when the board style, fitted menu size, viewport, image load, font readiness, or fit state changes.
- Wait for a quiet stabilization window, then run `getCafeAActualDomCropMeasurement` against the final rendered DOM.
- Reveal the board only as `data-fit-presentation-state="ready"` when actual crop is false.
- If the chosen candidate crops, probe the interval between the readable safety floor and that candidate and commit the largest non-cropping font-and-gap scale. Do not use a coarse fixed reduction step or stretch spacing independently from typography.
- If crop remains after the recovery grace period, use the exceptional `reload` recovery state, keep the clipped menu hidden, and provide an explicit refresh action that reruns the calculation. This is not an acceptable fitted result; every supported template must reach `ready` in regression QA.
- Mobile keeps its independent scrolling layout and does not wait for desktop fit.
- Mocha Forest uses the full DOM-crop validation pass but skips the second final-fill boost. Running both optimizers made them compete and prolonged settling without improving the safe result.

## 5. Shared visual shell rules

Within the same template, layout modes may use different algorithms, but they must share the same visual shell.

Shared shell rules:

- Same outer wrapper structure.
- Same desktop board/container structure.
- Same mobile scroll policy.
- Same page padding rhythm unless a documented mode-specific correction exists.
- Same menu area width policy.
- Same column gap rhythm.
- Same category gap rhythm.
- Same category title to first item gap rhythm.
- Same menu row rhythm.
- Same menu name, secondary name, description, price, and chip hierarchy.
- Same text-to-divider rhythm.
- Same chip-to-price rhythm.
- Same divider line style.
- Same badge/chip visual language.

The layout mode can change how content is distributed. It must not make the template look like a different design.

Current CafeA note: `orderedFit` has a slightly wider board padding correction in CSS. This is stable today, but it should be documented as a CafeA-specific correction, not silently copied as a Basic-wide default.

## 6. CafeA current tokens and behavior

CafeA desktop tokens currently live mostly in `app/globals.css`.

Important CSS variables and behaviors:

- Desktop board padding baseline: `--board-padding: clamp(30px, 4vmin, 64px)`
- Desktop fixed rail width: `--fixed-column-width: clamp(280px, 26vw, 420px)`
- Desktop menu column gap: `--menu-board-column-gap: clamp(36px, 3.3vw, 60px)`
- Desktop board uses left fixed rail plus right menu area.
- Column gap uses `calc(var(--menu-board-column-gap) * var(--fit-menu-gap-scale))`.
- `orderedFit` applies a slightly larger board padding correction.
- `orderedBalancedFit` applies its own menu typography/visual scale correction.

CafeA base typography hierarchy:

- Category title: `--cafe-a-category-title-size`
- Menu title: `--cafe-a-menu-title-size`
- Meta/secondary name: `--cafe-a-menu-meta-size`
- Description: `--cafe-a-menu-description-size`
- Price: `--cafe-a-price-size`

Current base values are approximately:

- Category title: `1.1875rem`
- Menu title: `1rem`
- Meta/secondary: `0.75rem`
- Description: `0.8125rem`
- Price: `1.0625rem`

Desktop mode-specific multipliers are applied in CSS, so the hierarchy is stable but not yet fully expressed as a clean engine-level token contract.

CafeA badge/chip behavior:

- Badge visuals use the CafeA preset in `lib/template-badge-styles.ts`.
- Price option chips are rendered by the CafeA renderer.
- Public price options are capped by `maxPriceOptionsPerItem`.
- CafeA currently uses `maxPriceOptionsPerItem: 3`.

CafeA capability state:

Enabled:

- `priceOptions`
- `itemBadges`
- `categoryDescription`
- `itemDescription`
- `featuredItemHero`

Disabled:

- `menuItemImages`
- `logoImage`
- `originInfo`
- `itemTraits`

CafeA starter/sample data is skin data, not engine logic.

## 7. Fit/fill and density rules

Basic fit/fill principles:

- Desktop/tablet should avoid crop.
- Desktop/tablet should avoid page scroll.
- Horizontal overflow is not allowed.
- Bottom fill is optimized after safety.
- Mobile keeps vertical scroll.
- All columns in a layout share the same `fontScale` and `gapScale`.
- Do not use per-column scale.
- Do not hide crop with `overflow-hidden` and treat it as success.

CafeA current behavior:

- Density is based on visible content volume, including item count.
- `fontScale` controls typography scale.
- `gapScale` controls gap rhythm.
- `orderedBalancedFit` measures visible item/text/price/content bottom gaps in more detail.
- `orderedFit` focuses primarily on the primary column bottom gap.
- Both modes use actual DOM measurement and fallback safety checks.

Safe fit/fill principle:

Fit/fill should be handled inside typography, row rhythm, and gap density. It should not repeatedly change page padding, visual shell ratio, or core column ratio just to chase a target column count.

Current and future engine reinforcement:

- CafeA now measures explicit right-edge per-element safety for menu names, secondary names, prices, price tokens, badges/chips, and category titles.
- The shared right-edge safety threshold is `BASIC_RIGHT_EDGE_SAFETY_GAP_PX = 8` in `lib/basic-template-constants.ts`.
- Future Basic templates should reuse the same right-edge safety check instead of relying only on scroll width.
- Do not rely only on `documentScrollWidth === clientWidth`.
- Do not rely only on `pageScroll === false`.
- Confirm the last visible item, price, and category block are inside the board.

Policy constants centralized in this stage:

- `BASIC_DEFAULT_LAYOUT_MODE` and `BASIC_LAYOUT_MODE_ORDER` stay in `lib/menu-layout-modes.ts`.
- `BASIC_LAYOUT_MODE_ALIASES` stays in `lib/menu-layout-modes.ts`.
- `BASIC_RIGHT_EDGE_SAFETY_GAP_PX` lives in `lib/basic-template-constants.ts`.
- QA viewport lists live in `lib/basic-template-constants.ts`.

Values intentionally not centralized yet:

- CafeA page padding, column gap, category gap, row gap, and CSS layout variables.
- CafeA font scale, gap scale, candidate scale, fit/fill scoring, and density threshold values.
- CafeA visual skin tokens such as cover rail, divider, badge/chip, and typography multipliers.

## 8. Crop/overflow/ellipsis safety rules

Success requires visible content to be inside the board, not merely hidden.

Required safety checks for Basic templates:

- No vertical crop.
- No horizontal overflow.
- No desktop page scroll.
- No clipped final menu item.
- No clipped price token.
- No clipped category heading.
- No orphan category title without visible items in `orderedBalancedFit`.
- No ellipsis as a normal layout solution.

CafeA already has strong bottom crop and clipping checks through actual DOM measurement in `CafeDesignA.tsx`. It also checks scroll dimensions, rendered rectangles, and explicit right-edge safety metrics. Future templates should preserve this check before treating a candidate as safe.

## 9. Capability rules

Basic engine code should read template capability rules instead of assuming all features exist.

Reusable capability-driven behavior:

- Price option rendering must respect `maxPriceOptionsPerItem`.
- Badges must render only when `itemBadges` is enabled.
- Category descriptions must render only when `categoryDescription` is enabled.
- Item descriptions must render only when `itemDescription` is enabled.
- Featured hero behavior must render only when `featuredItemHero` is enabled.
- Unsupported image/logo/origin/trait features must not leak into the template.

Current CafeA capability rules are defined in `lib/template-capabilities.ts`.

## 10. Engine vs skin separation

CafeA is not yet extracted into a shared Basic engine package. In this stage, `components/menu-templates/CafeDesignA.tsx` marks the main engine-candidate and CafeA-skin-candidate sections with lightweight comments only. This is a visual no-op refactor: it documents reuse boundaries without changing layout behavior.

### Basic common engine

Active single-page menu rows anchor prices to the product name's **first baseline**, not the vertical center of the full copy block. Secondary names, descriptions, wrapped chips, time-sale messages and thumbnails must not move the price beside a lower line. Image content shells use the same rule. Category-level price-option headers and price rails remain unchanged; stacked option discounts keep their internal layout. The scoped single-page CSS follows skin overrides, including Sunday's hidden desktop thumbnails. Display, multi-page and featured-image overlays retain their separate layouts. Browser QA measures the first inline text rectangle, not the entire multiline heading/copy box.

Scope, local-only regression fixtures and checked/unchecked stress cases are recorded in `docs/menu-price-alignment-qa.md`.

These should be reusable across compatible Basic templates:

- Layout mode handling.
- `orderedBalancedFit` category block partition.
- `orderedFit` multi-column flow.
- Crop/overflow/page-scroll defense.
- Mobile scroll policy.
- Visible/sort-order filtering.
- Price rendering priority.
- Price option max policy.
- Badge helper connection.
- Typography helper connection.
- Starter/preview layout-mode connection.
- Actual DOM measurement and visual QA policy.

Current CafeA file markers:

- `Basic engine candidate: data contracts, grouping, and fit/fill measurement types`
- `Basic engine candidate: fit/fill candidate constants and safety thresholds`
- `Basic engine candidate: layout candidates, scale helpers, and state comparison`
- `Basic engine safety candidate: DOM measurement, crop, and right-edge checks`
- `Basic engine candidate: ordered balanced partition and balanced measurement`
- `Basic engine candidate: data filtering, price rendering, and grouping helpers`
- `Basic engine candidate: layout mode renderers for ordered and grouped flows`

### CafeA skin

These should remain CafeA-specific or become skin tokens:

- Cover rail design.
- Board background and color rhythm.
- CafeA typography multipliers.
- Category rule style.
- Price chip style.
- Badge/chip visual style.
- Fixed image/hero ratio.
- Store title and store description visual rhythm.
- CafeA starter sample data.

Current CafeA file markers:

- `CafeA skin candidate: visual rhythm variables that still live in this renderer`
- `CafeA skin candidate: component class names, cover rail, and menu row visuals`
- `CafeA skin shell: mobile scroll layout and desktop board share the same CafeA visual components`

Future CafeB/CafeC templates should not recreate the Basic engine when their structure is compatible. They should reuse the engine and replace skin tokens plus sample data.

CafeA is still not a fully separated common engine. Future CafeB/CafeC work should use these marked boundaries to decide what to reuse and what to replace.

## 11. Risks and ambiguous areas

Current risks:

- Many magic numbers exist in candidate scales, safety gaps, fill penalties, and density thresholds.
  - Status: 향후 리팩토링 TODO.
- Engine and skin are mixed across `CafeDesignA.tsx` and `app/globals.css`.
  - Status: 당장 유지. `CafeDesignA.tsx` now marks engine and skin candidate sections, but no shared engine extraction has happened yet.
- `orderedFit` and `orderedBalancedFit` do not use perfectly identical padding corrections.
  - Status: 문서로만 주의. Decide later whether this is a CafeA skin correction or a Basic-wide rule.
- Right-edge per-element safety is now explicit in CafeA, but the constants and helper still live inside `CafeDesignA.tsx`.
  - Status: 향후 리팩토링 TODO.
- Legacy `balanced` / `balancedExperimental` paths remain internally.
  - Status: 문서로만 주의. New templates should not add new customer-facing legacy modes.
- Typography hierarchy is stable but spread across CSS variables and mode-specific multipliers.
  - Status: 향후 리팩토링 TODO.
- `orderedFit` bottom-gap metrics are less semantically separated than `orderedBalancedFit`.
  - Status: 당장 유지, but document before reuse.

New template prohibition:

- Do not paste raw Stitch HTML/CSS as a renderer.
- Do not add a new controller just to preserve a target column count.
- Do not use fixed pixel layouts that break responsive behavior.
- Do not hide crop with `overflow-hidden`.
- Do not make `orderedFit` and `orderedBalancedFit` look like two different templates.

## 12. Rules for future Basic templates

For structurally similar templates:

- Reuse the Basic engine.
- Do not create a separate layout engine.
- Do not create a new controller unless the data contract truly changes.
- Preserve page padding, column gap, and row rhythm policy.
- Replace only skin tokens.
- Provide template-specific starter/demo data.
- Keep both Basic layout modes on the same visual shell.

For structurally different templates:

- A new visual shell is allowed.
- The Basic data contract should still be preserved.
- Fit/fill/crop safety rules still apply.
- `orderedFit` and `orderedBalancedFit` must share the template's visual shell.
- Mobile vertical scroll policy must remain.

Hard rule:

The column count is a result. Design ratio and safety margin come first.

## 13. QA policy

Use representative QA for normal changes and wider DOM sweeps only for layout engine risk. The viewport lists are also recorded as constants in `lib/basic-template-constants.ts`.

Lightweight QA viewports:

- `1440`
- `1280`
- `1024`
- `768`
- `390`

Additional problem viewports:

- `1366`
- `1240`
- `900`

Final DOM sweep viewports for layout engine, fit/fill, or crop-risk changes:

- `1440`
- `1366`
- `1320`
- `1280`
- `1240`
- `1200`
- `1180`
- `1140`
- `1100`
- `1060`
- `1024`
- `1000`
- `960`
- `900`
- `834`
- `768`
- `390`

Do not run the full screenshot or DOM sweep for every small change. Text labels, starter data, and copy-only changes usually need lightweight QA. Layout engine, fit/fill scoring, column partition, padding, crop, overflow, or responsive shell changes need final DOM sweep.

2026-09-16 final single-page design pass:

- The four active single-page starters use screen-density targets rather than a fixed minimum item count.
- Their default payloads include complete `ko`, `en`, `zh`, and `ja` translations and enabled locales.
- Core typography and spacing use fluid viewport/container-relative values; fixed pixel values remain only where they represent hard safety or control-size boundaries.
- Single-page and Display templates use the `canvas-fit` spacing contract. With item-to-item rhythm as `1`, category-title-to-first-item rhythm is also `1`, while categories without a divider use a visually distinct `2.2`. Fit changes the base rhythm only; these semantic ratios are applied exactly once and never multiplied by fit again. Multi-page templates use the separate `editorial-scroll` contract and never stretch content merely to fill a viewport. See `docs/template-spacing-contract.md`.
- A widget is a category-level content block. Category-to-widget and widget-to-widget boundaries without a divider use the same category separation token; widget-to-category follows the template's ordinary divider/no-divider category boundary. Each widget persists `settings.placement` as `flow` or `bottom`. Bottom widgets are collected in the final column on PC/tablet and at the content end on mobile; flexible empty space may be added above the bottom stack but may not shrink a semantic boundary. Image and image-text widgets use one saved ratio on PC, tablet, and mobile. The selectable ratios are `3:1`, `2:1`, `4:3`, `1:1`, `3:4`, `1:2`, and `1:3`.
- A single-page representative area keeps one global enable switch plus independent PC, tablet, and mobile visibility switches. Missing legacy values resolve to visible. Hiding the area on one device must remove its layout slot and let the menu fit/fill engine recalculate; it must not delete representative images or product links. Multi-page cover pages keep their separate page-level contract.
- Round Focus applies the approved visual correction `1.15 / 2.8` for title-to-first-item / divider-free category spacing. Mocha Forest uses `1 / 3` for title-to-first-item / divider-free category spacing without an additional per-item bottom padding.
- Footer notices share the final column flow with bottom widgets. The stack order is category content, bottom widget group, then footer notices, and the widget-to-footer gap is exactly the item-to-item rhythm token rather than a separate large footer reserve.
- Mocha Forest's responsive column bottom padding is itself the menu-region safety gap. Crop validation must not require a second `BALANCED_VISIBLE_GAP` outside that padding; real rectangle, scroll, widget, footer, and right-edge overflow checks remain active.
- Mocha Forest with a widget uses three menu columns whenever the desktop fit region is at least `760px`. Do not rescue it into two columns: longer CJK starter copy can pass simulation there but fail final DOM crop validation.
- `orderedBalancedFit` must stop exploring after three distinct non-overflowing safe candidates and retain the current non-rejected candidate. Each pass already searches the full candidate set; actual DOM crop validation can still reject the retained candidate and resume fitting.
- A resolved `document.fonts.ready` promise must not reset the fit candidate history on subsequent effect runs. Reset and remeasure only when fonts were still loading when the observer was attached.
- Mocha Forest keeps its language control in a white inverse tone on the dark surface.
- Contract tests, TypeScript, production build, responsive visual QA, and the 31-surface public regression runner passed before this rule was recorded.

## 14. Refactor TODO

Before rebuilding CafeB from CafeA, consider these refactor steps:

- Extract Basic engine constants from CafeA-specific renderer code.
- Separate visual skin tokens from layout scoring.
- Document and centralize candidate scales.
- Document and centralize safety gaps.
- Document and centralize fill penalty thresholds.
- Decide whether `orderedFit` padding correction is CafeA-only or Basic-wide.
- Extract explicit right-edge per-element safety checks into the future Basic engine layer.
- Add explicit ellipsis detection or at least text clipping detection where practical.
- Reduce legacy mode confusion around `balanced` / `balancedExperimental`.
- Define a skin token interface for cover rail, board color, typography multipliers, rules, price chips, and badge styles.
- Keep starter/demo data separate from engine behavior.

No CafeB renderer should be recreated until this separation direction is agreed.
