# 아티메뉴 주문·호출 서비스 규칙

Current scope reviewed with the approved Basic/Dining rollout; historical sections below are retained for provenance.

## 현재 정책과 운영 경계

- 매장 운영 대시보드의 주문·호출 요약 카드에서 사장님이 ON/OFF를 즉시 저장한다. 카드 아래에 테이블 준비 안내를 표시하고, 활성 테이블이 준비되면 안내를 숨긴다. 활성 테이블 없음/확인 실패 시 ON을 막되 기존 ON을 OFF로 바꾸는 것은 허용한다. 대기번호 사용 설정은 보류하며 기존 비활성 정책을 유지한다.
- 대시보드는 최신 서버 설정에서 해당 기능 플래그만 변경한다. 결제 방식·공용 단말·전화번호 설정과 다른 기능은 보존하며, 서버에서 소유자·이용권·운영 스위치·활성 테이블 및 동시 수정을 다시 검증한다. 대시보드와 상세 설정은 같은 저장 경로와 재검증 경계를 사용한다. 실제 매장 기능을 검수 목적으로 ON으로 바꾸지 않는다.

- 베이직과 다이닝의 기본 디자인/디자인 템플릿은 같은 호출·테이블·후불 주문 기능 계약을 사용한다. 디자인 이용권 범위는 디자인 선택권이며 운영 권한을 더 주거나 빼지 않는다. 가격은 `lib/menu-plan-pricing.ts`를 기준으로 한다.
- 실제 접수에는 활성 사업자 이용권, 공개 메뉴판, 서버에서 확인한 테이블 방문 세션, 해당 사이트의 운영 연결, 사장님이 저장한 기능 사용 설정이 모두 필요하다. 대표 QR·미리보기 체크·화면 너비만으로 권한을 얻지 않는다. Display와 알 수 없는 템플릿은 제외한다.
- 운영 연결과 직원별 권한은 각각 검사한다. 호출 관리/테이블 관리/주문 조회 권한은 독립적이며, 사장님만 주문·호출 사용 설정을 변경한다. 2026-11-02 승인에 따라 베이직·다이닝의 유효한 사업자 이용권은 사이트별 수동 allowlist 없이 운영 기능을 사용할 수 있다. 전역 비상 중단 스위치는 유지한다. 테이블은 공개 전에도 준비할 수 있고, 실제 주문·호출은 공개 후 사장님이 각각 ON으로 저장해야 한다. 아래의 사이트별 allowlist 설명은 과거 시범 운영 이력이다.
- 호출은 한 번에 한 항목만 선택한다. 항목 최대 5개·이름 30자, 직원 호출은 손님 목록 마지막이다. 기존 저장 항목과 과거 호출 스냅샷을 보존한다. 서비스별 기본 항목 불러오기는 편집 초안만 바꾸고 저장 시 반영한다.
- 베이직 기본 항목은 물 요청/식기 요청/테이블 정리/계산 요청/직원 호출, 다이닝은 주문 요청/계산 요청/와인 문의/물 요청/직원 호출이다. 기본값 SQL은 `20261021145548_align_staff_call_service_defaults.sql`이며 별도 운영 적용 기록을 확인한다. 미적용 DB는 기존 기본값과 호환된다.
- 테이블 이름 변경 시 QR 유지, QR 교체 시 이전 QR 및 방문 세션 차단, 비활성/보관 테이블의 새 접수 차단, 호출 중복 방지·재호출 제한을 유지한다. 실제 호출·테이블 생성은 검수를 위해 운영에 쓰지 않는다.
- 후불 주문은 매장 결제이며 앱이 PG 선결제를 실행하지 않는다. 현재 방문 주문내역·접수 전 미결제 고객 취소·직원 상태/수동 결제 표시는 `docs/runbooks/visit-order-history.md`의 준비·승인·운영 적용 상태를 따른다. 실제 카드 청구/환불과 운영 대상 확대는 이 문서 수정의 승인이 아니다.
- 주문을 지원하는 메뉴는 편집 화면의 가격 설정 바로 아래에서 상품 선택지를 최대 5개, 제목과 선택지 이름을 각 20자까지 등록한다. 제목을 비워두면 ‘상품 옵션’으로 표시하며 직접 입력 허용은 기본 OFF다. 선택지가 있으면 손님이 한 가지를 고른다. 직접 입력을 허용한 메뉴에서는 선택만, 최대 60자의 요청사항만, 또는 둘 다 담을 수 있다.
- 카테고리 가격 컬럼에 금액이 있는 메뉴는 상품 옵션을 특정 가격에 연결할 수 있다. 적용 대상은 컬럼 ID로 저장한다. 고객은 먼저 가격을 선택하며, 연결된 가격에서만 상품 선택지와 허용된 직접 입력을 본다. 구성품 선택지가 있는 경우 한 가지를 선택해야 하며 요청사항은 선택과 함께 담을 수 있다. 연결되지 않은 가격으로 변경하면 이전 선택과 요청을 해제한다. 주문 서버는 현재 표시 중인 해당 메뉴의 가격 컬럼 값과 금액을 검증하고, 실제 선택 가격 이름과 구성품을 이력에 기록한다.
- 다이닝 코스는 코스 가격 아래에 요청사항 입력 허용을 별도로 둔다. 기본 OFF이며, 허용하면 손님이 코스 전체에 60자까지 선택적으로 입력한다. 가격 옵션은 기존 가격 계산을 따르고 상품 선택지와 요청사항의 추가 금액은 0원이다. 선택지나 요청이 다르면 장바구니에서 다른 줄로 담긴다. 접수 시점의 선택지와 요청사항은 주문 상세의 스냅샷에 저장한다.

## 주방 대시보드

- 메뉴판별 주방 화면은 기존 주문 조회 권한을 사용한다. 접수 대기와 접수 상태는 조리전에, 조리 중인 주문은 조리중에, 조리를 완료하고 음식을 건네기 전인 주문은 조리완료에 표시한다. 메뉴·수량·선택지와 요청사항은 주문 스냅샷에서 읽는다.
- 주문 처리 권한으로 조리를 시작하고 메뉴 줄마다 체크를 저장한다. 마지막 메뉴를 체크하면 조리완료 처리 버튼이 활성화된다. 실제 완료는 버튼을 눌렀을 때 저장되며, 서버가 같은 주문의 모든 메뉴가 체크됐는지 한 번 더 확인한다. 이미 조리완료된 기존 주문도 열에서 확인할 수 있다.
- 조리완료는 같은 주문의 상태로 홀의 주문 관리에 반영된다. 직원이 음식을 건넨 뒤 주문 관리에서 픽업·서빙 완료를 누르면 주방의 조리완료 열에서 빠진다. 결제 상태와 주문 옵션은 기존 저장 규칙을 따른다.

