# 아티메뉴 메뉴판 공통 규칙


## 다이닝 좌측 내비게이션형 보정 (현행, 2026-12-04 승인)

아티메뉴 다이닝의 좌측 내비게이션 배치(메종 마레, 기본 디자인 「좌측 내비게이션형 · 리스트형」)에 적용한다. 페이지 넘김형(오브테이블)은 대상이 아니다.

- 태블릿 폭(컨테이너 768px~1279px): 2열 페이지도 1열로 읽는다. 내비게이션 옆에 남는 폭이 좁아 메뉴명과 옵션 가격이 겹쳤기 때문이다. 1280px 이상은 2열을 유지한다. 규칙은 `DiningAubeTableA.css`의 컨테이너 쿼리 한 곳에 있고, 기본 디자인의 예전 뷰포트 미디어 쿼리를 대체한다.
- 같은 폭에서 장식은 1열 배치를 따른다. 열 사이 세로선은 그리지 않고, 카테고리 사이 구분선은 모든 카테고리 사이에 그린다.
- 언어 변경 위치(같은 날 후속 승인, 탭 줄 고정 칸을 대체): 언어·테이블명·주문 내역 줄은 내비게이션이 아니라 본문 영역에 속한다.
  - PC·태블릿: 줄이 본문 영역 왼쪽 끝(내비게이션 바로 오른쪽)에서 시작해, 언어 버튼이 본문 왼쪽 위에 온다. 글자색은 페이지 넘김형과 같은 규칙(어두운 배경은 밝게, 밝은 배경은 어둡게)을 그대로 쓴다.
  - 모바일: 탭 줄은 원래대로 두고 언어 버튼을 탭 줄 바로 아래에 둔다. 주문·호출 진입 바가 있는 화면은 그대로다.
  - 본문을 내리면 언어 버튼이 본문 위에 떠 있는 것은 페이지 넘김형과 같은 기존 동작이다.
- 검증(2026-12-04): 로컬 미리보기에서 메종 마레 1280px·768px·375px(주문·호출 미리보기 켬), 기본 디자인 앨범형 375px·1024px 확인. 실제 손님 메뉴판(진입 바 있는 화면)과 기본 디자인 리스트형의 새 언어 위치는 확인 전이다.

## 다이닝 전면 페이지형 아래쪽 흐림 (현행, 2026-12-29)

전면 페이지형(오브테이블, 기본 디자인 리스트형·앨범형)의 화면 아래쪽 흐림(`.aube-table-bottom-fade`)은 본문 페이지 배경색을 따른다. `MenuAppearanceScope`가 저장했거나 미리보기에서 고른 배경색을 `--menu-design-page-rgb`로 넘기고, 고른 색이 없으면 기존 흰색 그대로다. 높이·진하기·위치는 바꾸지 않는다. 커버 페이지와 좌측 내비게이션형에는 흐림이 없다.

본문 페이지의 PC PREV·NEXT 글자와 화살표는 기존 회색(`#5d6470`)을 쓰고, 고른 배경색과의 대비가 4.5:1보다 낮을 때만 흰색 또는 짙은 색(`#191c1b`)으로 바뀐다(`--menu-design-page-nav-ink`). 커버의 글자색, 마우스를 올렸을 때 색, 페이지 점은 그대로다.

## 다이닝 텍스트칩 (현행, 2026-12-04 승인)

아티메뉴 다이닝(오브테이블, 메종 마레, 기본 디자인 리스트형·앨범형)에 적용한다.

- 메뉴 아이템 편집의 「배지」에 저장한 문구를 메뉴 이름 바로 옆에 보여준다. 가격이 있는 코스 안의 메뉴에도 보인다. 기본 제공 문구(추천, 시즌, SIGNATURE 등)는 메뉴판 언어를 따른다.
- 기본 모양은 배경 없이 얇은 테두리와 글자만 있는 차분한 칩이다. 글자는 메뉴 설명 글자색, 테두리는 그 색의 40% 농도다. 칩이 다음 줄로 내려가면 들여쓰기 없이 줄 맨 앞에서 시작한다.
- 디자인 편집의 「텍스트칩 색상」: 배경색 / 테두리색 / 글자색(`design.chipColors.generalBackground / generalBorder / generalText`). 배경색만 고르면 테두리는 배경색과 같아지고 글자색은 읽기 좋은 색으로 자동으로 정해진다.
- 「이미지·텍스트칩 라운드」가 이 칩에도 적용된다. 품절 칩은 바뀌지 않는다.
- 다이닝은 배지별 색상 설정을 쓰지 않는다(편집 화면의 배지 색상 입력 숨김).
- 스타터에는 템플릿마다 메뉴 세 개에 시즌 / SIGNATURE / 추천을 넣었다. 이미 구매한 메뉴판은 바뀌지 않는다.
- 검증(2026-12-04): 로컬 미리보기에서 메종 마레 1280px, 오브테이블 1280px(영어, 색 지정, 둥근 칩), 기본 디자인 앨범형 375px 확인. 편집 화면에서 배지를 직접 넣어 저장하는 흐름과 새 메뉴판 구매 시 스타터 생성은 확인 전이다.

## 다이닝 좌측 메뉴열 색상 (현행, 2026-12-04 승인)

아티메뉴 다이닝의 좌측 내비게이션 배치(메종 마레, 기본 디자인 「좌측 내비게이션형」 리스트형·앨범형)에 적용한다.

- 디자인 편집의 「좌측 메뉴열」 묶음: 배경색(`design.sidebarBackgroundColor`, 기존), 메뉴 버튼 색(`design.sidebarActiveColor`), 글자색(`design.sidebarTextColor`).
- 메뉴 버튼 색은 PC·태블릿에서 선택된 페이지 줄의 배경이고, 모바일에서는 상단 탭 아래 선의 색이다. 값은 하나이며 따로 설정하지 않는다. 선택된 줄 위의 글자는 대비에 맞춰 자동으로 밝게/어둡게 정한다.
- 글자색은 메뉴열과 모바일 탭 글자에 함께 적용한다. 저장값이 없으면 직접 고른 배경색에 맞춰 자동으로 정하는 기존 동작을 유지한다.
- 모바일 상단 탭은 템플릿 기본 상태에서도 메뉴열 배경색·글자색을 따른다(메종 마레 모바일 탭은 크림색에서 와인색으로 바뀐다).
- 페이지명 사이 구분선과 모바일 탭 줄 아래 선은 설정이 아니다. 배경색이나 글자색을 직접 고른 경우 글자색의 20% 농도로 자동으로 정하고, 기본 상태는 템플릿 색을 유지한다. 그래서 배경색만 저장된 기존 메뉴판은 구분선 색만 바뀐다. 호버 색도 자동이다. 페이지 넘김형(오브테이블)은 대상이 아니다.
- 검증(2026-12-04): 로컬 미리보기에서 메종 마레 375px·1024px(기본값, 선택 색·글자색 지정), 기본 디자인 리스트형 375px 확인. 디자인 편집 창에서 직접 색을 골라 저장하는 흐름과 앨범형은 확인 전이다.

## 다이닝 코스 배치 (현행, 2026-12-04 승인)

가격이 있는 코스는 페이지 설정과 관계없이 페이지 전체 폭을 쓰고, 코스 이름·짧은 선·코스 가격·설명·가격 안내를 항상 가운데 정렬한다. 코스 안의 메뉴는 페이지 설정을 따른다. 2열 페이지에서는 위에서 아래로 읽은 뒤 오른쪽 열로 넘어가는 2단으로 나열하고(모바일은 1단), 정렬은 페이지의 왼쪽/가운데를 따른다. 일반 카테고리는 기존대로 페이지의 1열/2열과 정렬을 따른다. 코스와 일반 카테고리는 한 페이지에 함께 둘 수 있다. 정본 구현은 `components/menu-templates/DiningAubeTableA.css`의 코스 규칙이다.

## 베이직·다이닝 언어 변경과 중앙열 디자인 선택 — 2026-11-19 (현행)

베이직·다이닝의 기본·디자인 템플릿과 리스트형·앨범형은 PC·태블릿·모바일 모두 같은 일반 언어 버튼을 사용한다. 실제 메뉴와 미리보기에 배경·테두리 없이 기존 지구본, 현재 언어 코드, 아래 화살표를 표시한다. 한 언어만 설정된 메뉴에서 기존에 현재 언어를 표시했다면 해당 표시는 비활성으로 유지한다. 기존 색·서체·기기별 언어 자리와 안쪽 여백선을 사용한다. 일반 버튼은 2.75rem(기본 44 CSS px) 이상이며 글자 크기와 내용에 맞춰 커진다. 아이콘과 내부 간격은 상대 단위를 사용한다. 키보드 포커스는 표시하고 Escape는 버튼으로 포커스를 돌려준다. 언어 목록은 버튼에 붙는 오버레이이며 열고 닫아도 상단행과 메뉴 영역을 재배치하지 않는다.

베이직의 모바일 주문·호출 전용 상단행은 투명한 기존 3칸에 왼쪽 지구본 단독, 가운데 테이블명, 오른쪽 장바구니 또는 단독 호출 도구를 배치한다. 주문과 호출이 둘 다 켜지면 오른쪽은 장바구니다. 하단은 호출하기 → 주문하기로 나열하고 하나만 켜면 해당 버튼만 표시한다. 56px 행, 24px 아이콘, 44px 조작 기준과 브랜드 앞 16px 간격을 이어받는다. 주문·호출이 모두 OFF이고 언어 버튼만 보이면 언어 행의 높이는 유지하고, 바로 아래 가게 이름이나 로고까지의 간격만 6px(0.375rem) 줄인다. 베이직 공통 상단의 간격은 12→6px이며, 대표 이미지가 꺼진 온유와 기본 좌상단도 각 기존 간격에서 6px 줄인다. 사진 속 중앙 배치와 다이닝 커버의 독립 배치는 기존 기준을 따른다. 기본 좌상단 배치형의 모바일 단독 지구본 예외를 유지한다. 다이닝은 커버에서 언어만 노출하고 본문에서 기존 도구·권한 조건을 적용한다. 디스플레이는 자체 하단 언어 도구 규칙을 따른다.

베이직 기본·디자인 템플릿의 모바일 주문·호출 상단행에서 지구본과 장바구니의 **실제 선 끝**을 각각 본문의 좌우 여백선에 맞춘다. 24px SVG의 내부 빈 여백만 보정하고 양쪽 버튼의 투명한 44×44px 터치 영역, 언어 목록 기준점, 테이블명의 중앙과 배지 위치를 유지한다. 온유와 기본 좌상단처럼 상단행의 안쪽 여백이 본문과 다르면 기존 두 여백의 차이만 아이콘에 적용한다. 호출 단독 상태의 오른쪽 호출 아이콘은 기존 가로 위치를 따른다.

모바일에서 주문 또는 호출이 활성화되면, 기기 상단 안전 영역의 아래쪽과 상단 패턴 띠의 안쪽 끝 중 본문에 더 가까운 경계에서 지구본·장바구니·호출 아이콘의 **실제 위쪽 선 끝**까지 본문 좌우와 같은 `--cafe-a-page-inline`(기본 1.5rem, 24px)을 확보한다. 56px 행 안에서 24px SVG가 중앙에 놓이는 거리와 도형별 선 여백을 계산한다. 루프베이글 체크무늬는 페이지 최상단에 칠한다. 멜로크레마의 색상 박스와 온유·기본 좌상단의 사진 또는 텍스트 영역에는 같은 기준을 안쪽에 적용한다. 상단행의 가로 정렬, 터치 영역, 테이블명 중앙, 하단 버튼과 대표 이미지 비율을 유지한다.

기본 중앙열 고정형 리스트(`basic-center-column`)와 로지오렌지(`cafe_round_focus_a`)는 신규 카탈로그·신청·디자인 교체 후보에서 제외한다. 기존 디자인 ID, 저장 메뉴·직접 미리보기·이미 승인된 신청의 복구 경로는 유지한다. 홈 히어로의 시연 교체는 별도 작업이다.

## 베이직 상·하단 패턴 띠

베이직 한 장 메뉴판의 기본·디자인 템플릿은 리스트형과 앨범형 모두 패턴 띠를 지원한다. 기본 좌상단 배치형과 온유 테이블은 제외한다. 디자인 설정은 사용 여부, 정사각형 JPG·PNG·WebP 이미지(최대 2MB), 띠 두께만 제공한다. 정사각형 타일 한 장의 가로·세로를 각각 표시 두께에 맞춰 가로로 반복한다. 선택 가능한 두께는 8·12·16·20·24·28·32px이고, 새 이미지의 기본 두께는 16px이다. 루프베이글은 기존 가게명 색상과 흰색의 2행 체크무늬 및 기기별 두께가 기본값이다. 루프베이글은 이미지를 교체해도 두께 기본값을 사용할 수 있다.

초안 업로드는 메뉴판 편집 권한과 파일의 실제 정사각형 규격을 서버에서 검증한다. 등록·교체·제거와 ON/OFF는 디자인 저장 후 공개 화면에 반영한다. 설정 초기화는 루프베이글의 체크무늬 또는 나머지 템플릿의 OFF 상태로 복원한다. 미리보기 보기 옵션은 현재 패턴이 표시되는 경우에만 표시 체크와 도움말을 제공하고 저장값을 바꾸지 않는다. 패턴 항목도 다른 디자인 옵션과 같은 fieldset·제목·체크 항목 구성을 사용한다. 도움말은 제목 옆에 놓고, 항목 사이 간격은 디자인 옵션 패널에서 함께 관리한다. 제목과 표시 라벨의 실제 글자 사이 간격도 위 디자인 항목과 같게 맞춘다. 도움말은 공통 클릭 영역을 유지하면서 제목 줄 높이를 늘리지 않으며, 체크 라벨은 기존 클릭 높이 안에서 위쪽으로 정렬한다.

PC·태블릿의 상·하단 띠는 고객 메뉴 스크롤 영역 밖에 위치한다. 모바일에서는 문서의 양 끝에 같은 두께로 표시한다. 주문·호출이 켜지면 상단 아이콘의 실제 선과 띠 안쪽 경계 사이에 본문 좌우와 같은 여백(기본 24px)을 확보한다. 문서 끝의 순서는 마지막 메뉴·안내, 호출·주문 버튼, 하단 띠다. 버튼은 스크롤 중 화면 하단에 따라오고 끝에 가까워지면 흐름에 있는 제 위치에서 멈춘다. 하단 버튼의 아래쪽 선과 띠 안쪽 경계 사이에도 같은 여백을 확보한다. 상·하단 안전 영역과 띠가 겹치면 본문에 더 가까운 경계를 사용한다. 44px 터치 영역, 테이블명 중앙, 버튼의 투명한 컨테이너와 기존 메뉴 간격을 유지한다. 띠가 없는 메뉴는 기존 고정 버튼과 하단 공간 기준을 따른다.

## Logo-to-description optical clearance — 2026-11-13 (current)

All customer-menu templates use one additive optical clearance when the **rendered logo replaces the text identity immediately above the store description**: `--menu-logo-description-gap-extra: 0.25rem` (4 CSS px at the normal 16px root). Preserve the existing base gap; Basic mobile therefore uses 12px + 4px = 16px. The same token applies to stacked PC/tablet rails, central/upper-left representatives, neutral list/album identities and eligible Dining/multi-page covers. It is independent of product/category spacing and must never change text-brand spacing.

Mark real introduction leaves with `data-menu-store-description`. The shared selector accepts an adjacent `data-menu-logo-slot` / `data-menu-brand-logo`, or a `data-menu-brand-heading` containing the logo. Add the clearance once as top padding on that copy leaf, so existing margins/flex/grid gaps remain authoritative and measurement includes the real extra height. Empty/missing descriptions and text/error-fallback identities receive no extra space. Horizontal three-cell headers keep their separate identity and description cells; logo-plus-visible-title covers also keep their existing text-to-description gap. Navigation logos are outside this rule.

Preserve logo sizing limits, protected artwork bounds, ratios, colors, alignment and notice/service anchors. Existing measured copy/panel budgets include the padded description height; hidden candidates and visible renderers must use the same hooks. Verify logos and text, logo errors, absent descriptions, actual image/text bounds and mobile/desktop/default/native paths through `scripts/qa-logo-description-gap.mjs`.

## Top-row copy ellipsis — 2026-11-13 (current)