## 2026-10-28 승인된 운영 화면·상품 정책

- 매장 운영은 테이블 관리 → 호출 관리 → 주문 관리 → QR 관리로 나눈다. 테이블 설정과 QR 다운로드/교체는 같은 테이블 행을 공유하며 대표 QR만 별도로 관리하는 페이지는 두지 않는다.
- 사장님의 주문 ON/OFF가 전체 판매 가능 메뉴에 적용된다. 상품별 orderable 및 코스별 orderableCourseIds는 저장된 과거 값으로 보존하지만 현재 주문 목록/접수의 자격 판정에는 사용하지 않는다. 품절·숨김·숨겨진 가격·비공개 카테고리/페이지·유효하지 않은 가격은 계속 제외한다. 유효한 코스 가격이 있는 카테고리는 코스 전체로 주문하고 구성품은 개별 주문하지 않는다.
- 테이블 활성화와 주문/호출 사용 설정은 독립적이다. 활성 테이블을 준비해야 ON 저장이 가능하고, OFF 저장·기존 내역 조회는 유지한다. QR 화면/API는 qr.manage, 테이블 설정/QR 교체는 기존 table.manage까지 요구한다. 직원 권한은 추가하지 않는다.
- 사용자의 “SQL 적용·현재 메뉴판 연결 후 배포” 승인 후 해당 SQL 한 건과 261022test 한 곳의 운영 대상 추가를 완료했다. 준비·검증·적용 순서는 docs/runbooks/separate-store-operations.md를 따른다. 아래 과거 상품별 opt-in 설명은 이 정책으로 대체한다.

## 과거 계약과 구현 기록

아래 내용은 이전 제품 정책/구현 이력이다. 현재 정책과 충돌하는 가격, 베이직 호출 미지원, 다이닝 전용 또는 주문 장기 비활성 설명은 위 현재 정책과 실제 서버의 개별 운영 연결 조건으로 대체한다.

## 1. Purpose

This document records the current ArtiMenu Dining feature boundary and preserves the dormant Order implementation contract for a possible distant relaunch.

Historical launch policy recorded at that time (superseded by the current scope above):

- Single-page Dining: KRW 5,900/month normal price and KRW 4,900/month launch price per design template; discount and widgets are included, while multi-page/Smart Call/Order are excluded.
- Multi-page Dining: KRW 8,900/month normal price and KRW 6,900/month launch price per design template; Smart Call and Order are currently excluded.
- New purchases are monthly template-specific subscriptions. Existing annual subscriptions remain only for billing, cancellation, refund, and data compatibility.
- QR Order and restaurant PG are dormant for the foreseeable future. Existing code and schema remain for compatibility, but public UI and writes stay fail-closed.
- `dining_aube_table_a` is the production-candidate Multi-page design. It remains hidden until its additive migration and final visual review are approved. Brew Chapter is a retired compatibility renderer.

Status labels:

- 확정: Product contract for the next implementation steps.
- 권장: Preferred direction, but details may be refined during implementation.
- 미결정: Must not be invented in code without a product decision.
- 비범위: Explicitly outside this contract.

## 2. Product Definitions

### ArtiMenu Basic / Multi-page

- 확정: Single-page and Multi-page are distinct Dining price tiers and templates can switch only within the purchased tier.
- 확정: Both tiers provide menu names, prices, descriptions, images, multilingual content, sold-out state, time sales, and public menu rendering.
- 확정: Single-page includes widgets and excludes Smart Call.
- 확정: Multi-page excludes widgets and includes Smart Call through the common public Call Layer.
- 확정: Both tiers exclude Order.

### ArtiMenu Order

- 확정: Order is dormant and is not sold, advertised as available, or activated by an environment variable.
- 확정: Existing cart, postpay, dashboard, and PG-related code remains compatibility-only for a possible future product review.
- 확정: A future relaunch requires a new explicit product decision and must keep Order outside individual template renderers.

### ArtiMenu Call

- 확정: Call lets a seated table request staff assistance.
- 확정: Smart Call is bundled only with the Multi-page Dining tier.
- 확정: Single-page, Display, and dormant Order surfaces do not expose Smart Call.
- 확정: All Multi-page templates use the same common Call Layer, table QR/session boundary, and store Call dashboard.
- 확정: The starter set contains four label-only choices (`물 요청`, `식기 요청`, `테이블 정리`, `직원 호출`); the generic staff fallback is presented last to guests, while owners can rename, reorder, activate, deactivate, add, or archive choices in Call management.
- 확정: Call choices have no separate public detail-description field. The guest modal displays the owner-managed label exactly as stored.

### Display

- 확정: Display is excluded from Order.
- 확정: Display is excluded from Call by default.
- 확정: TV/monitor Display routes must not show cart, table order, or staff call UI unless a separate future product contract changes this.

### Custom

- 확정: Custom is outside the standard Order/Call product contract.
- 권장: Custom Order/Call integration may be sold through separate consultation later.
- 미결정: Custom pricing, scope, and implementation boundaries.

## 3. Terms

| Term | Contract |
| --- | --- |
| menu_site | The menu board instance that can receive Order/Call capabilities. |
| capability | Feature permission attached to a menu_site or entitlement. |
| entitlement | Commercial access record proving that a capability is available. |
| table QR | QR tied to a physical table and allowed to create a visit session. |
| public menu QR | QR for read-only menu browsing. It does not grant order or call permission. |
| table session | Server-issued visit session created from a valid table QR. |
| orderPostpay | Capability for unpaid order submission and later in-store payment. |
| orderPrepay | Capability for PG-paid order submission. |
| call | Capability for staff call requests. |
| orderDashboard | Store-side order management surface. |
| tableSessions | Capability and infrastructure for table-based sessions. |

## 4. Service And Entitlement Relationship

Order remains a dormant capability. Smart Call is a Multi-page Dining tier capability and is still enforced independently at the server boundary.

Conceptual capabilities:

- 확정: `orderPostpay`
- 확정: `orderPrepay`
- 확정: `call`
- 확정: `tableSessions`
- 확정: `orderDashboard`

Policies:

- 확정: Postpay and Prepay Order are both product-policy disabled.
- 확정: Smart Call is enabled only by a Multi-page Dining entitlement plus the explicit site runtime allowlist.
- 확정: Capabilities attach to a `menu_site`.
- 확정: Smart Call remains available when switching between Multi-page templates and is removed when the commercial tier changes.
- 확정: If a service type does not support Order/Call, UI must remain hidden even if a capability exists.
- 확정: Personal trial and Single-page Dining do not include Order or Smart Call.
- 확정: Multi-page Dining uses the existing multi product keys and KRW 9,900 monthly price.
- 확정: Smart Call is bundled, not sold as a separate add-on.

Support matrix:

| Service | Order | Call |
| --- | --- | --- |
| Dining Single-page | 미지원 | 미지원 |
| Dining Multi-page | 미지원 | 지원 |
| Display | 미지원 | 기본 미지원 |
| Custom | 별도 계약 | 별도 계약 |

## 5. Order·Call Activation And Service Lifecycle

### Activation Priority

Order or Call visibility and execution must be evaluated in this order:

1. 확정: The `menu_site` service type supports the feature.
2. 확정: The base menu service entitlement is active.
3. 확정: The Order or Call entitlement is active.
4. 확정: The menu board is published and available for use.
5. 확정: Store operation settings are ON.
6. 확정: Current time satisfies order acceptance or call operation conditions.
7. 확정: A valid table session exists.
8. 확정: Current device context satisfies the feature policy.

If an upper condition fails, lower conditions must not expose or execute the feature.

### Base Menu Service End

- 확정: A new table session can be issued only while the base menu service is active.
- 확정: During cancel-at-period-end state, Order and Call can continue until the already paid service period ends.
- 확정: When the actual service period ends, new table sessions, new orders, and new calls are blocked.
- 확정: During retention, `pending_delete`, or `deleted` states, new Order and Call execution is not allowed.
- 확정: Existing order, payment, and call history is governed separately from menu content deletion by operations, settlement, and dispute policies.

### Order·Call Add-On End

- 확정: If the base menu service remains active but Order entitlement ends, menu browsing remains available while cart and new order creation are blocked.
- 확정: If Call entitlement ends, the Call button and new call creation are blocked.
- 확정: Order and Call are evaluated independently.
- 확정: Ending one feature does not automatically end the other.
- 확정: Existing order or call history is not immediately deleted only because the add-on ended.

### In-Progress State

- 확정: After entitlement or store operation setting turns OFF, the system does not accept new orders or calls.
- 확정: Orders and calls already received must remain visible in store management surfaces for review and completion.
- 확정: If state changes while a customer is paying or submitting an order, the server makes the final decision and clearly returns whether the order was accepted.

### Server Authority

- 확정: The server does not trust client-provided entitlement, table id, price, or orderability.
- 확정: The server revalidates `menu_site`, entitlement, table session, menu state, and prices.
- 확정: Order totals are recalculated on the server from menu and option prices.

## 6. Supported Service And Device Matrix

### Mobile

- 확정: Mobile is the primary device for real customer ordering.
- 확정: Cart can be shown only when a valid table session exists and Order is available.
- 확정: Postpay and Prepay can be submitted from mobile when enabled.
- 확정: Mobile uses a common sticky header for language, table context, Call, and cart.

### Tablet

- 확정: Tablet can browse the public menu.
- 확정: Direct order/payment is not provided by default.
- 확정: Call can be shown on tablet when a valid table session exists.
- 권장: If Order is enabled, tablet may show a "order on mobile" QR guide.

### PC

- 확정: PC can browse the public menu.
- 확정: Direct order/payment is not provided by default.
- 확정: Call can be shown on PC when a valid table session exists.
- 권장: If Order is enabled, PC may show a mobile order URL QR modal.

Device policy:

- 확정: Screen width alone must not grant mobile order permission.
- 확정: A valid table session is required for Order/Call action.
- 확정: Narrowing a desktop browser window must not unlock customer order UI.
- 권장: Device policy should consider viewport, input environment, and server-validated session state rather than user agent alone.

## 7. Common Order/Call UI

Mobile public menu header:

```text
┌──────────────────────────────────┐
│ [Language]   Store · Table 3   [Call] [Cart 2] │
└──────────────────────────────────┘
```

Layout:

- 확정: Left side is language switcher.
- 확정: Center is store name or table number.
- 확정: Right side contains Call and cart actions.
- 확정: Cart displays quantity badge.
- 확정: Header is sticky on mobile.
- 확정: Header accounts for iPhone safe area.
- 확정: Menu content must be offset so the header does not cover content.

Visibility:

- 확정: Language is shown only when two or more locales are enabled.
- 확정: Call is shown only when all are true:
  - Call entitlement active.
  - Valid table session exists.
  - Store Call setting is ON.
  - Current service and template support Call.
- 확정: Cart is shown only when all are true:
  - Order entitlement active.
  - Device is allowed for mobile ordering.
  - Valid table session exists.
  - Store order acceptance is ON.
  - Current time is orderable.
  - Current service supports Order.

Template integration:

- 확정: CafeA, Mocha Forest, future top-brand, future center-brand, and Multi-page must use the same common header.
- 확정: Template components must not implement their own Call or cart logic.
- 확정: Template renderers only render public menu content below the common layer.

Implementation status (2026-08-06):

- The shared mobile header shell is implemented in `PublicMenuExperienceShell` outside template renderers.
- The shell remains `locked` by default, so current public routes do not expose Order or Call before server-validated entitlements and table sessions exist.
- A development-only `orderCallQa` fixture verifies active, Call-only, Order-only, and no-session visibility without DB writes.
- Call and cart controls are intentionally disabled presentation shells until table session and action APIs are implemented.
- Display bypasses the shared shell and remains excluded.

## 8. Public Menu QR And Table QR

### Public Menu QR

- 확정: Public menu QR is read-only.
- 확정: It opens the public menu route.
- 확정: It does not grant Order or Call permission.
- 확정: General slug URL access must not create a table session automatically.

### Table Order QR

- 확정: Table QR identifies a physical table.
- 확정: Table QR can create a visit session.
- 확정: Table QR can enable Order and/or Call if entitlements and store settings allow it.
- 확정: Table QR must not be confused with public menu QR.

Fixed printed QR:

- 확정: QR contains a public table token.
- 확정: The printed QR does not need to be regenerated for each visit.
- 확정: Each table has a unique token.
- 확정: Token identifies a table without exposing raw internal IDs.
- 확정: Only a SHA-256 token hash is stored in the database.
- 확정: The raw token is delivered only when a table is created or its token is rotated.
- 확정: If the original QR file is lost, rotating the token creates a new downloadable QR and invalidates the old printed QR.
- 확정: A menu site can have at most 100 non-archived physical tables.

## 9. Visit Session Contract

- 확정: A visit session is issued by the server after a valid table QR is opened.
- 확정: A visit session expires after at most 12 hours.
- 확정: The raw visit-session token is stored in an HttpOnly, Secure, SameSite=Lax browser cookie.
- 확정: Only the SHA-256 visit-session token hash is stored in the database.
- 확정: Order and Call actions require a valid session.
- 확정: If the session expires, the customer must re-authenticate by rescanning QR or refreshing through a valid session flow.

Security:

- 확정: Raw `menu_site_id` plus table number is insufficient for permission.
- 확정: Guessable sequential numbers must not grant order permission.
- 확정: Public table token must be sufficiently random.
- 확정: Raw table and visit-session tokens are never stored in DB; SHA-256 hashes are stored instead.
- 확정: Session validation happens on the server.
- 확정: URL query manipulation must not switch a customer to another table.
- 확정: Session must match table and menu_site.
- 확정: Disabled or deleted tables must not create new sessions.
- 확정: Disabling, archiving, or rotating a table token revokes its active visit sessions.
- 확정: A visit session is bound to a hashed browser user-agent context as an additional theft-reduction signal.
- 확정: During order submission, the server determines table identity. Client-provided table identity is not trusted.

Implementation status (2026-08-06):

- The schema foundation defines `menu_tables` and `table_visit_sessions` as server-only, RLS-enabled tables.
- The migration enforces the 100-table limit and 12-hour maximum session lifetime at the database boundary.
- The Production migration and generated type refresh are complete and must not be reapplied.
- Owner/Manager table create, update, disable, token rotation, and archive are implemented behind the default-off `TABLE_MANAGEMENT_ENABLED` runtime gate.
- Only the token hash is persisted; the raw token and table QR path are returned once after create or rotation and are excluded from table list DTOs.
- The runtime fails closed outside active Business Basic sites using a Multi-page Dining template. The Multi-page bundle decision is complete; Production site activation remains a separate environment operation.
- Public `/table/[token]` entry is separated from the read-only menu slug route and verifies the active table hash, public menu lifecycle, Business Basic plan, and Multi-page Dining capability on the server.
- A visit-session raw token is delivered only as a Secure, HttpOnly, SameSite=Lax cookie with a database-enforced maximum lifetime of 12 hours.
- Session reuse validates menu-site identity, active table state, expiry, revocation, and the hashed User-Agent context; last-seen writes are throttled.
- A valid existing session can provide table context to the common mobile header. Smart Call additionally requires the Multi-page tier and explicit runtime allowlist; Order remains product-policy disabled.
- The table-management one-time delivery panel renders the table URL into a PNG entirely in the browser; it does not send the raw table token to a separate QR API.
- The full runtime remains behind the default-off `TABLE_MANAGEMENT_ENABLED` gate, so no Production session issuance is activated by this code change.

## 10. Postpay Order

Flow:

```text
QR scan
→ menu browse
→ add items to cart
→ submit order
→ order appears in store dashboard
→ staff takes payment through existing POS/card terminal/cash
→ staff marks manual payment complete in ArtiMenu
```

Policies:

- 확정: V1 launches Postpay before Prepay and does not initiate PG payment.
- 현재 보류: Postpay Order is not sold or activated. `tableSessions` belongs to the Multi-page Smart Call bundle.
- 확정: V1 carts are device-specific within a validated table visit session and are not shared automatically between phones.
- 확정: V1 allows at most 20 cart lines, 50 total units, 20 units per line, and 300 characters of order requests.
- 확정: Customer submits order without PG payment.
- 확정: New postpay order starts with `payment_status=unpaid`.
- 확정: Real payment happens through store POS, card terminal, or cash.
- 확정: Staff can mark `manual_paid`.
- 확정: ArtiMenu is not the card authorization party for postpay.
- 확정: Store payment record and ArtiMenu order state are separate.
- 권장: Manual payment completion should be auditable.

Implementation status (2026-08-06):

- The shared mobile shell owns a device-local cart scoped to a hashed table-visit session identifier; template renderers do not implement cart logic.
- The cart supports order-only option groups, quantity, 20-line/50-unit/20-per-line limits, and a 300-character request.
- The POST route revalidates same-origin, payload limits, HttpOnly table session, public lifecycle, Business Basic access, and explicit site allowlisting.
- The proposed `submit_postpay_order` RPC revalidates session, table, menu orderability, sold-out state, option rules, and current prices inside one short transaction before creating immutable snapshots.
- A client request UUID is reused for retries so the database returns the existing order instead of creating a duplicate.
- Production remains fail-closed unless both `POSTPAY_ORDER_ENABLED=true` and an explicit `POSTPAY_ORDER_ALLOWED_SITE_IDS` match are present. These are temporary activation safeguards, not a replacement for the final product entitlement mapping.
- The RPC migration was applied once to Production and generated types were refreshed on 2026-08-06. Do not reapply it.

## 11. Prepay Order

Flow:

```text
QR scan
→ menu browse
→ add items to cart
→ PG payment
→ server payment verification
→ confirmed order creation
→ order appears in store dashboard
```

Policies:

- 확정: Store business is the merchant of record for PG contract.
- 확정: ArtiMenu provides technical payment integration.
- 확정: Merchant/channel configuration is required per store.
- 확정: Payment secrets are server-only.
- 확정: Success screen alone is insufficient; server lookup and/or webhook verification is required.
- 확정: Idempotency is mandatory.
- 확정 (2026-12-14): The store owner picks and contracts the PG; ArtiMenu supports Toss Payments first, then PortOne V2 channels (KG Inicis, NICE, KCP, KakaoPay, NaverPay and others). See `docs/prepay-pg-decision.md`.
- 확정 (2026-12-14): PG fees and settlement are between the store and its PG; ArtiMenu never receives or settles the money.
- 확정 (2026-12-14): The first release cancels prepaid orders in full only; partial cancel (removing one menu) comes later.
- 미결정: Settlement reporting beyond the existing sales summary.

Store settings:

- 확정: Postpay ON/OFF.
- 확정: Prepay ON/OFF.
- 확정: Both can be ON.
- 확정: If both are OFF, Order is inactive.
- 확정: Call has a separate ON/OFF setting.

## 12. Menu And Option Orderability Contract

Public visibility and orderability are separate.

Examples:

| State | Public menu | Cart |
| --- | --- | --- |
| `visible=true`, `orderable=false` | Visible | Cannot add |
| `is_sold_out=true` | Visible with sold-out state | Cannot add |
| `visible=false` | Hidden | Cannot add |

Future Order concepts:

- 확정: `orderable`
- 확정: sold-out blocks ordering.
- 권장: option groups.
- 권장: option values.
- 권장: quantity limits.
- 권장: tax information.
- 권장: order availability schedule.

Important boundary:

- 확정: Existing Basic display price options are not automatically the same as order option groups.
- 확정: HOT/ICE price columns may be display-only structure.
- 확정: Real order options need required selection, additional price, min/max selection, inventory, and POS mapping.
- 확정: V1 uses separate order option groups and values with required/min/max selection and non-negative KRW price deltas.
- 비범위: V1 inventory and POS mapping remain disabled until separate contracts exist.

## 13. Order Status

Order status examples:

- 확정: `received` - order received.
- 확정: `accepted` - store confirmed before cooking.
- 확정: `cooking` - preparing.
- 확정: `ready` - ready for pickup/serving.
- 확정: `served` - served/completed.
- 확정: `cancelled` - order cancelled.

Policies:

- 확정: Order status and payment status are separate.
- 확정: Cooking can be complete while payment is still unpaid.
- 확정: Payment can be complete while cooking has not started.
- 확정: Order cancellation and payment cancellation are separate.
- 확정: Historical orders must preserve item name, price, and option snapshot.

## 14. Payment Status

Payment status examples:

- 확정: `unpaid` - no ArtiMenu-confirmed payment.
- 확정: `manual_paid` - staff marked external POS/card/cash payment as complete.
- 확정: `paid` - PG or otherwise verified automated payment.
- 확정: `cancelled` - payment cancelled.
- 확정: `refunded` - full refund complete.
- 미결정: `partially_refunded` details.

Policies:

- 확정: Payment state must not be collapsed into order state.
- 확정: Prepay payment completion must be idempotent.
- 확정: If payment succeeds but order creation fails, a recovery contract is required.

## 15. Call Contract

Initial call types:

- 확정: Staff call.
- 비범위(MVP): Water request.
- 비범위(MVP): Extra plate request.
- 비범위(MVP): Order question.
- 비범위(MVP): Other request.

MVP policy:

- 확정: MVP exposes only the Staff call preset.
- 비범위(MVP): Per-store preset enable/disable settings.

Flow:

```text
valid table session
→ Call button
→ select call type
→ create call
→ store call dashboard
→ staff acknowledge
→ staff complete
```

Call status:

- 확정: `pending`
- 확정: `acknowledged`
- 확정: `completed`
- 확정: `cancelled`

Policies:

- 확정: Rate limit repeated calls from the same table.
- 확정: An unresolved `pending` or `acknowledged` staff call is returned instead of creating a duplicate.
- 확정: After a call is completed or cancelled, the same visit session has a two-minute cooldown.
- 확정: A table visit session can create at most ten calls per rolling hour.
- 확정: Only store staff/owner can mark calls complete.
- 확정: Owner, Manager, and Order staff with `call.manage` may acknowledge and complete calls.
- 확정: Staff state transitions are only `pending → acknowledged → completed`.
- 확정: A customer may cancel only their own session's `pending` call. An acknowledged call cannot be customer-cancelled.
- 확정: A customer cannot view another table's calls.
- 확정: Call-only configuration is allowed.
- 미결정: Notification talk, push, and sound behavior.

## 16. Admin Surface Boundaries

### Menu Editor

- 확정: Menu data.
- 확정: Sold-out.
- 확정: Orderable summary or simple item orderability controls.
- 확정: Order/Call activation summary.
- 확정: Detailed order management is not inside the menu editor.

### Order Dashboard

- 확정: Realtime or near-realtime order list.
- 확정: Order detail.
- 확정: Order status changes.
- 확정: Manual payment completion.
- 확정: Cancellation.
- 권장: Browser receipt.
- 권장: Filters and daily summary.

### Call Dashboard

- 확정: Pending calls.
- 확정: Acknowledge.
- 확정: Complete.
- 확정(MVP): Recent table-level call history, limited to the latest 100 calls.
- 확정(MVP): Near-realtime polling every 15 seconds; database Realtime publication is not required.

### Settings

- 확정: Order ON/OFF.
- 확정: Postpay ON/OFF.
- 확정: Prepay ON/OFF.
- 확정: Call ON/OFF.
- 권장: Order acceptance hours.
- 권장: Call types.
- 권장: Table management.
- 권장: QR issuing.

Implementation status (2026-08-06):

- The store dashboard is implemented as a separate `/mypage/menus/[menuId]/orders` surface and never inside a menu renderer or editor.
- Reads and mutations reauthenticate and reauthorize `order.read`, `order.manage`, `order.cancel_unpaid`, and `payment.manual` at the server boundary.
- Call MVP uses the same template-independent public entry layer and a separate `/mypage/menus/[menuId]/calls` dashboard.
- The database contract is server-only with forced RLS, service-role-only grants, unresolved dedupe, a two-minute cooldown, and ten calls per session per hour.
- Customer create/cancel routes revalidate the HttpOnly table session and public Business Basic lifecycle. Staff mutations reauthenticate `call.manage` and record the acting user.
- `CALL_ENABLED` plus an explicit `CALL_ALLOWED_SITE_IDS` allowlist fail closed by default. The migration and Production activation remain separate human-approved operations.
- Status changes are forward-only conditional updates: `received` → `accepted` → `cooking` → `ready` → `served`.
- Cancellation is limited to unpaid, unserved orders with a required 1–500 character reason.
- Manual card-terminal and cash completion record `manual_paid`, the external method, timestamp, and authenticated actor; ArtiMenu does not perform card authorization.
- The dashboard refreshes every 15 seconds and prints snapshot-based browser receipts.
- The dashboard treats the first loaded ID set as a quiet baseline, then surfaces newly arrived orders or pending calls through an in-app banner and document-title count during the same browser session.
- Arrival alerts do not request browser notification permission, play sound, persist on the server, or imply an external messaging channel.
- Production remains fail-closed unless `ORDER_DASHBOARD_ENABLED=true` and the menu site is explicitly included in `ORDER_DASHBOARD_ALLOWED_SITE_IDS`.