User-approved policy: PC/tablet Basic top-row store descriptions display at most three lines. Notices 1/2/3 share one three-line budget in registration order, including the content-footer notices of left-logo top rows. Overflow ends with an ellipsis; there is no expanded view, tooltip or new copy scrollbar. Keep the original text in storage/DOM and retain font size, newlines, cell ownership, language controls and existing notice anchors. Mobile reading and other layout families remain independent.

Use `MenuClampedCopy` / `MenuHeaderInformation.clampedCopy` on actual copy leaves and `data-menu-header-copy-clamped` so header measurement uses their rendered height, never hidden `scrollHeight`. Keep the language popup outside clamped leaves. Only overflowing copy reserves one text em for a visible WebKit ellipsis; do not add a separate height cap that clips the marker. Short copy keeps its original width/alignment. Both neutral list/album and native renderers, text/logo headers, and notice measurement probes must agree.

`getTemplateContentLimits(templateKey, settings)` resolves the actual saved design: top-row descriptions allow 80 characters and each notice 40, retaining an existing stricter limit (36 for native SUNDAY/Van Gogh notices). Other designs keep their limits. Management inputs, server validation and preview fixtures share this resolver. The basic information form explains the PC/tablet three-line ellipsis beside the description and notice fields. Existing stored text is never bulk-truncated or automatically saved.

## Left-logo device alignment — 2026-11-13 (current)

All existing/future Basic left-logo top-row designs (native MELLOW and neutral left-logo) keep store-name/logo **left** and store description **right** on PC/tablet. Their alignment option stays disabled and reports the actual fixed combination, including logo identities. A saved/catalog mobile center/right/left choice must never override these structural header positions. Centered top-row variants retain centered identity and left description; do not apply the left-logo exception to them.

Mobile left-logo identities default to **center** only when no explicit saved/catalog alignment exists. Explicit left/center/right choices remain authoritative on mobile and survive mobile→PC→tablet→mobile navigation. Desktop rendering never rewrites that mobile choice. The fallback is render-only; no new customer field, data migration, starter rewrite or automatic save is introduced. The shared `getFixedHeaderIdentityAlignment`/`getDefaultRepresentativeAlignment` policy and `MenuAppearanceScope` separate structural desktop alignment from the mobile setting. Logo readout uses the visible logo slot's actual alignment rather than inferring from the description. Preserve title/logo sizes, cell ownership, header/body geometry, notices, image ratios and service controls. Verify text and logo identities, defaults/explicit choices, device round trips and centered-header regressions through `scripts/qa-left-logo-device-alignment.mjs`.

## Complete mobile representative backgrounds — 2026-11-13 (current)

A Basic auxiliary background belongs to the complete mobile representative surface, never just the store-name/description copy leaf. Use `data-menu-mobile-representative` on the shared mobile header group and existing native representative panels. Paint the full surface width, outer insets, transparent language/Call row, identity, description, inter-block gaps and any notices already anchored in that surface. Centered top-row notices stay in this group; left-logo notices remain after final menu content on the page surface. Their existing representative/information ink follows the actual surface, including independent explicit color overrides. No automatic palette or contrast rewrite is introduced.

Only the mobile reading branch mounts the new header boundary; retained PC/tablet canvas branches keep their original direct-child header/notice DOM, visibility and legacy copy background rules. Verify these excluded branches through `scripts/qa-mobile-surface-canvas-boundary.mjs`. A newly distinct plain header surface uses the existing mobile inner-gap token (24px) for its bottom inset. Absent auxiliary overrides and auxiliary/page colors that are equal preserve the original unpanelled geometry. Native MELLOW/ROSY panels keep their own existing insets; do not stack another inset. Preserve mobile text/logo sizes, alignment, reading flow, full copy and photo ratios. Photos/featured captions and floating service docks retain their own surfaces. PC/tablet headers and contained-menu geometry remain independent. The same shared scope applies to catalog preview and saved customer rendering without a data migration or automatic save.

Run `SURFACE_QA_BASE=<actual-server> node --import tsx scripts/qa-mobile-representative-surfaces.mjs`. It discovers all native/default centered and left-logo top rows, checks the rendered background at both outer edges and through control/copy/notice gaps, verifies equal/no-fill geometry and notice ink ownership, and exercises the actual color picker across device navigation. A computed color on an inner copy element alone is insufficient verification.

## Basic identity and top-row information — 2026-11-11 (current)

This section supersedes earlier Basic logo pixel caps and the reserved 56px right icon gutter. It does **not** supersede each template's structural cell ownership. It applies to all active native and neutral Basic list/album designs. Dining/Display identities, text-brand typography, registered photograph ratios, reading columns and service controls remain independent.

PC/tablet top-row headers retain three equal structural cells and their common column gutters:

| Top-row structure | Left cell | Center cell | Right cell | Notices |
| --- | --- | --- | --- | --- |
| Centered identity (including SUNDAY, Van Gogh, neutral list/album) | Store description, left aligned | Logo/store name, centered | Language trigger above notices, right aligned | Notices 1/2/3 remain in the right header cell |
| Left-logo identity (MELLOW and neutral left-logo) | Logo/store name, left aligned | Reserved by the existing structure | Language trigger above store description, right aligned | After final menu content |

`MenuHeaderInformation.module.css` shares cell-local copy and right-stack geometry, never their semantic placement. Never merge the centered header's description and notices into one column, leave its left-description cell empty, or change the text-brand fit/representative/menu geometry while adjusting logo size or language alignment. The earlier 2026-11-11 instruction to stack description and notices together on all top rows was incorrect and is replaced by this distinction.

Each copy block uses 100% of **its own** cell content width; the common gutter remains outside that width. No 320px cap or right icon reservation. The right-hand language trigger sits at the header's upper-right inset; its next populated right-cell block has .75rem (12px at the default root) gap. The left description stays vertically centered in its own cell. Notices 1/2/3 retain normal supporting-copy line-height and zero paragraph gap. Empty blocks leave no extra stack gap. Preserve entered newlines and safe word wrapping; the newer 2026-11-13 policy clamps description and combined notices to three visible lines without shrinking text. Header measurement takes the maximum of the distinct cells, unioning actual in-flow leaves/gaps **only within a real right stack**; intentionally hidden lines and popup overflow never contribute. Add header painting padding once. Verify semantic cell positions and compare header/body bounds with the pre-change renderer, not only the newly requested local alignments.

Logos use `shared/MenuBrandLogo` and `lib/menu-brand-logo.ts`, not text-brand fitting or template-specific pixel maxima. The reference width is the actual logo/identity slot content width, never the full horizontal page/header. Preserve original aspect and fit to the largest size allowed by both axes:

| Device/identity | Maximum width | Maximum height |
| --- | --- | --- |
| PC/tablet top row | 75% of identity slot | 80% of its available header height |
| PC/tablet other Basic structures | 75% of identity slot | 60% of slot width, bounded by the allocated photo identity space where applicable |
| Mobile Basic | 70% of logo slot | min(40% of slot width, 10rem / 160px at default root), also bounded by allocated photo identity space |

Mobile is a separate policy; a desktop logo/header change cannot replace its independent controls, descriptions or natural reading flow. Wide, square and tall marks obey the same two-axis rule rather than forcing the same image width. Logo and text name remain mutually exclusive. Preserve native/saved alignment, with fixed left alignment only for PC/tablet left-logo top rows. A logo must not enlarge a photograph or alter its registered ratio, overlap description/controls/featured content, crop visible artwork or stretch the source.

Artwork analysis ignores excess transparent canvas while retaining available protective whitespace (5% of the shorter detected artwork dimension, plus sampling safety). The original URL/file is retained. Analysis is bounded, cached and best effort; a denied/unreadable cross-origin image uses its complete original bounds and still displays. Visible image errors retain the existing text fallback. Do not trim opaque backgrounds or introduce a customer-data migration. `menu-brand-logo.test.ts`, `menu-header-measurement.test.ts` and the read-only identity/browser checks cover these boundaries.

## Equal Basic representative and menu tracks — 2026-11-11 (current)

All active Basic PC/tablet layouts with a separate left representative rail use `getRepresentativeRailGeometry` for the representative content and each selected menu track. This includes first-column and top-row bodies, centered/left-logo top-row headers, native skins and neutral list/album designs. One representative plus one menu track has equal usable widths (5:5); two menu tracks give 1:1:1, and three give 1:1:1:1. These are measured content widths, not fixed page percentages or fixed track counts.

Before dividing, deduct real outer insets/margins, representative panel padding, the representative-to-menu gutter, menu-to-menu gutters and the menu scrollbar. Colored top headers may bleed to the edges; their body margins still count as outer insets. A divider widens only its own menu-to-menu boundary (`2 × inset + stroke`); the unruled representative boundary retains one inset. Hidden candidates and visible grids must use the same widths. Lists keep the existing name-readability/packing selector; albums explicitly render their selected 1–3 card tracks so CSS auto-fill cannot disagree with the representative width. Every additional track must satisfy the shared 16rem minimum.

Top-row cover OFF removes the body representative rail and releases its width to menus. The header's three cells, title/logo sizing and notice anchors remain independent. Central-column layouts retain their registered central slot and two surrounding tracks when readable; the approved 2026-11-19 narrow fallback relocates the representative left with one 35:65 menu track; upper-left layouts retain the representative block inside the first equal-width menu panel. Preserve registered device image ratios, fonts/colors, grouped/fill semantics, order, actions and all mobile/Dining rules. See [Basic reading policy](basic-menu-scroll-policy.md#대표열과-메뉴-열의-동일-너비--2026-11-11).

## Narrow Basic reading columns — 2026-11-11 (current)

Basic variable menu tracks use one shared 16rem minimum inner width (`SCROLL_MIN_COLUMN_WIDTH_REM`), replacing the former 12rem candidate floor. Deduct the actual fixed representative rail, panel padding, divider gutters and scrollbar before deciding how many tracks fit. This is a reading-width policy, not an orientation/preview-only breakpoint. The native and neutral list/album readers share it; the registered central-rail two-side structure stays independent.

Compare allowed 1/2/3-track candidates at the same reading typography. Readability can reduce two menu tracks to one when the wider candidate materially improves real name/category wrapping or clipping; the earlier 3→2 check alone missed this case. Width and measured readability precede occupancy/shorter-scroll ranking. Do not shrink type or rearrange categories/representative content to gain tracks. A left representative rail plus one menu track is two total columns; it is not two menu tracks. Keep mobile and Dining page engines independent. See `docs/basic-menu-scroll-policy.md`.

## Tablet preview rotation — 2026-11-11 (current)

All Basic and Dining catalog/saved previews offer the existing tablet rotation control, including native/default designs and list/album layouts. Landscape uses 1180×820 and portrait uses 820×1180 inside the same shared preview shell. Honor explicit portrait URLs and retain language, design and supported feature/layout choices when rotating. Show the control only in tablet mode. Display keeps its independent real-screen preview. This supersedes the former Dining-only/Basic-list exclusion; customer renderer rules and registered image ratios do not change.

## Starter translation and chip locale parity — 2026-11-11 (current)

All existing/future catalog starters share one locale projection between their preview and purchase initialization. English, Chinese and Japanese are starter data, including regular/featured chips, promotion labels/messages, page/category/item descriptions, direct items, option labels and text widgets. Store the completed copies in the existing translation tables using actual inserted parent IDs and sort positions; never rely on insert return order. Explicit merchant store names and numeric prices remain authoritative. Do not introduce a separate preview-only wording source. Preset-only identity replacements must not restore a native brand in a neutral design.

All built-in chip labels follow the active locale in each renderer, including legacy recommended/type fallbacks. Preserve explicitly translated custom labels. Translation does not reclassify chip styling: retain original badge-label ownership for colors, without storing an extra customer field. Sale badges use the same rule. Shared HOT/ICE/size labels use one dictionary in both the preview projection and saved-menu reads.

A translation write failure rejects purchase initialization. Payment recovery checks complete locale coverage rather than accepting base rows alone; it never silently reseeds existing customer content. No real payment, schema migration, or bulk customer-data change is part of verification. Use the actual creation function against the in-memory client, compare every locale against the real preview projection, and verify public locale readiness for Dining. Render all catalog designs on PC/tablet/mobile. See `docs/starter-translations-qa.md`.


## Dining toolbar, cover visibility and action foreground — 2026-11-11 (current)

Dining initial paint (2026-11-19): Aube/Maison geometry and cover masking load from `components/menu-templates/DiningAubeTableA.css` as a static stylesheet before content paints. Do not defer these rules to client-only styled-jsx initialization; that briefly exposes the unstyled cover photo. Keep all existing style values, registered cover data, visibility, overlay opacity and page behavior unchanged.

All native and neutral Dining list/album layouts use one PC/tablet toolbar across the board: language at the left inner edge, table at the exact horizontal center, history at the right inner edge. Its container is transparent. Body-page table labels and history appear only when Order or Call is configured ON (preview: Table 1); hide both when both features are OFF. Call-only history remains disabled without granting ordering access. On the cover, **all devices and feature combinations show only language among operational controls**: hide the table, history, floating Call and mobile Order/Call dock, including their focus targets and reserved dock clearance. Preserve page navigation, cover notices and photo geometry. Body-page service entry/session gates do not change.

Dining Order and circular Call retain page-title fill and share the brightest current menu-palette foreground for both icons and text, rather than replacing pale ink based on the old 4.5:1 threshold. If that foreground exactly equals the fill, select a readable existing menu ink, then the neutral fallback. Basic's existing contrast resolver remains independent. Rectangular Call keeps the brightest surface with page-title ink/border.

The per-course and per-item **add-to-cart** icons use actual price ink on every device (2026-12-05, user-approved; supersedes item-name ink), not category-header ink. The top history tool remains part of the shared surface-aware language/table/history ink rule. Page descriptions, every category description (including priced courses), product descriptions and course price notes (such as per-person/wine-pairing guidance) share supporting ink. Do not split category descriptions according to configured price. Dining `product` is labeled 상품명 and owns names only; `price` is labeled 가격 and owns course prices, menu/option prices and the course/item add icons. Both preview and saved Design expose them independently. Native accents are preserved when no explicit group override exists.

Dining exposes eight color groups in both preview and the saved Design editor. One `supporting` control, labeled “페이지·카테고리·메뉴 설명”, owns all page/category/product descriptions and existing secondary/price-guidance copy. Brand/cover title, representative cover description/notices, category headings/ornaments, product names, prices and widgets remain independent. Legacy `sectionDescription` is decode-only: existing supporting ink wins; section-only ink is a fallback. Version-3 edits remove the obsolete field, including on reset; they never restore it over the shared choice. Independent price reset and legacy product-to-price compatibility remain intact. No bulk customer-data migration. Basic retains its six color groups.

Language, table and top history share the same store/cover-description-first resolver. No sidebar-specific sampling or separate language-trigger ink override is applied. If it lacks 4.5:1 contrast with the actual backdrop, a dark backdrop uses the brightest readable page swatch, and a light backdrop its darkest readable swatch, with neutral ink as the last fallback. Apply the same policy to photo and solid covers; sample photo plus overlay when possible, otherwise use configured cover surface. Do not force white merely because a photo exists. Language popup text uses readable category ink on its own paper. Cover containers stay transparent. Basic ink, reading geometry, image ratios and server/session gates remain unchanged.

See `docs/dining-tools-surface-qa.md` and the rendered semantic/surface/policy checkers. These current rules replace the former cover actions, right-cluster toolbar and contrast-first Dining action foreground.

## Mobile service dock surface — 2026-11-10

The mobile Call/Order container is always transparent for all customer-menu templates, including ONUE, the neutral upper-left list and Dining/multi-page. It must not paint a page/auxiliary/native color, opaque strip, gradient, border or shadow around the buttons. Only the individual buttons use their existing readable fills, borders and ink. Keep existing placement, action order, measured content clearance, padding and safe-area reservation; transparency is not permission to cover final content or alter the desktop/tablet action surface. New templates use the same shared dock rule.

## Service action order — 2026-11-10

Every customer-menu service action group uses Call then Order on PC, tablet and mobile. Keep both DOM and visual order consistent (left to right): 호출하기 → 주문하기. Basic one-page and the shared TableMenuMobileDock used by Dining/multi-page follow the same rule. With only one feature enabled, render that action alone and preserve its handler, cart count, permissions and accessible name. The language/table/cart header tools remain a separate toolbar.

## ONUE / upper-left representative and action spacing — 2026-11-10

Both panel workspaces use one `--basic-panel-action-inset` (16px) above and below the service buttons. The action strip owns the bottom edge: the board must not add its outer workspace inset below it. On mobile the dock spans the page width, starts at bottom zero and adds the safe-area inset once. Its internal inset is 16px on every side; other templates keep their existing floating docks.

Representative photo controls share `--basic-panel-hero-inset` (`clamp(16px, 1.8vmin, 28px)`) and a 48px control row on PC/tablet. Do not use menu-column reading padding for this row. The photo identity has equal flexible space (minimum 12px) above and below it, with a mirrored control-height row below. Indicators sit 16px from the bottom, centered. Mobile keeps the 16px horizontal control inset and registered 1:1 image. The independent 48px language row retains its existing top placement. The 56px operation row uses the shared mobile operation top inset inside the representative surface for both photo and plain introductions. PC/tablet remain 4:3.

The neutral upper-left starter page is light gray `#F2F3F5`, with white auxiliary columns. ONUE retains its dark brown `#33221E`. These are starter defaults, not customer-data migrations. Saved explicit surfaces remain authoritative. Photo identity text resolves against the existing dark overlay; plain identity text resolves against its actual surface (ONUE auxiliary paper, neutral page background). Keep configured brand/representative ink when its contrast is at least 4.5:1, then try the configured category/brand ink and finally readable neutral ink. Thus a light plain surface uses dark text and a dark plain surface keeps light text; switching a photo off must never blindly darken text against a dark background. Language/table tools follow the resulting brand ink.


## Upper-left neutral list panels and palette fallback — 2026-11-10

`basic-upper-left` uses equal auxiliary-color menu columns (default `#FFFFFF`), independently of page background. The page outer inset and column gutter both use `--basic-panel-workspace-gap` (`clamp(.5rem, .85vmin, .875rem)`, shared with ONUE). Each column has the common `--basic-reading-page-inset` on all four sides, including when auxiliary and page colors match. Visible units, hidden probes, available width/height and fade all include the same panel inset. This supersedes its earlier representative-only auxiliary paint and equal-color unpanelled geometry; other Basic structures and native ONUE remain unchanged.

The first representative photo fills a fixed 4:3 frame on PC/tablet and an explicitly approved 1:1 frame on mobile. Brand/logo and store description overlay the photo; default alignment is center, with explicit saved/preview alignment authoritative. On PC/tablet the language control uses the shared short code (KR/EN) style at the upper right. Mobile uses the ONUE composition: globe-only language control on the left, table label in the center, cart/actions on the far right through the shared `OnePageMobileCallBar`. With operational actions OFF, the standalone language control remains globe-only on the left. Apply this on photo and plain representative surfaces; retain accessible labels and the existing shared hit targets. Carousel dots sit at the photo bottom center. Reserve an equal control row below the identity, including when no linked product exists, so the identity is visually centered. A linked featured product occupies that bottom row without overlaying identity. Image OFF removes photo and ratio space and shows natural-height identity on the page background. Representative ink follows the surface-aware contrast rule above, preserving readable configured colors. Logo/text fitting, carousel, script fonts and reading sizes remain shared.

Language controls retain separate roles: trigger = final rendered brand ink; popup text = final category ink; labels use saved Korean/English fonts by script and shared supporting-copy size. Default popup paper is white. MELLOW explicitly uses its page background (native `#792839`) with category-owned text/border (native `#ECEAB7`); it does not derive paper from category ink.

Basic Order keeps final category ink as its background; Dining uses its separate page-title ink. First try the lightest menu swatch if readable (4.5:1); otherwise choose the darkest readable configured menu swatch, including actual page/auxiliary paper and role inks. Only when none works, use the existing neutral fallback. This supersedes earlier brightest-distinct-only and immediate-black substitution rules. MELLOW's native light yellow Order button therefore has wine-colored text/icons. Basic and Dining share this resolver; preserve separate Call rules.

ONUE and the neutral upper-left list reserve `--basic-panel-action-inset: 1rem` (16px) on all four sides of the bottom service-action area. Keep full button targets and independent action gaps; mobile fixed docks use the same inset plus the safe-area bottom. Outer page/column gap, reading-panel inset and service-action inset are distinct shared roles.


## Ordered widgets and notice anchors — 2026-11-10 (current)

This supersedes the earlier same-day bottom-docking/structure-lock policy for all existing and future widget-capable Basic and Dining templates, catalog/saved previews, public menus and the configuration editor.

- Widgets are whole category-level ordered blocks. Allow drag and up/down movement before the first category, between categories and after the last category. Remove the placement selector, bottom-lock labels and all bottom-specific ordering/spacers. Preserve image ratios, formatting, visibility and per-page limits.
- Legacy `placement: "bottom"` JSON remains valid input, but is interpreted as `flow` without moving its registered insertion point. New starters and new authorized saves use `flow`. The editor and server preserve the same stable mixed order. No schema migration or background customer-data writes are required.
- Basic notices follow the final real content with the ordinary section boundary; they never use viewport/column-bottom auto spacing. Notices cannot create an otherwise empty trailing track. **Ordinary centered top-row layouts retain upper/right notices**; **left-logo top-row layouts (including MELLOW) put notices after content**. Center-column/first-column/upper-left layouts put notices after content. The same anchor distinction applies to mobile; mobile typography and reading rhythm stay independent.
- Dining widgets move only between whole categories on their own page. A course heading, description, pricing and every course item form one indivisible category; widgets cannot enter its header or item boundaries. Regular categories use the same outside-category insertion rule.
- Dining notices appear only on the cover, at its inner bottom. PC/tablet uses one horizontal row of one, two or three equal columns according to populated fields; mobile uses one centered vertical column, with each populated notice on its own row. Preserve notice order and complete text; wrap long copy inside its own column. Empty fields occupy no slot. Pagination retains its fixed page-bottom anchor below notices, independent of notice count or length; cover copy reserves the measured notice/navigation height to avoid overlap. Covers show only language, with no operational dock reservation; body pages restore their existing service actions. Dining cover descriptions and notices share saved representative ink (가게 설명·안내); information ink is labeled 위젯 in Dining only. Basic keeps its separate 하단 안내·위젯 ownership and label. Native/neutral cover palettes remain authoritative.

A vertical menu-column divider reserves one full page inner inset on **each side of its stroke**. Total gap = `2 × page inset + stroke width`; the shared `getMenuColumnDividerGeometry` result drives both visible tracks and candidate measurement. MELLOW enables it by default; common decoration controls can explicitly enable it for other Basic list menu tracks. Ordinary undivided gutters remain one page inset. Do not change page padding, header-cell gaps, representative gutters, horizontal category rules, image ratios or mobile spacing to achieve this. The divider follows category ink unless its custom decoration color is explicitly selected. See `docs/basic-menu-decorations-contract.md` for the 2026-11-25 optional overrides and device/album exclusions.

Behavioral tests: `lib/widget-placement-contract.test.ts`; rendered template/editor/device checks: `scripts/qa-widget-placement.mjs`. See `docs/widget-placement-qa.md` for the verified release scope.

## MELLOW native starter and left-logo top-row layout — 2026-11-10

MELLOW keeps the persisted `cafe_mocha_forest_a` key and native `#792839` / `#ECEAB7` palette. Its PC/tablet list now uses the registered left-logo top-row composition: logo/text brand in the first header cell, the current right-aligned information stack in the last, notices in the measured final menu column footer. The common three-cell title/logo fitting, reading sizes, item/category rhythm and header budget remain unchanged. Mobile retains its independent reading composition. Explicit merchant colors/fonts remain authoritative.

New starters use the supplied resized transparent logo and widget. The image-only widget retains its supported 2:1 frame, contain fitting, bottom-right image position and ordinary ordered placement, so the complete 2000×887 artwork remains visible without distortion. Both assets use new URLs to avoid stale browser caches. The old bundled representative photograph is permanently removed. Representative area and secondary names start OFF in catalog/provisioning; translations remain available to the preview toggle. Explicit representative ON with no media displays the existing empty image frame, without synthesizing another photograph. Sale-chip foreground matches ordinary-chip maroon on the native yellow background; saved/preview chip colors and readable fallback for other sale backgrounds remain authoritative.

Menu-to-menu column dividers default to the native 1px, use `data-menu-category-decoration` / `currentColor` and follow category ink, including explicit and legacy overrides. Common decoration controls can explicitly choose 1/2/3px, solid/dashed/dotted and an independent color. No divider is inserted before the first menu track. Equal page/auxiliary surfaces keep shared unpanelled geometry. Language popup and Call surface retain their matching native hue and light ink.

## Top-row popup geometry and starter defaults — 2026-11-10

### Centered top-row logo vertical alignment — 2026-11-17

PC/tablet centered-identity top rows (native SUNDAY/Van Gogh and neutral list/album) vertically center the logo artwork box in the **complete representative header band**, including the existing upper/lower insets, whether or not that band has a colored surface. The reduced upper inset remains approved. Centering within only the inner content track makes the logo appear too high because the lower inset is larger.

Both native and neutral owners supply `--menu-top-row-logo-center-offset = (normal lower inset − actual upper inset) / 2`. The shared information-header CSS applies this relative visual offset only to the inner logo slot of the centered `top-row` identity; the outer identity cell stays at its original coordinates. Do not use a template-specific pixel nudge, change logo dimensions/aspect/fit, increase header height, reduce menu space, move description/notices/language controls, or change text-brand placement. The logo remains horizontally centered in the original middle cell; left description and right language/notices keep their separate cells.

**Mobile is excluded** and retains its independent logo sizing, alignment, spacing and reading flow. **Left-logo top rows are excluded**, including MELLOW and neutral left-logo. Header fitting continues to use in-flow copy, original padding and unchanged logo dimensions; this visual correction does not become a new fit/cache input. `scripts/qa-top-row-logo-centering.mjs` compares real pre/post header/menu/copy bounds and excluded-device geometry; `scripts/qa-top-row-language-stability.mjs` covers popup state stability.

### Centered information alignment — 2026-11-13

The final PC/tablet viewing choice keeps the top-row header and optional representative image in place while only menu content scrolls, for native/default list/album and left-logo variants. This replaces the whole-page-scroll trial and is an explicit device UX policy, not a meaning inferred from the layout name. Mobile keeps its independent whole-page reading scroll. Notice anchors, typography, clamps, alignment and the approved inset/header gaps remain intact. See docs/basic-menu-scroll-policy.md.

PC/tablet centered top rows use a page top inset of `max(1rem, normal page inset × 0.5)`, superseding the earlier 75%/1.25rem trial. This applies to native skins and neutral list/album structures, identified by their shared information rows. Other page edges, tool-to-copy spacing, language hit targets and header-to-menu spacing keep their existing tokens. With a colored representative header, reduce its internal top padding so the color still reaches the page edge. Left-logo headers, other layouts and mobile retain their existing insets. Header fitting and menu capacity continue to measure actual computed padding.

Centered Basic top-row headers (native, neutral list and album) put language in a separate top-right tool row. Description and combined notices start together below it, each using its complete original cell width. The centered title/logo spans both rows. With no language control, the tool row collapses. Measure the trigger plus the taller description/notice extent as one shared group; retain the existing font sizes, bounded title fitting, three-line ellipsis and input limits. Left-logo headers keep their original right-side stack and content-footer notices.

On mobile, top-row notices inside the representative area follow the saved representative left/center/right alignment along with its title/logo/description. Footer notices and other content anchors remain independent. PC/tablet representative alignment remains fixed and its preview selector disabled; switching devices preserves the stored mobile choice.

The neutral centered and left-logo top-row lists (`basic-top-row`, `basic-top-row-left-logo`) start with the optional representative image area OFF. Explicit preview `coverPreview=on` and the viewing-options toggle remain available. The top-row album keeps its existing OFF default. The former coffee-based starter copy and price examples are superseded by the 2026-11-19 common Basic sample below. These remain initial sample/catalog defaults; existing saved customer data and designer templates are independent.

Header measurement is restricted to actual in-flow description/notice leaves and language-trigger geometry through `measureMenuHeaderContentHeight`. A language popup is absolute overlay content, never a header sizing input: do not read a language-control ancestor's scrollHeight as copy height. `data-scroll-header-copy` belongs to real copy leaves, not the combined description/control wrapper. Both text-brand fitting and logo-header fitting must use the same rule. Measure the visible height of explicitly clamped copy (the full height of other copy) and observe real text/font/viewport changes; do not clip the popup or hardcode a header height to hide overflow. Opening, closing, repeated opening, Escape and keyboard activation must preserve header height, title sizing and menu viewport. Locale navigation clears popup state and remeasures real translated copy, without retaining popup-derived height. Verify both top-row variants with text/logo, PC/tablet and cover ON/OFF using `scripts/qa-top-row-language-stability.mjs`.

## Left-logo top-row Basic list — 2026-11-10

`basic-top-row-left-logo` is an additional neutral list design cloned from `basic-top-row`; the existing list and album designs keep their original centered headers. PC/tablet reuse the same three-cell header, measured brand/logo sizing, cover rail, contained menu reader, grouped/fill layout and service dock. The first header cell owns the left-aligned logo or store name. The current information stack puts the language trigger above the full-width store description in the last cell, with their right edges aligned and the popup opening inward. Saved representative alignment cannot override these fixed desktop positions. Mobile keeps the source template's independent reading composition and saved alignment.

Notices 1/2/3 belong to the final menu column after its last content unit, using the existing measured notice footer and category-to-footer spacing. They scroll with that column and never appear in this variant's header. The information color role remains independent of the representative header role. The public catalog, preview, starter creation and design switching share the registered ID and label “상단행 고정형(왼쪽 로고) · 리스트형”. The accompanying SQL migration only extends the existing three contract allowlists; apply it before exposing the design in Production.

## Mocha / REAL MATCHA contained-reading clearances — 2026-11-10

Both PC/tablet readers consume `--basic-reading-page-inset: clamp(2rem, 4.2vmin, 4.25rem)` for their page and visible column gutter. Mocha's native board explicitly uses this token instead of inheriting the legacy tablet `--board-padding` reduction. Keep the brown rail's padding inside its painted edge and measure one common gutter from that edge to menu content. Other native shells keep their existing structural insets.

Category-heading breathing room shares `--basic-reading-heading-inset` and `--basic-reading-heading-stroke-space`, matching REAL MATCHA's existing heading geometry. REAL MATCHA retains its visible category rule. Mocha reserves the same geometry with a transparent edge and no visible rule, so its heading-to-first-product clearance no longer loses the rule/padding contribution. Apply the same heading geometry to visible units and hidden candidate measurements, preserving the existing 1.25 heading/item-base relationship after the heading box.

Do not change fonts, colors, reading sizes, ordinary item rhythm, category boundaries, notice anchors, scrolling, or registered image ratios to make this adjustment. Mobile does not consume these contained-reading tokens and retains its independent reading contract. Browser parity checks compare the unchanged roles and mobile geometry against the pre-change revision, in both grouped and fill modes.

## ONUE representative ratio — 2026-11-02 (current)

ONUE photo-backed introductions retain **4:3 on PC/tablet** and **1:1 on mobile**, through `PANEL_FEATURED_IMAGE` / `PANEL_MOBILE_FEATURED_IMAGE`. This restores the approved native geometry and supersedes the 2026-10-23 content-driven ONUE height rule. The active contained reader and retained canvas inherit the same native frame; do not override its ratio or replace its absolute photo composition with a viewport-height minimum. Measurement probes and visible photos must have identical dimensions. Keep the mirrored language-control row, centered identity, grouped category integrity and contained scrolling. Cover-OFF keeps a natural-height identity without photo space. Colored auxiliary padding remains outside the photo frame; it does not change its ratio. Center the complete minimum-row grid when a wrapped identity uses the available flexible space. If identity/controls/featured copy overlap or leave the fixed photo at a candidate width, exclude that candidate whenever a measured safe wider candidate exists; do not enlarge the photo height or shrink type to gain menu tracks. Recheck committed identity/featured copy after late font/brand-line changes; remember an actually failed column count until content, viewport or fonts change so hidden fit state cannot re-admit it. Observe committed copy only, never self-resizing candidate probes.

Shared geometry, typography, fit or centering changes must preserve each template's registered device-specific photo ratios unless the user explicitly changes them. Verify the rendered frame rather than only the source constant: PC/tablet across widths and heights, grouped/fill, localized copy, logo/featured options and mobile. Assert probe/visible agreement and complete overlay bounds alongside centering and category integrity.