### Subscription And Billing

- 확정: Smart Call follows the Multi-page Dining subscription lifecycle and is not purchased as a separate add-on. Dormant Order has no purchase, cancellation, or restore surface.
- 확정: Subscription management buttons must not be mixed into live order operations.

## 17. Roles And Permissions

### Customer

- 확정: View public menu.
- 확정: Order only with a valid table session and active Order capability.
- 확정: Call only with a valid table session and active Call capability.
- 확정: View own current cart/order result.

### Menu Site Owner

- 확정: Manage menu and table settings.
- 확정: Manage orders and calls.
- 확정: Mark manual payment complete.
- 확정: Change store Order/Call settings.

### Staff

- 권장: Future staff role.
- 권장: Can view orders/calls and change operational statuses.
- 미결정: Exact settings/payment permissions.

### ArtiMenu Admin

- 확정: Support-oriented read access.
- 권장: Forced cancellation or data changes require audit logs.
- 미결정: Detailed admin intervention workflow.

## 18. Template Integration Contract

Supported templates use the same interface.

Templates may know:

- 확정: Content offset needed for common mobile header.
- 확정: Whether mobile Order header is active.
- 권장: Anchor for PC/tablet mobile-order QR guide overlay.
- 확정: Menu item orderable/sold-out display state.

Templates must not know:

- 확정: Cart state management.
- 확정: Table session verification.
- 확정: Payment logic.
- 확정: Call creation API.
- 확정: Order submission API.
- 확정: PG merchant secret.
- 확정: Entitlement decision.

Policies:

- 확정: Order/Call render outside template renderer, in a common public menu shell.
- 확정: Display renderer does not receive the Order/Call shell.
- 확정: Multi-page reuses the same public Order/Call shell.
- 확정: Adding a new template must not require reimplementing cart or Call UI.

## 19. Security And Consistency Requirements

- 확정: Duplicate order submission prevention.
- 확정: Payment idempotency.
- 확정: Table session validation.
- 확정: Rate limiting.
- 권장: Audit logs for operational status and manual payment changes.
- 확정: Order item snapshot.
- 확정: Server time is authoritative.
- 권장: Store timezone is considered for order availability.
- 권장: Network retry strategy.
- 권장: Polling fallback if realtime updates fail.
- 확정: Customer-facing UI must clearly show whether an order was submitted.
- 확정: The UI must not show success for an order that was not accepted by the server.
- 확정: A recovery contract is needed when payment succeeds but order creation fails.
- 확정: Personal information and payment secrets must not be exposed to clients.

## 20. Non-Scope

- 비범위: Delivery order.
- 비범위: Pickup order MVP.
- 비범위: POS integration.
- 비범위: KakaoTalk/push/sound notification pricing.
- 비범위: PG provider selection.
- 비범위: Refund and partial refund implementation.
- 비범위: Custom product standardization.
- 비범위: Display order/call UI.

## 21. Open Decisions

Do not infer these in implementation:

- 미결정: Order/Call pricing.
- 미결정: `product_key`.
- 확정: Smart Call has no separate trial; it follows the Multi-page Dining subscription. Dormant Order has no trial.
- 확정 (2026-12-14): PG provider is the store's choice among the PGs ArtiMenu supports (Toss Payments first, then PortOne V2).
- 확정 (2026-12-14): PG fees are the store's own contract with its PG.
- 미결정: Settlement cycle.
- 미결정: Maximum staff count.
- 미결정: Refund and partial refund details.
- 미결정: KakaoTalk notification pricing.
- 미결정: POS integration vendors.
- 미결정: How customers can view existing order status after a table session expires.
- 미결정: Table move, merge, and split policy when an order is already in progress.

## 22. Implementation Sequence

1. 확정: Product contract document.
2. 확정: Common Order/Call entry slots in locked state.
3. 확정: Top-brand template.
4. 확정: Center-brand template.
5. 확정: Real Multi-page template.
6. 확정: Table/QR/session DB design.
7. 확정: Table QR and visit session.
8. 확정: Mobile cart.
9. 확정: Postpay order submission.
10. 확정: Order management dashboard.
11. 확정: Manual payment completion.
12. 확정: Browser receipt.
13. 확정: Call MVP.
14. 확정: Prepay PG onboarding.
15. 확정: Prepay payment, webhook, cancel.
16. 확정: Sales management and notifications.
17. 확정: Cross-template integration QA.

## 23. Product QA Completion Criteria

### Order

- 확정: Order possible only from valid table QR/session.
- 확정: Public menu QR cannot order.
- 확정: Real cart/order available only on mobile policy-approved contexts.
- 확정: PC/tablet show mobile order QR guide instead of direct order.
- 확정: Sold-out and non-orderable items are blocked.
- 확정: Order snapshot is stored.
- 확정: Duplicate submission is blocked.
- 확정: Postpay order state and manual payment state are separate.
- 확정: Prepay payment success and order creation are consistent.
- 확정: Owner order dashboard works.
- 확정: Order entitlement remains after template change.
- 확정: CafeA, Mocha Forest, top-brand, center-brand, and Multi-page work through the same layer.
- 확정: Display has no Order UI.

### Call

- 확정: Call possible only from valid table session.
- 확정: Call-only configuration works without Order.
- 확정: Duplicate call is prevented or rate-limited.
- 확정: Staff/owner can acknowledge and complete calls.
- 확정: A customer cannot see another table's calls.
- 확정: All supported templates use the same Call layer.
- 확정: Display has no Call UI.

## 24. Sales Summary Boundary

- 확정: The first sales dashboard is an operational summary, not a PG settlement or tax report.
- 확정: Order count is grouped by order creation time in `Asia/Seoul`.
- 확정: Collected amount is grouped by payment completion time in `Asia/Seoul` and includes only the current `manual_paid` or `paid` state.
- 확정: Cancelled and refunded payment states are excluded from collected amount.
- 확정: Menu ranking uses immutable order item names and quantities from currently completed-payment orders.
- 확정: Payment-method totals separate manual card, manual cash, and PG completion records.
- 확정: Cancelled and currently unpaid order counts use orders created in the selected Korean calendar month and are not treated as collected sales.
- 확정: Owner and Manager may access aggregate sales through `sales.read`; Order Staff and Viewer may not.
- 확정: The server reauthorizes `sales.read` before using the server-only database client and returns only aggregate DTOs.
- 확정: The sales entry stays behind the existing default-off Order Dashboard runtime and explicit site allowlist until the product entitlement is finalized.
- 확정: No schema, RLS, Production environment, settlement, or customer-data mutation is part of this milestone.