## Product separators — 2026-11-17

Van Gogh enables `itemDivider: "between-items"` through `getTemplateContentSeparatorRules`; other designs retain their registered defaults. Draw one 1px full-track rule only between adjacent products in the same category and physical reading column. No rule follows a final product or crosses a category, widget, notice/footer or column boundary. Keep it non-interactive and outside the accessibility reading order.

Retain the existing item-to-item budget and center the stroke inside it: clear space above and below is `(actual gap − 1px) / 2`, so adding a rule never adds height or changes packing. Mobile keeps its independent 1.25rem/20px gap (9.5px clear on each side at a16px root). PC/tablet keep the common responsive gap and existing copy-aware1/1.10/1.20 multipliers, applied once. Hidden measurements and visible rows use the same geometry; category/title/copy spacing remains unchanged.

Product separators belong to **menu/product-description ink** (`supporting`: saved `--menu-text-supporting`, otherwise `--menu-role-supporting-color`), including saved and preview overrides, even when description text is hidden. They do not belong to category ink; category-owned rules/ornaments continue to follow category ink. New product rules use `data-menu-item-separator` and `currentColor` from this supporting role; do not hardcode a gray or derive the color from product names/prices.

## Van Gogh default font — 2026-11-01

The registered English default is Belleza; Korean remains Pretendard. Typography presets and initial starter settings read the common font registry, and catalog previews project the same starter. Remove the former Special Elite-specific title padding/line-height adjustment. Preserve customer-saved explicit faces, all existing role sizes/colors, corners and menu ordering. Verify canvas fit after fonts settle on PC/tablet and mobile reading at narrow/wide widths.

## Template shape defaults — 2026-11-01

`lib/menu-appearance.ts` owns initial image/chip corners for catalog, provisioning, saved/public renderers, editor and reset. Presets are fixed CSS px across PC/tablet/mobile: square0/0, soft8/2, rounded16/4, round24/pill9999. Mocha Forest and both Dining designs use soft; Loop Bagel uses rounded; the other six native designs (including Display) and all ten neutral designs use square. Representative/product/widget/advertisement frames share that preset. Full-bleed Dining covers and Display promotional images stay square; logo artwork remains untouched. Van Gogh chips use ordinary rectangular silhouettes without scribble clipping or hatch textures; other artwork is preserved. Explicit saved field values take precedence; do not migrate or overwrite customer data. This supersedes native skin-specific corner values and previous mixed-default readouts. Keep font sizes, fit geometry, spacing, chip colors and toolbar positions unchanged.

Catalog data comes from the same registered preset and initial page settings as actual provisioning, including stable-key featured-product links. Neutral samples must not be rebuilt independently in the preview route. Validate all20 catalog choices with the real creation function against an in-memory client; compare displayed content, settings, fonts/colors and shape defaults. Merchant-entered identity/contact data remains authoritative. Explicit catalog demo toggles are temporary and do not become purchase settings.

## Call button scope — 2026-11-01 (current)

Basic uses the existing horizontal rectangular Call button with its bright menu surface and category-colored ink/border, whether Order is enabled or disabled. Only Dining uses a circular Call button. This supersedes earlier one-page circle and Call-only circle descriptions below. Dining resolves its category color from the same saved/design/native category palette on the cover and every menu page; a missing cover heading must not switch the action to a different accent.

## Preview workspace and actual-screen guide — 2026-10-31 (current)

Preview options follow docs/template-preview-display-options.md and docs/design-rules.md: no always-visible introduction, experiment/save disclaimer or repeated label prose. Never restore user-deleted copy because its container is a panel. Non-obvious scope/disabled conditions use nearby shared InfoTooltip; the explicitly requested phone entry notice and actual-screen guide remain independent.

Catalog and saved previews share the same presentation. Tablet/mobile mockups center against the entire browser page, with symmetric gutters only. The top toolbar and left options panel are fixed overlays: opening, closing or collapsing them never moves/resizes the canvas or reloads its iframe. Mockups fill the available canvas while preserving aspect ratio, capped at 1.25× on wide screens (landscape tablet including bezel up to1500×1050; phone up to512.5×1080). Tablet rotation is available to Basic and Dining, including explicit portrait URLs, under the current 2026-11-11 rule.

PC has no bezel, round frame or shadow. At browser widths >=768px its iframe fills the whole browser viewport with scale1; options remain overlaid. This explicitly supersedes the fixed1440×900 source viewport for PC on larger browsers. On phones, preserve a1440×900 desktop layout and scale it to fit as a borderless overview, rather than switching the PC selection to a mobile layout. Keep tablet1180×820/820×1180 and phone390×844 source viewports, customer fonts/content/fit algorithms, and saved state independent.

Phone visitors entering a preview workspace (catalog or saved, including Display) receive one shared “PC에서 더 편하게 볼 수 있어요” Dialog per tab session. The action “모바일로 계속 보기” dismisses it without changing the selected mode/options or reloading the menu iframe. Escape, close and outside dismissal record the same acknowledgement. Use the shared preview modal layer above the toolbar. Restricted storage must never block dismissal. No automatic recommendation appears on PC/tablet, embedded previews, actual-screen tabs or public QR menus. This is separate from actual-screen/fullscreen guidance. Actual-screen entry remains available in every PC/tablet/mobile mode in both catalog and saved previews. Links open a normal new browser tab with no forced device/orientation and detached=1; the existing public renderer responds to the actual browser viewport, independent of the selected mockup. Preserve language, design and supported preview options and all renderer fitting/geometry.

Actual-screen guidance follows the accessing environment, not the selected mockup or viewport width alone. PC browsers retain the zoom illustration/instructions and fullscreen guidance; supporting PC environments initially open the dismissible guide. Phones show the menu alone, with no automatic/manual guide, warning dialog or floating fullscreen/guide controls, whether the browser supports fullscreen or not. Keep this rule in landscape too. Tablets (including landscape iPad desktop user agents) never auto-open the guide and omit PC zoom/ESC instructions, but retain the manual “화면 보기 안내” entry. In PC/tablet environments show fullscreen actions only when document.fullscreenEnabled and documentElement.requestFullscreen are available; do not route by Safari/Chrome name, recommend another iPhone browser, or add browser-switch buttons. Unsupported PC/tablet environments never auto-open a warning; their manual guide says “현재 브라우저에서는 전체화면을 지원하지 않습니다. 메뉴판은 현재 화면 크기에 맞게 표시됩니다.” Tablet guidance is one column. Supported tablet browsers retain explicit user-triggered fullscreen and browser-appropriate exit guidance. Successful fullscreen hides all preview guidance/tools; exit leaves the guide dismissed. A rejected explicit request retains useful accessible feedback. Preserve the existing floating control position and targets; do not add mobile zoom restrictions.


Call/Order and grouped/fill controls stay in the top toolbar; the left panel owns visibility/design only. Existing toolbar positions and sizes remain (36px controls, 44px touch targets on phones; base width480–576px, service688px, layout848px bounded/wrapped). Size changes do not authorize moving unrelated functions.

## Corner edge surfaces and fixed header alignment — 2026-10-24

A distinct PC/tablet upper-left auxiliary background reaches the page top and left edges in both the neutral design and ONUE's native flow panel. The scroll surface owns the outer page insets; the first representative block extends into its top/left inset and owns internal content padding. Preserve the ordinary gutter after its painted right/bottom edges. Measurement subtracts scroll padding and includes the corner's actual negative top margin, so the painted block, following menu units, footer and hidden probes agree. Equal-to-page or absent auxiliary color releases this geometry. Mobile remains independent.

PC/tablet top-row headers retain template-owned alignment: description left, brand/logo center, notices right. Catalog Design alignment is disabled for these devices and native/default list/album top-row variants. The editor shows the fixed state and preserves any stored mobile alignment through a hidden submitted value. Mobile previews keep the prior configurable alignment; old saved/preview alignment choices cannot override the desktop header cells.

## Category ink ownership — 2026-11-01

Approved 2026-11-25 Basic-only extension: the common decoration tab may explicitly assign an independent color to an individual line. The category ownership below remains the default and resumes when **기본색 유지** is selected. This exception never recolors heading/description text or changes Dining/Display ownership. See `docs/basic-menu-decorations-contract.md`.

This mandatory rule applies to existing and future templates, all devices, list/album views and saved/catalog renderers. Category descriptions use exactly the actual category-name color, including native contrast palettes, saved/preview `design.textColors.category` and legacy category typography/title overrides. They never follow `textColors.supporting`; their supporting font, size, weight and reading rhythm remain independent.

Category-owned decorations above, below or beside a heading use the same category ink. Borders and pseudo-elements inherit `currentColor`; gradient stops and SVG strokes/fills use `currentColor` rather than fixed or faded colors. Basic category heading/description/divider hooks carry this ownership; tag new standalone category ornaments with `data-menu-category-decoration`. Dining rules/ornaments share course-heading ink; its descriptions follow the current section-description group above; Display category rules share display-heading ink. Do not recolor unrelated page frames, product leaders, chips or information, and preserve decoration placement/visibility. No data migration or new color field is required. Browser verification must compare actual computed heading/description/decoration colors after fonts/layout settle, including category-only, supporting-only, combined, legacy and reset cases.

## Text color ownership — 2026-10-24

Preview and menu editor share six explicit color groups: brand; category headings/descriptions/decorations plus price-option names; product name/selling price/price note; representative description plus notices actually inside the representative surface; menu descriptions including secondary names/product descriptions; and independent menu-area notices/widget text. Price notes (including ICE ONLY) follow product color, never category color; actual column/inline option names alone follow category color. Featured copy on the representative photo/placeholder fade keeps its local white palette (name/price white, description white at 82%), independent of product/menu-description overrides; chip colors and sold-out attenuation stay separate. Color grouping does not change any font, size, weight, layout or mobile rhythm. Time-sale chip/copy accents and sold-out state remain independent.

Optional `design.textColors` stores only edited groups. Missing/reset groups retain existing typography-role/native palettes; old `designPreview.fonts` URLs remain supported. Preview edits use the same saved Design renderer without writing customer data. The sixth group preserves legacy combined colors until editing; new editor/preview changes use version 2 to keep absent/reset information ink independent from description ink. Representative notices stay with the representative group even when only information is edited. Both editor save paths validate bounded registered color keys before the existing ownership-filtered update, preserve unrelated JSON, and both typography/design resets clear these explicit groups. There is no data migration.

Original time-sale prices derive from the local rendered price hue at 60% concentration against the local panel background. Increase concentration only as needed to reach readable 4.5:1 contrast when the selected price hue permits it; never change the chosen price hue to a new accent. Preserve the strike-through, size and discounted-price role. Featured photo prices use the existing dark readability fade. Countdown ticks do not invalidate this color derivation.

Preview labels are “이미지·텍스트칩 라운드” and “가게명·가게 설명 정렬”. The radius control keeps one concise scope line; duplicate labels and the former radius/alignment footer explanations are removed. Functionality and featured-product left alignment are unchanged.

Catalog preview controls read effective native ink, alignment and image/chip corners from the embedded renderer after layout/fonts settle, rather than presenting shared black typography fallbacks as the starter palette. Hidden measurement copies are excluded; unmounted Dining category/product/body pages use that renderer's inherited palette tokens. Reading values never creates design overrides or writes source/customer data. A color reset asks for confirmation; confirmation immediately restores that group's native ink without a separate Apply action, while cancel/Escape preserves it (see `template-preview-display-options.md`). Device, layout and content changes refresh the readout. Native opacity remains renderer-owned.

Preview alignment and radius selects show the applied choice, not a separate “템플릿 기본값” choice. Preserve fixed PC/tablet header alignment and show split alignment explicitly when applicable. The four unified radius presets describe image/chip pairs; native skins may legitimately use a different pair (for example Mocha images 0px / chips 4px). Show that actual pair or range instead of guessing a preset, and preserve percentage corners. Reading never forces the skin into a preset; Design Reset restores its native values. Generic editor selects retain their existing inheritance/saved-value behavior. Toolbar placement, device geometry and renderer styling are unchanged.

## Fixed title ratios and representative panels — 2026-10-24

Latest user approval replaces width-filling PC/tablet title sizing. Every active Basic default list/album and designer presentation uses the actual category size × **1.6** for left/center/upper-left brands and × **1.3** for top-row headers. This is the maintained font size, not a minimum that can keep growing. Width and height only determine line wrapping; there is no 40px floor, width coverage target, automatic enlargement/shrink or two-line size comparison. Prefer the fewest whole-word lines; an oversized word alone may split safely by grapheme. Keep intact neighboring words on their own lines. Preserve the existing Darumadrop metric corrections and independent mobile fitter.

Separate left rails reserve their panel padding and scrollbar before dividing the remaining width among representative and menu content tracks. The representative photo/identity and each selected menu track receive the same usable width. The painted rail includes its internal padding; its outer edge owns the ordinary gutter. The current 2026-11-11 equal-track rule above extends this geometry to top-row bodies and actual album card tracks, superseding the former top-row width exception and fixed two-logical-track album assumption. Center-column structural widths stay independent.

Upper-left auxiliary color applies to the complete natural-height representative block, including identity, photo and linked featured content. Its padding is internal; following/right menu gaps start at the painted block edge. Native photo-overlay corner blocks preserve their image/identity composition inside the colored surface. Probes and visible blocks share identical padding/height. Clearing the optional color, or matching the page color, restores unpanelled geometry; native panel defaults remain intact. No border/shadow is added. Mobile geometry remains unchanged.

The 2026-10-23 sizing rules below are superseded by this section. See `representative-panel-title-qa.md`.

## Shared fonts, title hierarchy and representative panels — 2026-10-23

This latest approved policy supersedes the older PC/tablet 75%/65% title targets, 15% two-line gain/balance gate, fixed title-height budgets, PC-only .875 reduction and proportional shrinking of representative frames. It applies to all active Basic list/album default designs and designer skins, through the same preview/editor/public renderer.

- Preview and menu editor expose one common Korean face and one common English face. Brand/category/item/price keep their own color, weight and size roles. Store descriptions and notices use the selected Korean face for every script. Saving common fonts clears legacy role face overrides via `design.commonFonts`; untouched saved menus are not migrated. Reset restores template defaults and removes that flag. Dining shares the simplified font controls but retains its own geometry and type hierarchy; Display remains separate.
- PC/tablet text-brand minimum is `max(40px × root rem scale, largest actual category font size × 1.25)`. Preferred single-line size is category × 1.75; the shared ceiling is `max(minimum, category × 2.5, slot width × .32)`, plus the existing Darumadrop metric correction. No other font/template-name branch exists. Aim toward 100% of the actual inner title cell; 70–100% is a visual preference, subordinate to minimum size and whole text. All lines share the same size. Retain an intact single line at the preferred size; otherwise prefer larger whole-word lines. If a word itself cannot fit at the minimum, use grapheme-safe lines without truncation. Recompute after fonts, content and viewport changes.
- The header's former 8–14% row allocation is an initial geometry hint. Actual title/supporting-copy height plus panel padding can grow the header; the title is never reduced to fit that hint. Uncolored confirmed one-line PC headers retain their .75 base-gap refinement; colored headers measure a full base gap from the painted bottom edge.
- Fixed PC/tablet representative photos occupy their full available rail width and the remaining vertical space, with shared minimum height `clamp(6rem, 16vh, 10rem)`. Do not shrink width together with height or enforce 4:5/4:6. Images use centered `object-fit: cover`, preserving the source ratio while cropping. ONUE upper-left photo-overlay panels are a separate geometry: preserve their native 4:3 PC/tablet frame and 1:1 mobile frame under the 2026-11-02 rule above. Photo-OFF introductions remain natural height. Logos and album/product image ratios are independent.
- A distinct auxiliary color paints a left rail to the page's top/bottom/left edges, with internal page-inset padding and the normal gap after its painted right edge. A colored top row reaches the top/left/right edges, includes its own padding, and leaves the ordinary body gap after its painted bottom edge. Loop's checker decoration remains on top of this paint. Removing an optional color, or making it equal to the page, releases colored geometry. Mocha/ROSY retain their native panel defaults. Menu editor and catalog use the same saved Design background fields and no-fill defaults.
- Mobile sizing, 20/24/48 reading rhythm, independent 44px text-brand minimum/visual ceilings and native photo ratios are unchanged. Common font choices intentionally apply across devices. Existing Darumadrop One role corrections remain 1.10/1.18.

See `docs/basic-shared-design-qa.md` for measured verification.

## Absent auxiliary swatches and word-based brand wrapping — 2026-10-23

An absent auxiliary surface displays the Adobe-style no-fill slash, distinct from explicit white. Opening or applying the unchanged absent picker never adds white. Reset stages the absent default and requires Apply; cancellation retains the committed color. Existing native panel defaults remain native. Other color roles keep their effective default swatches.

PC/tablet title selection now follows the shared hierarchy policy above. The former 15% gain, line-balance gate and 75%/65% targets are superseded. Mobile remains independent.

## Explicit preview color application and Order ink — 2026-10-23

Every catalog color picker stages spectrum, hue, keyboard and HEX edits locally. Only Apply commits the chosen color to the preview. Cancel, Escape, the close control and outside dismissal discard pending edits. The default-color reset stages that default in the picker and also requires Apply. Invalid HEX never commits. Keep all URL/device/reset behavior and panel geometry unchanged.

Time-sale explanation, deadline and remaining-time/countdown copy always use the associated chip background color, both for the default promotion color and for saved/preview overrides. Generic supporting-text color rules must exclude `.cafe-a-time-sale-time-text`; its typography still uses the shared supporting size/font. Chip foreground remains independent; discounted prices and state chips retain their existing color roles. Order fills use actual category ink and labels use the lightest rendered menu swatch, even for a deliberately bright category; only a swatch identical to the fill uses a readable fallback. Call-circle contrast behavior remains independent. This supersedes the older Order contrast-fallback policy below.

### 베이직 기본 디자인 기간할인 글자 두께 — 2026-11-19 (현행)

베이직 기본 디자인의 리스트형·앨범형에서 기간할인 안내 문구, 마감 안내, 남은 시간과 카운트다운 숫자는 Pretendard 선택 시 900을 사용한다. 다른 서체는 선택된 한글 서체 패밀리가 실제 제공하는 가장 굵은 정자체를 사용하며, 해당 폰트 파일도 로딩한다. 한 가지 굵기만 있는 패밀리는 그 굵기를 그대로 사용하고 합성 굵게 처리는 하지 않는다. 이 경우 메뉴 설명과 굵기가 같을 수 있다. PC·태블릿·모바일의 카탈로그 미리보기와 저장된 공개 메뉴판에 적용한다.

기존 설명 글자 크기·서체 선택과 기간할인 텍스트칩 배경색을 따르는 문구색 규칙을 유지한다. `lib/basic-time-sale-font.ts`에서 등록된 서체의 최대 굵기를 관리하며, 추가 파일이 필요한 패밀리는 `public/fonts/time-sale/`의 할인 전용 패밀리로 연결한다. 예를 들어 Asta Sans는 800, 고운바탕은 700, 나눔고딕은 800이다. `scripts/qa-basic-sale-fonts.mjs`에서 실제 선택한 폰트 파일과 두께를, `scripts/qa-time-sale-color-contract.mjs`에서 문구색과 칩 배경색 일치를 검증한다.

## Shared preview shapes and chip colors — 2026-10-23

Catalog Design options expose one image-radius preset for advertisement, representative, widget and product images plus text chips. Catalog and editor use the same helper: square/soft/rounded/round maps images to 0/8/16/24 CSS px and chips to their existing square/soft/rounded/pill shapes. Logos are excluded from the control; Dining full-bleed covers remain square. Previously saved independent values, including logo values, stay intact until another shared preset is selected. Template default clears only the supported image/chip overrides. Existing JSON/form fields and album image ratios remain compatible. This supersedes the independent radius and chip-shape controls described below.

Representative alignment has its own Design section. Store identity follows the selected alignment, while featured-product names, descriptions and chips always align left on every device. Keep native representative geometry, price rails, typography and mobile reading tokens unchanged.

Every Basic catalog/default/album presentation offers independent ordinary-chip and time-sale-chip background and text colors. Temporary validated `designPreview.chipColors` values apply through the shared appearance scope; background-only edits choose readable foregrounds. Sold-out/state chips, discounted price colors and original customer content remain independent. Device navigation, detached views and reset retain the existing preview contract. Dining/Display do not gain controls for unsupported chip features. The default neutral LOGO asset centers its combined icon/text artwork without changing its frame ratio.

### 베이직 확대 아이콘 박스와 좌상단 대표영역 예외 — 2026-11-19 (현행)

베이직 기본·디자인 템플릿의 리스트형·앨범형에서 상품 이미지 안의 확대 아이콘 배경 박스도 공통 라운드를 따른다. 이미지 0·8·16·24px에 각각 확대 박스 0·2·4·6px을 사용한다. 기존 개별 저장값은 상품 이미지 라운드의 1/4을 사용하되 최대 6px로 제한하며, 저장값 자체를 바꾸지 않는다. 루프베이글의 별도 고정 라운드도 이 공통 연동값을 따른다. 아이콘 도형·크기·색상·위치와 상품 이미지 전체의 확대 클릭 영역은 유지한다.

온유 테이블과 기본 좌상단 배치형은 대표영역 사진의 바깥 프레임과 내부 이미지 프레임을 항상 0px로 유지한다. 이 구조적 예외는 대표영역에만 적용하고 상품·광고·위젯 이미지와 텍스트칩은 공통 선택값을 따른다. 기존 대표 이미지 저장값은 보존하며 화면 렌더링에서만 예외를 적용한다. 대표영역의 PC·태블릿 4:3, 모바일 1:1 비율과 내용·아이콘 배치는 유지한다.

두 규칙은 PC·태블릿·모바일의 카탈로그 보기 옵션, 메뉴판 편집의 디자인 설정과 저장된 실제 메뉴판에 같은 `MenuAppearanceScope`로 적용한다. 다이닝·디스플레이에는 확대 아이콘을 추가하거나 기존 모양을 변경하지 않는다. `scripts/qa-basic-image-shapes.mjs`에서 실제 프레임 라운드, 확대 박스 연동, 대표 이미지 비율, 프리셋 변경·초기화와 이미지 확대 동작을 확인한다.

## Center-column responsive geometry and actions — 2026-11-19 (current)

User-approved final policy for ROSY ORANGE and the neutral `basic-center-column` list on PC/tablet. This replaces the 2026-10-23 side-by-side action rule and the review-only 24%-left and 50:50 trials. Mobile keeps its independent representative, Call bar, reading flow and bottom dock; other layout families, Dining, Display and retained canvas engines are unchanged.

- **Readable wide layout:** keep the representative centered in its existing 24% slot of the board's inner width, with one menu track on each side. Preserve the existing outer insets, gap, native colors and notice anchors.
- **Narrow layout:** place the same representative at the left inset and all menu content in one continuous right-hand track. After deducting the actual representative panel's inline padding, one ordinary gutter and the menu scrollbar from the board's inner width, assign **35% to representative content and 65% to menu content**. The painted rail's outer width is its 35% content plus its own padding; do not divide the painted boxes 35:65 or retain the centered 24% width after relocation.
- Choose from actual measured candidates at the same readable typography. Relocate when a centered menu track is below the shared 16rem reading floor, or when `shouldPreferWiderScrollableNames` proves that the single-track candidate resolves materially cramped names/headings. Orientation alone, sparse content and scroll height do not relocate a readable centered layout. Remeasure fonts/content and repeated width changes; restore the centered layout as soon as its width/names are readable again.
- Compute both candidates from the **full board's inner width**, never from an already relocated menu or rail. Use `selectCenterRailMenuCandidate` in `lib/basic-menu-scroll.ts` and `getRelocatedCenterRailGeometry` in `lib/representative-rail-geometry.ts`. Visible columns and hidden probes must share the selected actual width; a previous 35%-left rail must not alter the centered candidate or cause rotation oscillation.
- **Actions on both PC/tablet layouts:** stack Call above Order, same full available width and standard minimum44px height, with an8px gap. Keep each button's icon and label side by side, palette, accessible name, cart count and handler. One enabled action renders alone. Terminal table labels stay above the actions with natural height; never apply a100% column flex-basis. Do not substitute circles or shrink type to fit neighboring buttons.

The representative retains the ordinary1.5rem internal block gap and44px language trigger with24px globe at its upper-left. A distinct auxiliary surface, including ROSY ORANGE's native gradient, spans the complete page height with the existing block inset and compact inline padding; absent/equal page and auxiliary colors keep the unpanelled insets. Gutters begin at the painted rail edge. Preserve original type, images/device ratios, grouped/fill order, category/widget boundaries and fixed actions while the menu alone scrolls. No customer-data writes, new stored layout option or automatic migration is introduced.

Regression: `CENTER_RAIL_QA_BASE=<actual-server> node scripts/qa-center-rail-layout.mjs` checks actual ratio/probe widths, centered24% restoration, same-document rotation/resizing, menu order, contained scrolling, vertical Call→Order actions and dialogs, and independent mobile structure. Existing scroll/name/rail geometry unit tests cover the width floor, name-based switch and35:65 padding/scrollbar accounting. Cover/logo/palette/locale options remain subject to normal preview regression checks.

## Preview option tab contrast — 2026-10-23

The Functional/Design tab selector inside the preview option panel uses the existing dark action surface and white text for the selected tab. Unselected tabs retain the light-gray rail and readable dark-gray text. Hover, pressed and keyboard-focus states use the existing action/focus tokens, with reduced-motion support. Keep these states local to the two preview option tabs; preserve panel geometry, menu rendering and other site tab designs.

## Preview option overlay — 2026-10-21

At actual browser widths of 960px and above, catalog options start **open** as a light left-edge overlay, including links that select the Design tab. Opening or closing covers/reveals the menu without reserving a side column, shifting the centered preview, or changing its size or display scale. The dark top device/service toolbar stays centered in the full browser width; the open drawer sits below it so both controls remain usable. Drawer state must preserve the iframe document, source size and menu scroll position. Tablet/mobile use their registered dimensions/orientation; PC uses the actual outer browser viewport. Only an actual browser resize or selected device/orientation changes source geometry. This supersedes the earlier collapsed/reserved-column/scaled-preview behavior.

At narrower browser widths, options still start collapsed below the top toolbar with the approved two-column mobile controls. Explicit open/closed choices persist through tab/device navigation and browser resizing. Both layouts share temporary selections, keyboard tabs and the light color picker. The reset icon is beside each swatch; HEX remains inside the picker. Display and saved-menu preview surfaces retain their prior paths.

The option surface uses white at 94% opacity with a 16px backdrop blur, dark opaque text and solid white form controls. Unsupported backdrop filtering or reduced-transparency preferences use opaque white. Apply transparency to the surface background only, never the entire panel or its text. Keep the dark top toolbar and the established overlay geometry/defaults unchanged.

## Compact design controls — 2026-10-21

Catalog color settings use two equal columns at every panel width, including the narrow desktop sidebar. Backgrounds occupy one shared group; text colors occupy one shared “글자색” fieldset with six role labels and no per-role borders, repeated “글자색” labels or role-description captions. Each chip type keeps its own subgroup, with background/text colors side by side. Labels sit above swatch/reset controls so both controls remain usable at 320px. Common font selectors keep their independent single-column narrow-panel layout. HEX editing stays inside the collision-aware picker; no separate default/HEX textbox appears in the main panel. Picker actions, temporary designPreview values, renderer color semantics and menu reading geometry remain unchanged. This supersedes the former per-role color fieldsets and narrow-panel one-column color layout.

Basic/Dining image radius selectors share template/square/soft/rounded/round choices (native, 0, 8, 16, 24 CSS px) in catalog and editor. Dining's full-bleed cover is excluded from these controls and remains square. The 2026-10-23 shared control covers advertisement/product/widget images and excludes logos. The existing bounded numeric JSON/form contract remains compatible; non-preset stored radii show “기존 설정 유지” and remain unchanged until the user chooses another option. Template restores the native radius. The 2026-10-23 revision links chip shapes to the shared preset. Category option labels follow the actual category heading ink, including Mocha panel contrast and Rosy Orange's native accent, as well as explicit saved/preview category colors.

## Catalog functional/design options — 2026-10-21

Catalog preview controls have separate Functional and Design tabs. Existing feature checkboxes and defaults remain unchanged. Design values are temporary, validated `designPreview` URL data; they never write to a customer menu. Device/orientation/layout/feature/detached navigation retains them, while changing tabs alone must not reload the menu iframe. Reset clears only the temporary design values. Display and saved-menu preview behavior stay separate.

Typography exposes common Korean/English faces; the six text-color roles share the single “글자색” group. Existing role-to-renderer color mappings remain unchanged. Store introductions and notices use the common Korean face for both scripts. Legacy role-specific fonts are cleared only when common controls are saved. Category price-option labels retain the category font/color and existing pricing geometry.

Design backgrounds use the same saved `design.backgroundColor`, `auxiliaryBackgroundColor` and `sidebarBackgroundColor` fields read by the shared renderer; Dining cover color uses the existing separate cover setting. A distinct Basic auxiliary color adds internal panel padding inside the occupied representative slot, with the ordinary outer gutter measured from its colored edge. Neutral first/center panels release that padding when the auxiliary color is cleared or matches the page. Preserve existing native panel geometry, mobile reading gaps, image ratios and Dining page/sidebar navigation. Image/chip/album controls reuse `design.appearance` and its existing bounds/default behavior.

## Mobile option reading and shared preview parity — 2026-10-21

Latest user revision: Basic mobile lists retain the original name-side price rails and category option headings. Only a product with a visible image and exactly three visible category price options uses a full-row, three-cell price strip below photo/copy, with one add control at the right. Each cell shows its option label above its price; shared grid rows keep prices aligned even when a label wraps. This replaces the tall vertical option list without shrinking type. All other rows keep their previous mobile layout; no width-based or category-wide switch remains. Hide a category's mobile option heading only when every applicable row uses that explicit stacked exception. Fonts/internal-copy/item/section tokens and PC/tablet/Dining pricing stay unchanged. Basic albums still exclude category price columns.

Basic store introductions now use saved `--menu-font-ko` for both Korean and English, matching notices. Preserve all role sizes, colors, weights and spacing. The stored Basic image radius model retains optional advertisement/representative/product/widget/logo values, while the current shared control excludes logos and Dining covers (integer 0–32 CSS px); Dining’s full-bleed cover remains square. Absence keeps each native template's current radius. Chip shape is optional template/square/soft/rounded/pill and never changes state visibility/colors. Dining supports the remaining controls on native, neutral and album presentations. Its existing sold-out chip follows the selected chip shape. Save/reset uses the existing authorized Design action and `page_settings.design.appearance`; no schema change or customer migration. Product lightboxes retain the effective thumbnail radius. Album product ratios alone support 1:1 (default), 4:5 and 5:4 on every device; course image suppression, course single-track flow and representative ratios remain independent. The album ratio occupies its own Design section before image-radius controls. Basic list/album and Dining previews share tablet rotation under the current 2026-11-11 rule.

Every circular cart count uses the actual rendered icon ink as its background and a contrasting number, including photo-cover state changes. Image lightboxes snapshot the clicked thumbnail frame/image corner radii rather than applying an independent larger radius. These shared rules cover native, neutral and album Basic/Dining presentations.

Mocha alone defaults its original image-only character widget ON (3:1, contain, bottom-right image positioning, ordered flow placement); explicit OFF wins. Other catalog/default designs keep widgets OFF. Enabling an existing widget preserves its type, content and all editor fitting/alignment settings; only a missing catalog example receives a full image/text fallback. Widget title/body follow saved other-text ink and otherwise the actual native panel supporting ink. Mocha PC/tablet representative photos now use the common full-width remaining-height rule above; the older 4:5 proportional shrink is superseded. Mobile retains its separate natural flow.

## Strict Basic supporting-size and category examples — 2026-10-21

Latest user clarification: both this size alignment and category-wide price examples apply to Basic only. Dining retains its existing type hierarchy, including the larger cover introduction.

Active Basic PC/tablet store description, product/featured description, category description, notices, widget body and language supporting copy share one reading-supporting token: reference × .94 × .72, with the existing .75rem floor and saved global/supporting scale. The token is resolved on the reading board/frame rather than recalculated from an individual product role. This removes the 6% store/notice-versus-product difference. Description-only products no longer receive the old 5% description emphasis, on desktop/tablet or mobile; secondary-only emphasis remains independent. Mobile descriptions remain 14px with existing line-height and gap tokens. Other product/name/price/category sizes are unchanged.