## 주문 옵션 묶음 (2026-12-04)

상태: 마이그레이션은 2026-12-04 운영 데이터베이스에 적용했고(함수 본문 지문이 저장소 파일과 일치), 코드 배포 뒤의 운영 화면 확인은 아직 하지 않았다.

- 대상: 베이직·다이닝 메뉴 아이템(코스 안 메뉴와 코스 자체는 제외).
- 저장: `menu_items.order_customization.groups` — 묶음 최대 5개, 묶음마다 `id / name / required / max / priceColumnIds? / choices[{id, name, price}]`, 선택지 최대 20개, 추가 금액 0~1,000,000원.
- 기존 단일 옵션(`title` + `choices`)은 그대로 읽고 주문도 그대로 받는다. 편집 화면에서 고칠 때만 묶음 형식으로 바뀐다.
- 손님 화면: 메뉴판에는 표시하지 않고 담기 창에서만 고른다. 유료 선택지는 `+금액`으로 표시하고 합계에 바로 더한다.
- 주문 전송: 줄마다 `optionChoiceIds`(선택지 id 목록). 금액은 클라이언트 값을 믿지 않고 `private.write_postpay_order`가 저장된 메뉴 기준으로 다시 계산한다.
- 서버 검증: 선택한 가격 옵션에 적용되는 묶음만 허용, 필수 묶음 누락·최대 개수 초과·모르는 선택지·중복은 `ORDER_CUSTOMIZATION_INVALID`.
- 묶음이 있고 가격 옵션 컬럼에 가격이 있는 메뉴는 주문할 때 항상 가격 옵션을 고른다.
- 주문 기록: `menu_customer_order_item_options`에 묶음 이름·선택지 이름·추가 금액을 남긴다(순서 22부터, 요청사항은 199).
- 화면 금액과 다르면 접수하지 않는다(2026-12-30): 손님 화면은 합계를 `expectedTotal`로 함께 보내고, 서버의 지금 금액과 다르면 후결제·선결제 모두 `PRICE_CHANGED`로 거절한 뒤 새 금액을 보여 준다. 합계를 보내지 않는 예전 화면의 주문은 그대로 받는다. 이미 접수된 주문의 재전송은 그 주문을 돌려준다. 코드: `lib/server/order-price-check-service.ts`(후결제), `order-prepay-checkout-service.ts`(선결제).
- 기간할인이 시작하거나 끝나면 열려 있는 주문 화면이 목록을 새로 받아 장바구니 금액을 맞춘다: `useOrderPriceRefresh.ts`.
- 배포 순서: 마이그레이션 `20261204134414_add_order_option_groups.sql` 적용 → 코드 배포. 순서가 바뀌면 옵션 금액이 주문 금액에 들어가지 않는다.
- 검증: `lib/menu-order-customization.test.ts`, `lib/postpay-order-payload.test.ts`, `scripts/qa-order-option-groups-db.mjs`(PGlite, 20개 확인).
- 아직 없는 것: 묶음 재사용, 묶음·선택지 이름 번역.

### 코스 주문 옵션 (2026-12-04)

상태: 마이그레이션은 2026-12-04 운영 데이터베이스에 적용했다(함수 본문 지문이 저장소 파일과 일치). 코드 배포 뒤의 운영 화면 확인은 이 문서만으로 완료로 보지 않는다.

- 대상: 다이닝의 가격 있는 코스(`menu_categories.course_price > 0`). 예: 코스 185,000원 + "와인 페어링 +120,000원" = 305,000원.
- 저장: `menu_categories.course_order_groups`(jsonb 배열, 기본 `[]`). 형식과 한도는 메뉴 아이템 묶음과 같고, 코스에는 가격 옵션 컬럼이 없으므로 `priceColumnIds`는 허용하지 않는다(`parseCourseOrderGroups`, DB check 제약).
- 편집: 메뉴판 구성의 코스 편집 화면 "주문 옵션" 카드(`CourseOrderOptionsCard`). 코스 요청사항 받기 스위치도 이 카드에 있다. 일반 카테고리로 바꿔 저장하면 코스 옵션은 비운다.
- 손님·직원 화면: 코스를 담을 때 메뉴 아이템과 같은 방식으로 고른다. 주문 줄은 `menuCategoryId` + `optionChoiceIds`.
- 서버 검증: `private.write_postpay_order`가 저장된 코스 기준으로 선택지를 확인하고 금액을 더한다. 필수 누락·최대 초과·모르는 선택지는 `ORDER_CUSTOMIZATION_INVALID`.
- 담기 창 안내 문구: 필수 1개는 "1개 선택", 필수 여러 개는 "최대 n개 선택", 필수가 아니면 "선택 사항 · 최대 n개"(가격 옵션 묶음 포함, 4개 언어).
- 배포 순서: 마이그레이션 `20261204145744_add_course_order_groups.sql` 적용 → 코드 배포. 순서가 바뀌면 `course_order_groups` 컬럼이 없어 편집 화면과 주문 목록 읽기가 실패한다.
- 검증: `lib/menu-order-customization.test.ts`, `lib/postpay-order-payload.test.ts`, `scripts/qa-order-option-groups-db.mjs`(PGlite, 코스 포함 34개 확인).

### 가격 옵션으로 값을 매긴 메뉴의 주문 금액 (2026-12-05)

상태: 마이그레이션은 운영 데이터베이스에 적용했다(함수 본문 지문이 저장소 파일과 일치). 코드 배포 뒤의 운영 화면·실제 주문 확인은 이 문서만으로 완료로 보지 않는다.