Every active Basic starter has a complete category-level price-option example (up to three columns) and a complete ordinary-price note category. All products in a category with price columns have explicit values for every declared column. Every product in a demonstrated price-note category has a meaningful note; notes may differ where the drinks have different serving modes. Catalog ON fills incomplete category examples, OFF hides them, and customer data is not modified. Basic albums still exclude category price-option rails; Dining and standalone items keep their prior data rules.

## Header copy and supporting ink — 2026-10-21

Active contained-reading top rows use the common actual title/copy-height minimum above, including native language-row reservation, wrapped notices/description and colored panel padding. A long store description grows the fixed header and reduces the scrolling body. Recompute on real copy, font, logo or viewport changes and release on unmount. Mobile natural flow and legacy canvas engines remain separate.

Notice 1/2/3 use the ordinary supporting-copy ink (including the native panel palette and saved supporting-color overrides), without independent dark defaults. MELLOW and Loop Bagel starters use Poetsen One and Mogra respectively, and their registered English item names are present by default, so catalog secondary-name checkboxes infer ON while explicit OFF remains available. Saved customer fonts/content are not overwritten. MELLOW starter category headings use lowercase (`forest signature`, `espresso`, `chocolate`, `tea & ade`, `dessert`) in the Korean source and English translation; Chinese/Japanese keep their localized names. Do not force uppercase in the renderer or rewrite saved customer categories. Poetsen One is available in the shared Retro font selection for preview and Design Settings; retain existing explicit saved font choices. The original Google Fonts family uses SIL OFL1.1, with its copyright and license retained at `public/licenses/poetsen-one-OFL.txt` (source: https://github.com/google/fonts/blob/main/ofl/poetsenone/OFL.txt).

## Current Basic contained reading — 2026-10-20

The user confirmed the neutral designs and approved rollout to the six existing designer skins. All seven active Basic single-page templates now use contained reading on PC/tablet. The legacy canvas-fit and no-scroll rules below apply only to excluded/legacy presentations. Mobile keeps its independent approved reading contract.

REAL MATCHA retains its approved `RealMatchaPaged` presentation. The other six use `one-page/NativeBasicScroll`: their original `CafeDesignA` identity, header, featured carousel, product/pricing, panels, fonts, colors, decorations and image lightbox remain the visual source. They are not routed through a recolored Matcha shell. Left rails and three-cell top headers stay fixed; the central color rail remains fixed between two synchronized reading tracks on readable wide layouts, with the approved 2026-11-19 left/one-track fallback for narrow layouts; ONUE's native photo is the first flow block with menu space beneath it. ONUE keeps its dark gutters and white reading panels. Mocha keeps its full-height brown rail. Top-row and central notice anchors remain native.

Grouped/fill use the same readable device size and gap mapper, actual name-width comparison, at most three automatic menu tracks, registered order, headings shown once, and scrollable overflow. Widgets and final notices use the native category boundary; fill adds a final page inset. Fixed service actions sit outside the scrolling menu (under the representative panel for the center layout). Basic Call keeps its horizontal rectangular button, including Call-only mode; circular Call is exclusive to Dining (corrected 2026-11-01). Fade is present only while real content remains below. Display and multi-page engines remain separate; Dining preserves page navigation and adds a themed thin separator before standalone items only when categories precede them.

`qa-native-basic-scroll.mjs` measures actual viewports, order, width, names/prices, fixed rails/actions, final notices, fade, the existing mobile rhythm and preview advertisement/order/call interactions. Optional `NATIVE_QA_BASELINE` compares captured original role fonts, colors and weights (and mobile sizes).

The shared 2/3-track selector now also compares actual column-end imbalance after name readability. Only severe imbalance with material improvement and bounded extra scroll may choose two; see `basic-menu-scroll-policy.md`. Typography, registered order and mobile are unchanged.

## State, purchase alignment and repeated wrapping — 2026-10-20

Sold-out item name/price use neutral #797979, supporting copy #8b8b8b, with state priority over saved/native role colors. Chips retain their existing independent styling. Item-add controls belong to the price/purchase area on every device, including price-hidden products; this replaces the former native-mobile title-row branch. No mobile text, copy gaps, item/section rhythm or thumbnail policy changes.

The shared 2/3-track measurement includes category title text after price-header reservation. One isolated ordinary 2-line name is insufficient. Three or more repeated wrapped product names affecting at least 30% of items can select two only when the actual wider candidate removes at least three line breaks and improves at least 35% of wrapped items. Two improved wrapped category headings can also select two. Existing severe overflow/cramped-name and end-balance checks remain. Typography, registered order, center-layout fixed two tracks and mobile remain independent; there is no fourth automatic track.

Order background now retains the representative brand color, superseding the darkest-palette Order rule below. Foreground prefers the brightest menu color but falls back to readable dark/black ink for light brands (minimum 4.5 contrast). Call and solid Call-circle policies remain separate. Catalog widget options default OFF except Mocha as refined above; explicit ON retains original widget configuration without removing starter/customer widget content. Advertisement progression is five seconds with a compact active-dot ring, desktop arrows and common manual navigation; pause for hover, keyboard manipulation or background, and respect reduced motion.

## Final type and action-color unification — 2026-10-20

The active Basic contained-reading policy now applies the approved 94% product role to designer, default and album presentations equally. Product/featured copy and hidden measuring rows use the same reference token; categories/store descriptions/notices retain their reference size. Active supporting/secondary/option ratios no longer inherit Mocha/Loop skin corrections. Mobile reading sizes, gaps and brand fitting stay independent. Dining PC/tablet uses `1.06 × .94` for all skins/defaults/albums rather than a neutral-only correction. See `docs/template-typography-audit.md`.

The latest user decision supersedes the brand-color action policy above: **category-name color** fills Order and colors rectangular Call ink/border. Rectangular Call uses the brightest actual menu swatch as its surface. Dining's circular Call uses the category-name color as its fill. Order and circular Call text/icon prefer the brightest menu swatch and retain a readable fallback for a light category. Saved Design edits and catalog-preview overrides use the same shared interaction theme, so My Menu/public views and every Basic/Dining catalog template update together. Category ink remains stable through cover/logo/page changes. Loop Bagel checker bands alone follow the saved **brand-name color**; their geometry and white squares remain unchanged.

## Preview completeness and interaction palette — 2026-10-20

Explicit catalog options fill all missing eligible examples, while saved-menu/public customer data remains untouched. Category descriptions ON covers every category; ordinary images and supporting descriptions retain existing content and fill missing slots. Priced Dining courses still suppress item images and keep a single item track. Starter widgets are image+title+body except Mocha's approved default character image; explicitly enabling widgets retains the registered example and all its editor settings. Dining reuses the common widget component after page content, at category-level spacing.

Basic list/album and Dining tablet preview frames offer both landscape and portrait through the shared rotation button. Viewport-responsive rendering remains independent. The former top-left top-row language placement is superseded by the current Basic identity and top-row information section above. Sunday no longer draws its between-category decorative rule; semantic category gaps remain.

Rectangular Call uses the brightest menu surface and readable representative ink/border. Order uses the representative brand fill and bright readable text, with a dark-ink contrast fallback for light brands, as refined above. Both choose a readable fallback if the palette cannot provide contrast; transparent/photo pixels and site chrome are not palette swatches. Existing solid Call circles retain their representative accent independently of Order. Item-add icons mix their inherited ink with 32% white (already-white text cannot become brighter). Basic price-note/price pairs reserve a shared 0.375rem horizontal gap, including native skins and neutral designs. The dark photo fade retains bright featured copy rather than page-ink colors.

## Initial release — REAL MATCHA contained reading (2026-10-19)

Latest approved refinement: the contained engine's category-heading bottom gap is the greater of the saved ratio and 1.25 times the item base gap, slightly above the ordinary maximum 1.20 item rhythm. Its delegated mobile wrapper alone changes heading-to-first-item 24px to 26px (1.625rem); item 20px, section 48px and internal copy tokens remain unchanged. In the shared CafeDesignA mobile price-column presentation, labels and prices reserve the same maximum intrinsic label/price widths with a 0.625rem gap and centered price alignment; this fixes overlapping long option labels without changing desktop rails. All other device/engine policies below remain independent.

The user approved promoting the tested contained-scroll presentation to formal `cafe_design_a` single-page menus. That route and the hidden compatibility test use `experimental/RealMatchaPaged.tsx`: fixed brand, shared responsive readable sizing, shared internal menu scroll, conditional background fade, and a dock outside the scroll. Saved grouped/fill preferences remain effective. Mobile still delegates unchanged to CafeDesignA. Multi-page REAL MATCHA and Display are excluded. This was the initial release boundary; the 2026-10-20 native-skin rollout above supersedes it. Other skins still do not use the Matcha shell.

For REAL MATCHA contained reading, keep the original adaptive board's PC/portrait-tablet outer inset formulas and use the same inset for visible column gutters. Category, widget and final notice boundaries share the REAL MATCHA category separation ratio (2.9) without fill-only gap expansion. Fill uses stable device-scale readable type, with menu overflow allowed, and reserves one page inset after the final content inside the scroll surface. Grouped shares the same device reading size and base gaps; category boundaries alone differ. Both modes allow menu overflow. Both layouts compare actual product-name width/wrapping at the same device type ceiling before choosing two or three menu columns; materially improved names can select two even when it scrolls. Automatic four-column rescue is removed for this contained engine. Sparse/physically narrow one-column fallback remains. The fixed action dock alone has a smaller bounded clearance. Its vertical text brand uses the latest shared `CanvasBrandTitle` hierarchy above. See `docs/basic-menu-scroll-policy.md`.


KOHI was deleted on 2026-10-16. The current adaptive inventory has seven templates including ONUE TABLE. KOHI-only rules and assets are removed; historical QA records do not make it an active template.

## Scope

Every active menu template must declare one spacing contract on its root element.

- `data-spacing-contract="canvas-fit"`: excluded/legacy PC/tablet presentations and Display templates that fill one viewport. Active Basic contained reading declares `contained-reading`.
- `data-spacing-contract="mobile-reading"`: the seven active single-page templates on phones; stable rem-based reading typography and natural scrolling, no canvas fitting or copy-visibility multipliers.
- `data-spacing-contract="contained-reading"`: all seven active Basic single-page presentations and the REAL MATCHA hidden compatibility test on PC/tablet; fixed brand column and bottom actions, one internal menu scroll canvas. Fill keeps stable device-scale readable sizing and scrolls when needed; grouped shares the same stable reading size and permits overflow. See `docs/basic-menu-scroll-policy.md`. The six native skins use `NativeBasicScroll` with their own role profiles.
- `data-spacing-contract="editorial-scroll"`: multi-page templates that preserve reading rhythm and allow natural scrolling.

New templates must select the device-appropriate contract before template-specific spacing is added. Canvas-fit fixed lengths are allowed only for hard safety bounds, one-pixel rules, safe-area offsets, and minimum control or touch sizes. Mobile-reading uses stable rem bases by design, respecting browser text scaling and customer typography settings.

## Canvas-fit templates

The active Basic contained-reading overrides above take precedence. Excluded/legacy canvas-fit presentations retain the adaptive PC/tablet policy in `docs/one-page-adaptive-layout.md`. The three-field reference is the default; excessive actual whitespace with a safe size gain or real wrapped-copy overflow permits a stable switch to actual content. PC/tablet single-page fit never falls back to scrolling, including portrait tablets. Between-item spacing retains its template mapping and copy-aware 1/1.10/1.20 multipliers. Template category ratios, outer insets, colors, fonts and notice anchors are preserved. Display, multi-page, retired and coming-soon engines are excluded. The older no-enlargement/three-field-only policy below is superseded for these seven PC/tablet presentations.

Canvas-fit spacing must be derived from viewport or container units and bounded with `clamp()`. Single-page fit chooses a readable bounded candidate and then probes the actual rendered partition for safe enlargement. Typography and its existing gap mapping grow together; neither may break its reading floor or crop text. Display retains its separate row-budget policy.

The shared hierarchy is:

1. internal copy gap;
2. item-to-item gap (`1`);
3. category-title-to-first-item gap (`1`);
4. category-to-category gap without a divider (`2.6`);
5. category boundary with a divider (the existing balanced space on both sides of the rule).

For PC/tablet single-page item-to-item boundaries only, multiply the existing rhythm by `1.10` when just one of secondary name/description is visible, or `1.20` when neither is visible. Both visible fields, or additional promotion/origin/trait support, keep the normal rhythm. Use actual rendered/translated visibility, not the mere presence of starter fields. Do not apply this multiplier to mobile, the last item, category/heading/widget/footer boundaries, or to nested copy gaps. Declare its CSS base alias on the item stack, where the density token exists, never on a root that refers to a descendant-only variable.

### Earlier scoped PC/tablet update — 2026-10-13 (superseded)

The user subsequently requested conditional related-category regrouping, safe whitespace enlargement, linked featured names, a fixed relative header row and smaller mobile brand ceilings. The current policy is `docs/one-page-adaptive-layout.md`; this section records the earlier implementation for context.

Only three changes are approved: three-field product typography reference, the modest between-item adjustment above, and independent text-brand width fitting. Existing template-specific font/gap profiles, role ratios, outer insets, category spacing, column candidate rules, notice anchors and device detection remain unchanged. Display/multi-page and the completed mobile reading contract are excluded.

Product name + secondary-language name + description are three semantic fields, not a truncation limit for wrapped text. Primary candidate measurement uses one reference line for each supporting field even when the starter hides them. Reference paragraphs are hidden by default and enabled only synchronously during candidate calculation, then removed from flow before paint. Candidate measurement reserves the maximum 1.20 item boundary for image-led rows; actual visible boundaries use 1/1.10/1.20. Existing final DOM safety checks still take priority when real content is longer than the reference; they may back off to prevent clipping, never enlarge because supporting fields were hidden. No visible empty-copy spacer is added.

Text brands measure actual saved/starter script-aware fonts in their actual inner slot, independent of menu density. Template-owned layout shells are passed explicitly. The shared category-relative minimum and full-width visual goal above replace the earlier width-relative title floors and targets. Logos bypass fitting. Mobile retains its independent fitter.

PC/tablet line selection and header growth follow the latest shared policy above. The older two-line 15% gain/balance gate and hard 14% title-height ceiling are superseded.

Horizontal topline layouts retain three equal-width cells: description left, centered title in the middle, notices right. The title target uses that middle cell's inner width, not the full row. Explicit planned lines are nonwrapping; rendered line advance is measured at 100px with a 1.08 floor. Actual title and supporting-copy height plus padding determine the minimum header row. Mobile/body typography, menu columns and footer anchors are independent.

Widgets are category-level content blocks. A category-to-widget or widget-to-widget boundary without a divider uses the same category-to-category ratio, and widget-to-category uses the same divider or no-divider rule as a category boundary. A `bottom` widget may add flexible space above its final-column stack, but widget-to-footer-notice spacing uses the same item-to-item rhythm token and must never be replaced by a separate fixed reserve.

Single-page skins inherit these values from the CafeA spacing tokens. A skin can adjust the bounded scale, but must not replace the semantic tokens with a fixed `px` margin, padding, or gap.

Rosy Orange uses a visual correction of `1.25` from category title to first item and `3.6` between divider-free categories because its large title and title-only rows need a clearer section boundary. Real Matcha uses `2.9` between divider-free categories so its title underline and compact rows remain visually distinct. Mocha Forest uses `3` between categories and `1.2` from heading to items on PC/tablet (`1` on mobile); it must not add per-item bottom padding on top of the shared item rhythm.

REAL MATCHA single-page desktop/landscape-tablet category-to-category transitions explicitly use the `2.9` separation token. Its category boundary rule is visually hidden, so the shared divider-before token (`1`) must not replace that separation or lose the hidden divider's trailing space. The override is scoped to actual same-column visual category transitions and the single-page policy; two-column fallback uses it too. That 2026-10-11 follow-up did not change mobile/portrait-scroll spacing, category-title-to-first-item spacing, widget/footer boundaries or legacy multi-page presentations. Mobile now follows the separate 2026-10-12 contract below. Candidate measurement and final rendering use the same CSS; column counts remain content-driven, not fixed.

Viewport and fit calculations may change the base item gap, but semantic ratios are constants applied exactly once after that base calculation. Do not multiply a semantic ratio by a fit, device, density, or viewport scale again.

Display templates use the calculated content row (`--display-row`) as the base unit. Category-title-to-first-item spacing must use the same row-budget scale as item-to-item spacing.

### PC/tablet fit gap policy

All seven one-page templates use the gap mapping belonging to the selected layout mode: ordered flow, ordered balanced flow, or balanced flow. A template may keep its visual shell boundaries and category ratios, but it must not replace the common item-gap calculation or the shared `0.74` item-rhythm coefficient with a template-key-specific mapper or coefficient. Candidate measurement, committed fit state, validation and overflow backoff use the same mapping. Product-internal title/chip/secondary/promotion/description gaps and image-to-information gaps also use the common fit-linked tokens; a skin may restyle those elements but must not replace their spacing. Mobile uses the independent reading contract below.

## Single-page mobile-reading contract — 2026-10-12

The initial 18px/mobile template-ratio correction is historical (`docs/one-page-mobile-rhythm-qa.md`). The approved unified contract below is the current mobile source of truth; PC/tablet calibration remains unchanged.

Applies only to REAL MATCHA, Mocha Forest, Sunday Roasters, Van Gogh, ROSY ORANGE, Loop Bagel and ONUE TABLE. Display, multi-page and inactive engines are unchanged. Explicit preview device hints win; public views infer the device with the existing viewport hook (<768px is mobile). Portrait tablet remains a PC/tablet policy and now uses the same single-viewport engine. The earlier portrait reading-scroll behavior is superseded.

- Mobile does not fit a viewport or compress body font/gap values when there is more content. Content scrolls naturally. Only the brand title follows the independent, bounded width policy below; it never changes body type or spacing.
- Mobile selected in an explicitly wide preview/new window still uses mobile reading typography. PC media-query category/secondary sizing is excluded with a zero-specificity `:where(:not([data-cafe-a-mobile-style="true"]))` gate, preserving PC/tablet selector priority.
- Item-to-item gap is `1.25rem` (20px at the default 16px root), independent of item count, supporting-copy visibility or phone width/height. No 1.15×/1.35× adjustment on mobile. Last items have zero trailing margin.
- Stable typography bases: item name/price `1rem`, supporting copy/notices/category descriptions `0.875rem`, secondary name `0.75rem`, category `1.625rem`. Store text brand alone is width-fitted with a 44px minimum. Fonts/colors remain template-owned; old title/category/notice numeric exceptions are removed. Current one-page typography normalization fixes global/role size settings; this rollout does not introduce a new customer size control.
- Section gap is the mobile-only `3rem` token. It governs **upper brand/logo + description + optional featured area/notices → first category**, category/widget boundaries, and the final mobile footer boundary. Do not add a last-item margin or independent outer row gap on top.
- Featured enabled: its section ends the upper area. Featured disabled: header/last upper notice/ROSY ORANGE's whole brand section ends it. This preserves ordering without moving notice anchors or changing desktop fixed shells.
- PC/tablet retain their distinct category-separation ratios (2.9/3.4/3/2.6/3.25/3.6). Mobile no longer aliases those ratios and uses 48px boundaries for all seven templates.

DOM regression helpers in `scripts/lib/one-page-mobile-rhythm.mjs` assert nonzero fixed item gaps, linked upper/category/footer gaps, no copy-aware fit leakage and stable typography across 320/390/430px widths. Unit tests alone are insufficient; inspect each template and settle the PC/tablet fit before accepting rendered geometry.

### Approved unified mobile values — 2026-10-12

Applies to the same seven active single-page templates, not Display or multi-page. This mobile rollout did not change PC/tablet formulas, candidates or notice anchors; its former PC/tablet 1/1.15/1.35 ratios were separately reduced to 1/1.10/1.20 on 2026-10-13. Mobile uses its own variables rather than PC/tablet category-separation/title-device aliases.

| Role / gap | Default at 16px root |
| --- | --- |
| Item name / price / featured item name / featured price | 16px |
| Description / store description / notices / widget body | 14px |
| Secondary name / ordinary chip / price-option label | 12px |
| Category title | 26px common base; registered font-metric correction may adjust the calculated size |
| Store title | Minimum 44px; bounded width fit described below |
| Item boundary | 20px (1.25rem), regardless of copy visibility/count |
| Heading group or underline end to first item | 24px (1.5rem) |
| Category/widget/footer boundary / upper area to first category | 48px (3rem) |
| Upper control row / control touch target | 48px / at least 44px |
| Language-only row to brand | 6px in the shared stacked header |
| Upper content blocks | 24px |
| Brand/logo to store description | 12px |
| Category title to category description (either order) | 8px |
| Item title/secondary/description internal boundary | 2px; no empty-copy spacer |
| Notice paragraphs | Zero extra gap; normal supporting-copy line-height (1.5), preserving internal line breaks |
| Upper colored box inner padding | 24px |
| Responsive featured frame | 4:5, no item-count/density-driven minimum height |

Mobile representative images retain their native ratios (normally 4:5; neutral upper-left 4:3 and ONUE square). Fixed PC/tablet photos instead follow the full-width remaining-height policy above. All photos remain centered cover; transparent artwork may remove a fallback background but does not change fitting. Widgets remain independent. The editor's 1200×1500px recommendation remains a source-image recommendation, not a fixed PC/tablet frame ratio.

Common mobile sizes remain the baseline. Notices are 14px and categories use a 26px base in all seven templates; old template-key brand/category/notice size multipliers are removed. Darumadrop One alone has shared role-aware font-metric corrections (1.10 for brand, 1.18 for category) because its visible letter body is materially smaller at the same nominal size. The brand correction keeps the four-letter mobile result within the 72px visual ceiling. The correction follows the selected role font across every template and disappears when the customer selects another font; it is not a template-specific exception. All mobile supporting-copy line-height is 1.5, including Loop Bagel; its 1.38 PC/tablet correction is unchanged. Fonts, colors, starter data, featured product links, ordering and existing notice placement are preserved. Language controls use the saved/starter font variables with script-aware labels for all seven; Loop Bagel's starter remains Pretendard / Bagel Fat One, with no hardcoded UI font override.

Every one-page language trigger, including the Call-enabled mobile globe, uses the final rendered store-title color. The language popup uses the final rendered category-title color. These colors are resolved after template panels and customer typography settings, so template-specific trigger or popup color overrides are not allowed.

The boundary target is the first category block, not its first product row. A heading and its internal 24px gap come after that boundary. Colored upper-area padding belongs inside an actual wrapper; the following 48px belongs to the menu surface, not the upper color. Mocha Forest's new mobile-only upper wrapper contains its header and optional cover; the old brown-painted scroll padding must not swallow the external gap. ROSY ORANGE's existing wrapper uses 24px bottom padding and a 48px external boundary. Optional upper content must not leave empty spacer nodes.

Line rules: REAL MATCHA retains an 8px title-to-underline inset and 24px after the underline edge. Sunday Roasters is the only mobile template with a visible category-boundary rule: it splits the shared 48px category boundary evenly into 24px before and 24px after the stroke, so the rule sits between categories instead of attaching to the next heading. Its PC/tablet canvas follows the same principle by splitting that device's fluid category-boundary token evenly around the stroke. Empty description fields contribute no gap. Stroke thickness is not counted as whitespace.

Van Gogh's starter has no ordinary item chips; only active timed-sale chips render. Customer-added chips still use one black-background/white-text palette, an irregular sketch edge and no fixed border outside the editor's background/text color model.

### Current mobile brand-width policy

The earlier KOHI-only 80% pilot and the subsequent 65% / 48px policy are historical (`docs/mobile-brand-65-qa.md`). The bounded policy applies identically to all seven mobile text brands. `MobileBrandTitle` measures the selected script-aware fonts at 100px and computes against actual header inner width, not the width of the text itself. Minimum: `max(44px, 2.75rem)` for browser text scaling. Single-line visual ceiling: `max(minimum, innerWidth * 56 / 342)`; multiline ceiling: `max(minimum, innerWidth * 44 / 342)`. A one-line brand with 3–4 non-space graphemes may use `max(regular ceiling, innerWidth * 64 / 342)` only when its measured coverage at the regular ceiling is below 45%; one/two-character and five-or-more-character names keep the regular ceiling. These are bounded values at a 390px phone with the shared 24px left/right insets, not fixed target sizes for every title. No template-specific ceiling multiplier may override them; minimum size, whole-text preservation and wrapping remain shared.

Prefer one intact line if it fits at the minimum. Enlarge toward 100% but stop at the visual ceiling; 60–100% coverage is a preference, not an unconditional constraint for a very short customer name. When wrapping is necessary, choose the fewest balanced whole-word lines that fit at the minimum. All lines share one font size; the longest line targets 75% subject to the multiline ceiling. Minimum, ceiling and intact words take priority if 65%+ coverage is mathematically unavailable. If no whole-word partition fits, split safely at grapheme boundaries, never truncate. CJK uses grapheme-aware balancing. Exceptional very long names use natural balanced wrapping within the full inner width at the minimum without losing characters. Keep existing safe line-height and glyph padding; do not introduce ink-bound optical gap correction. Hidden measurement spans are zero-sized/overflow-clipped so a very long reference text cannot enlarge page scroll width.

Only container-width, title and typography/font-load changes recompute brand fitting. Do not observe sale timers/menu counts or feed brand results into the menu canvas fit loop. Logos use the existing logo branch. This mobile policy runs only when `onePageRhythmMode` is `mobile`; PC/tablet use the separately bounded brand fitter described above, while Display/multi-page remain excluded. Keep upper control-row/brand/copy/section gaps unchanged.

Typography profiles identify font characteristics without changing shared semantic limits. Every active Basic profile retains common 1.35rem PC and 1.30rem tablet item-name/price ceilings. Loop Bagel retains its reusable heavy-display profile and follows the same category-relative PC/tablet title hierarchy. Mobile remains independent.

## Editorial-scroll templates

Multi-page templates do not stretch or compress content to fill a viewport. They keep a stable editorial rhythm, a maximum readable width, and natural vertical scrolling.

Their page inset, column gap, section gap, item gap, and copy gap must still be fluid `clamp()` values. Content count must not drive a fit/fill loop, font reduction, or artificial vertical expansion.

## Verification

Mocha Forest's ordered menu surface owns its ivory-panel palette in React, independently of row packing and category fragmentation. Its existing panel CSS supplies wine primary/supporting ink; the brown brand rail keeps ivory ink. Do not depend on a post-layout category-rectangle scan to install the menu palette: ordered categories may have `display: contents` or span columns. Geometry checks must be accompanied by rendered menu/brand/call and language-palette checks when panel ownership changes.

REAL MATCHA boundary follow-up (2026-10-11): local in-app browser checks settled to `ready` without content clipping or horizontal overflow on tablet 1198×838 (Korean grouped/fill, Chinese/Japanese grouped) and PC 1440×900 (Korean grouped, English fill). Actual same-column category margins were exactly `2.9` times the base rhythm, including the English fill two-column fallback; the Korean grouped tablet margin was 32.23px. All 18 items remained visible. Portrait tablet 838×1198 and mobile 390×844 retained scrolling layouts with all 18 items and no horizontal clipping. KOHI tablet retained `3.4` category spacing and all 17 items; no browser error/warning logs were observed. The 537-test suite, TypeScript, targeted ESLint, production build and whitespace checks passed. These checks cover this scoped boundary change, not the remaining six templates' full proportion rollout.

Changes to an active template spacing engine require:

- the spacing contract source test;
- TypeScript and lint checks for touched files;
- PC, tablet landscape/portrait, and mobile DOM overflow checks;
- confirmation that the final settled layout has no clipped category, item, price, badge, or widget content.

### PC/tablet one-page chip placement — 2026-10-13

Measure the name's unwrapped width, chip group and row inner width in every fit candidate and final crop check. If the name alone fits but name + chips + gap does not, move the chips to the next line while preserving name/price first-row alignment. A naturally long name retains its inherent wrapping; chips move below if they add further name lines. Restore inline placement when width/font changes make the pair fit. Scope this to the seven adaptive one-page templates, excluding mobile, Display and multi-page.

### Shared top-row outer spacing — 2026-10-13

Sunday Roasters and Van Gogh share responsive outer padding and header-to-menu gap formulas. Their three-cell headers follow the actual title/copy/padding minimum above, superseding the old 65% target and hard 14% cap. Preserve native decoration and independent mobile/multi-page/Display geometry.

PC-only top-row one-line refinement applies only to uncolored headers: a confirmed one-line brand uses .75 of the shared base gap. Colored headers, multiple lines, natural wrapping, logos and tablet/mobile keep the full gap. Measure from the painted header bottom and reset on viewport/font/title changes or unmount.

### Featured-role and leader corrections — 2026-10-14

Featured name/chip/price sizes equal their respective menu counterparts in all seven one-page templates on PC/tablet/mobile. This supersedes the earlier PC/tablet featured-name-to-supporting-copy link. Descriptions/notices retain the support atom. ROSY ORANGE adaptive leaders reserve at least 0.75 name-em, remain visible beside the first name line when chips move below, and span the remaining row without a PC auto-start margin or short cap. Chip decisions reserve the leader, use unwrapped intrinsic sizes, and also move chips below when they add extra wrapped-name lines. Central-brand fourth-menu-column rescue checks all five actual columns, excluding no fixed-brand width from the readability budget.

### Calculation ownership - 2026-10-14

Adaptive packing uses registered, conventional, related and bounded free packing tiers in that order, with the existing material-improvement and barrier checks. Stable content signatures include option prices, price-column values, traits, widgets and featured settings; elapsed countdown ticks are excluded. Mobile does not install canvas-fit observers. Reuse chip measurements for identical row inputs and skip unchanged geometry/duplicate viewport notifications. The final crop check remains authoritative; caching never bypasses real content/font/viewport changes. The three-field reference is the default typography safety basis, not a permanent empty-row reservation: one/two-field content with at least 12% verified longest-column headroom, or at least 8% headroom with broad low occupancy, may switch to actual-content packing only after a safe linked size gain of at least 8%, including when the item-name atom is already at its shared ceiling.

All one-page PC/tablet typography profiles share the same product-name ceiling: 1.35rem on PC and 1.30rem on tablet. This is a visual upper bound, not a forced size; measured fit may select a smaller value. Mobile keeps its independent fixed reading policy.

### Notice/language linkage and quieter brands - 2026-10-14

For all seven one-page presentations, notice 1/2/3 and language trigger/menu labels share the menu-description size. Notice Korean and English runs both use the saved Korean font. Language UI keeps the saved Korean/English font by script. Category descriptions and time-sale supporting text share the product-description size. PC text-brand ceilings are 87.5% of their prior geometry-derived ceiling, preserving minimums and header bounds. Tablet ceilings stay unchanged. Mobile single/multiline ceilings are 56/44px at 342px inner width, preserving the 44px minimum and text; the common 3–4-grapheme, under-45%-coverage branch may raise only the single-line ceiling to 64px.

Time-sale messages, deadline labels and countdown digits also use the saved Korean font for both Korean and English in every one-page PC/tablet/mobile presentation. Discount price fonts and language UI script fonts retain their existing roles; Display and multi-page are excluded.

All one-page menu/featured text chips, including sale/sold-out badges and trait chips, use the saved Korean font for Korean and the saved English font for English. Mixed-script labels use script-aware runs. This supersedes fixed legacy chip fonts, preserving chip size/color and device-specific placement; time-sale supporting messages/countdowns keep their separate Korean-font-only rule.

### Approved two-field exception - 2026-10-14

Only name+secondary or name+description items gently increase their remaining secondary/description field by 5%. A description-only item's discount explanation and matching featured description follow that size. Three-field and name-only items do not increase. Category/store descriptions, notices and language UI keep the linked base size. This is an explicit exception to uniform description sizes, not a canvas density multiplier. Mobile uses 12.6px secondary / 14.7px description at a 16px root, keeping existing item/section/internal gaps; PC/tablet measurements include the actual increase.

### Portrait tablet grid and decorative insets - 2026-10-14

Actual balanced columns must match the fitted partition. A menu region below the existing 640px two-column width threshold keeps two columns even for dense menus; item/category counts cannot force three narrow columns. Portrait adaptive inner wrappers use their root's content-box height, excluding outer decorative padding, so Loop Bagel's featured frame and its rounded lower corners stay above the checker band. Verify both tablet orientations, actual column geometry, inter-block overlap and complete featured-frame bounds in addition to viewport overflow.

### Optional one-page Call presentation - 2026-10-14

Only an enabled Call configuration with a valid table context shows Call controls. PC/tablet use a circular Bell + call-label button in the last/rightmost menu column's measured footer, after widgets and immediately before existing lower-right notices. Without lower-right notices it docks at the lower-right content edge. In retained legacy top-row shells, the language UI occupied the footer; active Basic top rows use the current upper-right information stack above; center-brand notice anchors retain their template placement. Button accents are selected from the rendered menu palette: prefer the brand color when it contrasts with the actual surrounding panel, otherwise use a readable category/menu accent (for example wine in Mocha Forest). The icon/text choose the higher-contrast dark/light foreground. This replaces the mandatory store-name-to-circle-color link; the mobile top bar still follows the rendered store-name color. Reserve the complete footer height during fitting and include Call mode/table context in content/cache signatures; never cover items, widgets or notices or enable canvas scrolling.

The current mobile operation row uses a transparent three-slot bar: the globe-only language trigger is left, the table label is centered, and the cart or Call-only action is right. All three use the rendered store-name color. Bell and globe are both 24px (1.5rem); Table label uses the saved Korean font for every script and numeral, sharing the base product-description size token (the approved per-item 5% exception remains local to that item). The enabled Call bar is 56px high with 44px minimum controls and a 16px brand gap; when both features are off, the language-only row stays 48px with a 6px gap before the standard stacked identity. A mobile-only fixed bottom staff-call button uses the selected readable menu accent and the same action, respects the safe-area inset, and reserves an additional 5rem plus the inset after the existing bottom padding when no pattern is present. With a pattern, the in-flow sticky row reserves its measured height ahead of the lower band. The dock uses a 0.75rem (12px at default root) corner radius, above decorative checker strokes (dock z-index 80, checker 60); the dialog remains above both. Menu-reading fonts and 20/24/48 spacing remain independent. OFF restores the original controls without empty Call slots. Preview has a default-off checkbox immediately before the detached-view link, preserves its state through device/orientation/locale/new-window URLs, uses Table 1, and opens the existing simulated Call dialog without requests. Real reception/activation remains a separate backend rollout; Display and multi-page presentation are unchanged.

Loop Bagel starter and template fallback Korean font are Pretendard; saved customer typography remains authoritative. Legacy supporting-copy rules resolve the saved Korean font rather than a fixed Nanum Gothic face.

### Detached preview viewport

The new-window link preserves content, locale and Call preview flags, but omits device/orientation overrides. Actual preview routes without an explicit valid device pass no override to the renderer: the browser viewport selects PC/tablet/mobile naturally. Device iframe URLs retain their explicit device/orientation, so the framed selector still simulates its requested layout. This applies to both starter and saved-menu previews; Display and multi-page engines keep their existing responsive policies.

### Shared one-page canvas typography and available frame — 2026-10-14

All seven adaptive PC/tablet templates use category size = linked item-name size × 1.6 × saved category role scale as the common base. The registered Darumadrop One category correction follows that selected font on PC, tablet and mobile; no template-key size multiplier applies. Mobile still starts from the shared 26px category base before a registered font correction. Other legacy template/device category multipliers do not override the common base. The device type multiplier is exactly 1, so tablet 1.12 and template 1.04 multipliers cannot multiply chips/categories again after fitting. Saved fonts, weights and colors and each layout shell remain authoritative; actual pixel sizes vary with content/font/viewport fit.

Adaptive boards use the complete available root content box, without the legacy 1920px width / 1080px height ceiling. Decorative outer padding still reserves its space; the full-viewport change does not cover checker bands or change content insets. Fit caches/observers recompute against that actual frame, preserving readable rem floors, bounded font candidates, linked role sizes and final crop safety. Display, multi-page, inactive engines and all mobile 16/14/12/26px and 20/24/48px reading rules retain their independent policy.

### Visible column gutters — 2026-10-14

All seven adaptive PC/tablet templates link ordinary visible column gutters to the page inline inset (`--board-padding`), without a second density/device multiplier. ROSY has no extra menu-column inline inset. Mocha's ordinary ivory menu columns each reserve half this gutter, while the first menu column beside the brown brand panel reserves a full gutter measured from that colored edge. The brown panel and outer edges retain one page inset. Portrait Mocha already has outer board padding, so the final panel must not reserve it again. These are measured content gaps, not just CSS grid gaps, and participate in the same fit measurement.

### Colored-panel edges — 2026-10-14

For adaptive PC/tablet layouts, a menu column immediately beside a visibly colored brand panel measures its gutter from the colored background edge to the neighboring column's first content edge. Mocha Forest therefore gives the first menu column one full page-inset clearance from the brown panel edge; ordinary ivory menu-to-menu boundaries still combine two half insets into one page inset. The brown panel keeps its own full internal page inset. ROSY ORANGE already satisfies the same contract through a page-inset grid gap on each side of its gradient center rail; keep menu-column inline padding at zero so the gap is not doubled.

### Mobile language popup ink — 2026-10-15

The language trigger and its white popup surface use separate color roles. A trigger may use a bright inverse color on a dark brand panel, but mobile popup items use `--cafe-a-language-menu-ink`, falling back to the saved category role color and then `#191c1b`. Mocha Forest sets this popup role to its brown representative color. This rule changes only popup legibility; trigger color, saved script-aware fonts and PC/tablet controls remain unchanged.

### Panel-flow shell — ONUE TABLE (2026-10-16)

`brand_panel_flow` is an independent fourth PC/tablet shell. Equal-width white panels use the shared content-driven column candidates; there is no extra brand-only column and no fixed three-panel count. Page background stays customer-editable. Outer insets and panel gutters share one small bounded token; menu panel insets are separate. A render-only first atomic order barrier measures the representative area in the common packer without creating a saved customer widget. The first panel's menus continue immediately beneath it. Panel padding and the enabled last-column Call footer participate in the same fit-height budget. Typography, item rhythm, cache invalidation and category order tiers use the shared engine.

The active and retained PC/tablet representative photographs use fixed **4:3** frames. Mobile remains **1:1**, with centered cover. The 2026-11-02 restoration supersedes the intervening content-driven height rule. The 2026-10-20 review retains the mobile square: at 320px, a 4:3 frame clips logo+description+featured content at approved reading sizes. Recommend a **1600×1600px** source so one uploaded image supports both crops; PC/tablet shows the centered 1600×1200-equivalent area. The mobile square remains independent of PC/tablet title height. Language controls occupy the top-right row. Brand + store description are centered between that row and the bottom featured-product copy, with equal flexible gaps (at least 12px) on both sides. PC/tablet notices 1/2/3 occupy the rightmost panel bottom, below the optional Call button. The panel title uses the common category-relative brand fitter above; native panel controls, description and featured copy retain their composition. There is no independent 22%-of-image title cap. Actual overlap invalidates crop safety. Text-brand and logo are mutually exclusive; logos remain contained and undistorted. Disabling/hiding the representative image removes the image and its aspect-ratio reservation, retaining natural-height identity text. On white, preserve saved brand ink if it meets 4.5:1 contrast; otherwise try saved category ink, then #33221E. Image mode retains saved brand ink over a dark scrim.

Mobile reuses independent 16/14/12/26px reading type and 20/24/48px rhythm. For this shell only, the mobile 56px operation row sits inside the representative image with the shared mobile operation top inset; with Call OFF, the 48px language row aligns to the top right of the same area. Mobile notices 1/2/3 use the common right-aligned footer after the complete menu list, with the shared 48px section boundary; they never appear in the representative identity. Cover OFF keeps the controls in the natural-height plain intro. Display and multi-page engines are excluded.

### Panel-flow default and readable panel insets — 2026-10-16

PC/tablet representative frames mirror the language-control row's shared `3rem` minimum in their bottom grid row in both the active `data-native-scroll` reader and the retained canvas renderer. Without featured-product copy, this balances the top/bottom occupied bands and centers the complete brand + description group in the photograph, rather than below the language row. Featured copy may use a taller bottom row; the title safety budget reserves the greater of that copy's actual height and the controls height. Mobile composition and natural-height cover-OFF content remain unchanged.

Panel-flow shells share `BASIC_DEFAULT_LAYOUT_MODE` (`orderedBalancedFit`, 묶음형) with all Basic starters, public renderers, previews and editors. The toolbar and renderer normalize through the same helper. In grouped mode, a category heading and all its products stay in one panel even when taller than the viewport; contained vertical scrolling handles overflow. Only an explicit saved/URL `orderedFit` (채움형) choice continues products across panels, preserving registered order and intact individual products. This 2026-11-01 correction supersedes ONUE’s former fill-default exception. Menu panel content uses `clamp(2.25rem, 4vmin, 3.25rem)` on all four sides; image frames stay flush to the first panel's top and side edges. Ordinary outer gutters retain the existing small shared token. The ordered CSS-column canvas paints equal white panel backgrounds independently from text insets, measures the flush image and inset copy as one physical column, and reserves the lower-right Call footer. Mobile spacing is unchanged.

### Ordered rescue and actual copy — 2026-10-16

Before an adaptive ordered-flow reference fit commits a fourth rescue column, retry actual visible copy in the preferred one-to-three-column widths. Accept only a measured non-overflow candidate at the shared standard readable scale or above, with at least 8% wider columns; persist `actual` as the measurement basis. This avoids an unnecessary mostly empty rescue panel caused by reference-only support rows. If no safe readable candidate exists, retain reference fitting and the rescue. Content/font/viewport changes still reset the basis, and final DOM crop and footer no-go checks remain authoritative. This is shared ordered-flow safety policy, not an ONUE text-size multiplier.


### Ordered flow on wide, short canvases — 2026-10-16

The normal ordered-gap mapping is unchanged at fit font scales of 0.95 and above. Below that scale, its width-dependent floor can decrease continuously to 0.64, still bounded by the common 0.55rem CSS item-gap floor and the shared 0.74 rhythm coefficient. This lets safe preferred-width packing reduce inter-item/category spacing after text reaches its readable floor, instead of reserving a mostly empty fourth column for Call/notices. All templates using ordered PC/tablet flow share this mapping; mobile reading gaps and template panel insets are unchanged. A fourth column remains available when safe readable packing actually needs it.


### Fragment-aware ordered category boundaries — 2026-10-16

Ordered flow determines the next visual block from each category's physical `getClientRects()` fragments, not its union bounding box spanning several columns. Only the trailing fragment's following category/widget sets the block's boundary attribute. A category continued into a second column therefore retains the same common boundary token and zero last-item trailing margin as adjacent nonfragmented categories. Image-bearing categories have no separate boundary multiplier. Existing color-panel assignment and first-column divider suppression remain separate; mobile reading boundaries are unchanged.

### Ordered-flow audit follow-up — 2026-10-16

The registered next block owns ordered-flow **spacing**, even if that spacing pushes its follower into another column. Do not repeatedly remove/reapply the gap from post-layout geometry: that can alternate column breaks and miss boundaries. Physical fragments still own column decoration and supply boundaries without a registered follower. Refresh after final safety/copy/row-height changes. Adaptive 768–1023px tablets reuse the canvas boundary tokens, suppress the legacy sibling top margin and clear last-item margin once a category boundary owns it. Mobile retains its separate contract.

Header side-copy height includes its full scroll height when the current header already clips it, within the existing header ratio bounds. Central-brand grid widths must follow the candidate `--fit-columns` during measurement, including the extra brand column. A rejected actual partition cannot survive through settled-state retention. The initial audit and the subsequent ordered-row correction are recorded in `docs/one-page-ordered-layout-qa.md`. Passing the starter matrix does not guarantee every possible customer input.


### One shared ordered-row canvas — 2026-10-16

All eight adaptive PC/tablet shells use `ordered-canvas-layout.ts` and `ordered-flow-packing.ts` for ordered item flow. Keep React ownership and registered source order; measure and position existing rows at each candidate's real inner width. A heading and its first item form one atomic unit; remaining products may continue into the next column without splitting an item. The central-brand shell reserves its brand track but uses the same row packer instead of whole-category partitions. Full-bleed first-panel media retains its fixed aspect ratio and menu inset below it.

Read item gaps (including the 1/1.10/1.20 copy rhythm), heading gaps, category boundaries and separator clearances from existing computed common tokens. Do not introduce another spacing or typography scale. Suppress a category's leading separator clearance only at a column start. Keep each template's existing notice location: header/central-brand notices stay there; menu-footer notices and Call/language controls dock to the final menu column's bottom/right inset. Measure their actual height and reserve that height plus one common item gap in the last column before packing. Footer descendants cannot count as menu/footer collisions with themselves; actual menu leaves, images and widgets still undergo collision checks.

The semantic three-field reference remains the sizing constraint. Score fill using actual painted rows, so invisible reference rows cannot justify another sparse column. Reject an otherwise safe reference candidate if its actual wrapped copy clips. Keep at least one atomic content row in each selected track when enough rows exist, including the footer track. Restore actual positions after synchronous probes and clear owned positions when leaving ordered canvas mode. The side-media top-band shell may try 28%, then 24%, then 20% media width only when the previous width yields no safe ordered candidate; the chosen share belongs to fit state/cache identity. Readable text floors, all content, at most three preferred menu columns and the existing 12rem rescue-width rule remain mandatory. No canvas row packer, media-width rescue, footer reservation or fit probe may change mobile reading, Display or multi-page geometry.

## Mobile ordering controls follow-up — 2026-10-19

When Order is enabled, the mobile header shows cart only (Bell remains for Call-only). The shared bottom row shows Order, Call, or Order+Call according to independent feature flags, using the existing reserved bottom reading space. This approved control update changes no 20/24/48 body rhythm, name/price alignment, PC/tablet canvas-fit policy or Display engine. Cart UI is an explicit Pretendard 400–600 operational dialog, independent of template artwork typography.


## Dining operation surfaces

Dining operational chrome follows the current Dining page/title/copy contract above. See `docs/dining-tools-surface-qa.md` for the current verification and superseded history.

## Common Basic standard sample — 2026-11-19

All seven Basic standard designs share `ARTIMENU` and “따뜻한 한 끼를 정성껏 차립니다. 함께 나누기 좋은 곁들임과 달콤한 디저트도 즐겨보세요.”, with four categories and sixteen items: `MAIN`, `SIDES`, `DESSERTS`, `DRINKS`. The introduction in `lib/menu-ui-copy.ts` is one paragraph without forced line breaks, with English, Japanese and Chinese translations maintained together. It wraps naturally with the actual available width. `lib/basic-standard-sample.ts` owns category/item copy and prices for both catalog previews and new starters. Designer samples and Dining remain independent; switching designs must preserve existing customer content.

Basic standard list starters and catalog previews default product images and category descriptions OFF. Category-description copy remains available when enabled. Album starters retain their existing initial image/description presentation. Explicit preview options can enable the examples. Existing customer menus retain their saved content and settings.

List designs show 단품/세트 columns on every main item, with the set priced 3,000 won above the single dish. Names contain only the dish name. The normal menu description is followed by “(세트 선택 시 오늘의 수프 + 에이드 1잔 추가)”. Other categories have one price and no price options. Only drinks carry the price note `ICE ONLY`; sides and desserts have no price notes or portion labels. Preserve the existing album exclusion from price options; its main dishes keep single prices and food descriptions without the set sentence. English, Japanese and Chinese examples must use this same content without restoring the renderer’s café copy. Featured and sale references must resolve to the new sample items. Catalog thumbnails must match the updated samples.

## 다이닝 텍스트칩 색은 종류별 (2026-12-29)

- 다이닝 칩은 메뉴판 구성 › 배지에서 종류별로 배경·테두리·글자색을 고른다. 고르지 않은 값은 기존 외곽선 모양(투명 배경, 보조 글자색, 40% 테두리)을 그대로 쓴다. 기본 디자인의 채움형 `badge_styles`는 다이닝에서 읽지 않는다.

## 다이닝 휴대폰 화면은 창보다 길어지지 않는다 (2026-12-31)

휴대폰 다이닝 메뉴 페이지는 `.aube-table-page-scroll` 안에서만 스크롤한다. 도구 행 · 페이지 탭 · 스크롤 영역의 합은 창 높이와 같아야 한다. 창이 조금이라도 길면 담기 창의 요청사항을 누를 때 키보드가 메뉴 전체를 밀어 올려 페이지 탭이 도구 행 뒤로 숨는다. 하단 호출 · 주문 버튼 자리는 창이 아니라 스크롤 영역의 아래 여백으로 비운다. CSS 모듈에서 `.aube-table-*`를 쓸 때는 `:global()`로 감싼다.