- 문제: 다이닝의 "Glass / Bottle"처럼 메뉴마다 가격 옵션(`menu_item_price_options`)으로 값을 매긴 메뉴는 `menu_items.price`가 0인 경우가 많다. 실제 주문 목록과 `private.write_postpay_order`가 이 가격 옵션을 읽지 않아, 손님 화면에서 가격 선택 없이 0원(또는 `menu_items.price`)으로 주문됐다. 미리보기는 이미 가격 옵션을 보여 주고 있어 실제 주문과 달랐다.
- 규칙: 보이는 가격 옵션 중 가격이 1원 이상인 것이 1개면 그 가격으로, 2개 이상이면 손님·직원이 하나를 골라야 주문된다(`optionValueIds`에 가격 옵션 id). 가격 문구만 있는 옵션("시가")과 숨긴 옵션은 고를 수 없다.
- 우선순위: 가격 옵션 컬럼(`menu_category_price_columns`)을 쓰는 주문은 기존 그대로다. 가격 옵션이 없는 메뉴와 코스도 그대로다.
- 주문 기록: 고른 가격 옵션 이름을 "가격 옵션" 줄로 남기고, 기본가는 고른 옵션 가격이다. 기간할인은 고른 옵션의 할인가를 적용한다(다이닝, `menu_promotion_items.price_option_id`).
- 배포 순서: 마이그레이션 `20261204151233_order_item_price_options.sql` 적용 → 코드 배포. 그 사이에는 해당 메뉴의 주문이 금액 오류 대신 거절된다.
- 검증: `lib/postpay-catalog-policy.test.ts`, `scripts/qa-order-option-groups-db.mjs`(PGlite, 44개 확인: Bottle 210,000 + 아이스 버킷 5,000 = 215,000, 미선택·중복·숨김·문구 옵션 거절).

### 가격 옵션 컬럼은 주문 옵션이 없어도 고른다 (2026-12-29)

상태: 마이그레이션은 2026-12-29 운영 데이터베이스에 적용했다(함수 본문 지문이 저장소 파일과 일치). 실제 테이블 주문 확인은 이 문서만으로 완료로 보지 않는다.

- 문제: HOT / ICE처럼 가격 옵션 컬럼에 가격이 있어도 주문 옵션 묶음이 없는 메뉴는 손님에게 고르게 하지 않고 `menu_items.price`로 주문됐다. 미리보기와 직원 주문은 이미 고르게 해서 실제 주문과 달랐다.
- 규칙: 보이는 컬럼에 가격이 있으면 주문 옵션과 상관없이 손님이 하나를 고른다. 고른 가격으로 주문되고 컬럼 이름이 주문 기록에 남는다. 가격이 한 컬럼에만 있으면(ICE만) 그 컬럼을 고른 채로 담기 창이 열린다. 컬럼 가격이 하나도 없으면 기본 가격으로 주문된다. 앞 절의 "가격 옵션 컬럼 주문은 기존 그대로"를 이 규칙이 대신한다.
- 서버: 고르지 않은 새 주문은 후결제·선결제 모두 `lib/server/order-price-column-service.ts`가 거절한다. `private.write_postpay_order`는 고른 컬럼의 가격을 받고, 이미 시작한 결제를 위해 고르지 않은 줄도 기존 가격으로 받는다.
- 범위: 다이닝은 메뉴별 가격 옵션(`menu_item_price_options`)을 써서 이미 고르게 하므로 그대로다. 디스플레이는 손님 주문도 직원 주문도 없다.
- 배포 순서: 마이그레이션 `20261229020213_order_price_columns_without_groups.sql` 적용 → 코드 배포. 순서가 바뀌면 해당 메뉴의 주문이 거절된다.
- 검증: `lib/postpay-catalog-policy.test.ts`, `scripts/qa-order-option-groups-db.mjs`.

### 스타터(템플릿 샘플)의 주문 옵션 (2026-12-05)

상태: 코드는 저장소에 있다. 운영 화면 확인 여부는 이 문서만으로 완료로 보지 않는다.

- 원본: `lib/starter-order-options.ts` 한 곳. 카테고리 키(필요하면 메뉴 키·이름)별로 옵션 묶음을 적는다.
- 쓰이는 곳: 템플릿 미리보기의 주문 체험(`buildStarterPreviewOrderCustomization`)과 새 메뉴판 생성(`createStarterMenuData` → `menu_items.order_customization`, `menu_categories.course_order_groups`). 두 곳이 같은 내용이어야 한다(`lib/starter-order-options.test.ts`).
- 범위: 베이직·다이닝의 판매 중인 모든 카탈로그 디자인. 디스플레이는 주문이 없어 제외. 이미 만든 메뉴판은 바꾸지 않는다.
- 예: 카페 커피 "커피 옵션(샷 추가 +500 / 디카페인 +500)", ICE 가격에만 "얼음", 기본 디자인 MAIN의 세트 가격에만 필수 "세트 음료", 스테이크·한우 "굽기(필수)", 다이닝 코스 "페어링(와인 +120,000 또는 +95,000)"과 "메인 굽기(필수)".
- 가격 옵션 범위: 스타터에는 컬럼 키(`ice`, `set`)로 적고, 생성할 때 실제 컬럼 id로 바꾼다. 그 컬럼이 없는 카테고리에서는 해당 묶음을 넣지 않는다.
- 번역 (2026-12-29): 스타터 옵션의 묶음·선택지 이름은 `lib/order-option-copy.ts`의 영어·일본어·중국어 문구로 옵션 창, 장바구니, 손님 주문내역에 보인다. 한국어 이름이 정확히 같을 때만 바뀌고 저장된 주문(직원 화면)은 한국어 그대로다. 스타터에 새 옵션 이름을 넣으면 세 언어도 함께 넣는다(`lib/order-option-copy.test.ts`가 확인).
- 한계: 사장님이 직접 적은 다른 옵션 이름은 적은 그대로 보인다(편집기의 주문 옵션 번역 기능은 아직 없음).

## 직접 지은 옵션·가격 칸·호출 이름 번역 (2026-12-29)

- 편집기 다국어 탭의 "옵션 · 호출"에서 번역한다. 주문 옵션 묶음·선택지(코스 포함), 가격 옵션 컬럼 이름, 호출 항목이 대상이고 한글이 없는 이름(HOT, 1L)은 나오지 않는다.
- `menu_sites.settings.custom_translations`에 종류별로 한국어 이름을 열쇠로 저장한다(DB 변경 없음). 같은 이름은 한 번만 번역한다. 이름을 바꾸면 새 이름을 다시 번역한다.
- 보이는 순서: 사장님이 저장한 번역 → 기본 사전(`lib/order-option-copy.ts`, `lib/menu-ui-copy.ts`) → 입력한 그대로. 사전과 같은 글과 빈 칸은 저장하지 않는다.
- 저장된 주문과 직원에게 가는 호출은 한국어 그대로이고 손님 화면만 번역한다.
- 메뉴 가져오기는 옵션·가격 칸 번역도 복사하고, 원본과 함께 바뀌는 메뉴판은 원본에서 저장할 때 따라간다. 호출 항목은 메뉴판마다 따로다.
