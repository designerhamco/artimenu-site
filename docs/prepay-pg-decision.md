# 아티메뉴 선결제 PG 연동 결정 (현행)

최종 결정: 2026-12-14 (사용자: "추천안대로 진행"). 제안서: https://claude.ai/artifact/Xyxpj2FbUQNydw7ik3tDQ3

## 현행 결정

- 사장님이 직접 PG와 계약하고 키를 아티메뉴에 넣는다. 판매자(merchant of record)와 정산 받는 사람은 매장이다. 아티메뉴는 돈을 받거나 정산하지 않고, 키를 암호화해 보관하고 결제창·승인·조회·취소를 대신 호출하는 기술 연동만 한다.
- PG 선택은 사장님 몫이다. 아티메뉴는 지원 순서만 정한다: 1차 토스페이먼츠 직접 연동(결제창, API 개별 연동 키 `test_ck`/`test_sk`), 2차 포트원 V2(이니시스·NICE·KCP·KSNET·스마트로·KICC·카카오페이·네이버페이 등을 사장님 포트원 채널로). 이니시스·KCP·NICE 개별 직연동은 하지 않는다.
- 아티메뉴 자체 상품 결제용 포트원 키(`PORTONE_API_SECRET`)는 매장 주문에 절대 쓰지 않는다.
- 선결제 주문은 서버가 PG에서 금액·주문 ID·통화·상태를 확인한 뒤에만 주문으로 만든다. 브라우저의 성공 응답만으로 완료하지 않는다.
- 첫 출시는 전액 취소만 한다. 부분 취소(메뉴 빼기)는 다음 단계다.
- 시크릿 키·웹훅 비밀은 앱에서 AES-256-GCM으로 암호화해 저장하고 마스터 키는 DB 밖 서버 환경변수 `ORDER_PG_SECRET_KEK`(32바이트 base64)에 둔다. 저장값 형식 `v1.<iv>.<tag>.<암호문>`(base64url), 메뉴판 ID와 키 종류를 추가 인증 데이터로 묶어 다른 행으로 옮기면 풀리지 않는다. 화면에는 끝 4자리만 보인다.
- 실결제는 아래 미확인 항목이 끝나고 파일럿 매장 1곳을 사용자가 승인한 뒤에만 켠다. 그 전까지 `getAllowedCheckoutModes().prepayAvailable`은 `false`로 둔다.

## 지금 들어간 것 (2026-12-14, 기반만)

| 부분 | 파일 | 상태 |
| --- | --- | --- |
| DB 초안 | `supabase/migrations/20261214100000_add_order_prepay_foundation.sql` | 파일만. 운영 적용 안 함. PGlite 검사 `scripts/qa-order-prepay-db.mjs` |
| 키 암호화 | `lib/order-pg-secret.ts` (+ 서버 래퍼 `lib/server/order-pg-secret-store.ts`) | 단위 테스트만 |
| 토스 서버 연동 | `lib/order-pg-toss.ts` | 승인·조회·취소·웹훅 서명 함수와 테스트. 실제 호출하는 경로 없음 |
| 결제 결과 대조 | `lib/order-prepay-verification.ts` | 승인 결과와 저장한 시도 비교 |

| 설정 화면 (2026-12-14) | `components/mypage/OrderPrepaySettings.tsx`, `lib/server/order-prepay-provider-service.ts`, `orders/settings/prepay-actions.ts`, `orders/settings/pg-test/route.ts` | 주문 설정 › 선결제 설정 (사장님만). 그 아래 후결제 설정(카드 리더기 · POS, 준비 중 안내만, `components/mypage/PostpayTerminalSettings.tsx`). 키 저장·확인, 테스트 결제(승인 후 바로 취소), 연결 끊기. 마이그레이션 전에는 '준비 중' |

| 손님 결제 서버 (2026-12-14) | `supabase/migrations/20261214190000_prepay_order_checkout.sql`, `lib/server/order-prepay-checkout-service.ts`, `lib/server/order-prepay-webhook-service.ts`, `lib/order-prepay-checkout.ts`, `app/api/public-menu/orders/prepay/route.ts` · `prepay/return/route.ts`, `app/api/pg/webhook/[token]/route.ts` | 파일만. 운영 DB 적용 안 함, `ORDER_PREPAY_ENABLED` 없으면 꺼짐. PGlite 검사 `scripts/qa-order-prepay-checkout-db.mjs` |

### 손님 결제 서버 흐름

1. **준비** `POST /api/public-menu/orders/prepay` (장바구니와 같은 주문 정보): 손님 휴대폰(QR) 세션 · 선결제 고른 매장 · verified 키(운영은 실제 키만) · `ORDER_PREPAY_ENABLED=true`일 때만. `quote_prepay_order`가 후결제와 같은 함수(`private.write_postpay_order`)로 주문을 써 보고 되돌려 금액을 정한다. 결제 시도(장바구니 · 금액 · 요청 · 휴대폰)를 저장하고 `clientKey · orderId · amount · orderName · successUrl · failUrl`을 돌려준다. 같은 장바구니로 다시 누르면 열린 시도를 그대로 쓴다.
2. **돌아오기** `GET …/prepay/return` (successUrl · failUrl): 돌아온 금액이 시도와 다르면 승인하지 않는다(돈이 나가지 않음). 같으면 토스 승인 → 결과 대조 → `finalize_prepay_order`(같은 함수로 주문을 쓰고 기대 금액을 확인한 뒤 주문 `paid · pg`, 시도 `paid`를 한 트랜잭션에). 주문을 쓰지 못하면 바로 전액 취소(취소 기록 `menu_order_payment_cancellations`, 멱등 키 `prepay-auto-cancel-{시도}`)하고, 취소도 실패하면 `needs_review`. 시간 초과면 시도를 열어 두고 웹훅이 마무리한다. 끝나면 `/menu/{slug}?prepay=paid|failed|cancelled|pending&…`으로 보낸다(손님 화면이 결과를 그린다).
3. **웹훅** `POST /api/pg/webhook/{token}`: `PAYMENT_STATUS_CHANGED`만, 같은 알림은 한 번만. 몸통은 믿지 않고 토스에 주문 ID로 다시 물어 본 결과로만 주문을 쓰거나(DONE) 시도를 닫는다(ABORTED · EXPIRED).

손님 화면 (2026-12-14, 시안 CustPrepay, 사용자 승인 "2번 시작"): `PostpayOrderCartDrawer`에 지금 결제 / 매장에서 결제(처음 값 지금 결제), 버튼 "{금액} 결제하고 주문하기", 토스 결제창(카드 · 간편결제 한 창, `prepay-window.ts`), 결과 화면 `PrepayResultScreen`(완료 · 자동 취소 · 확인 중), 창 닫음 한 줄, 카드 거절 안내 + 다시 결제하기 · 매장에서 결제로 바꾸기. 메뉴판은 `isPrepayReadyForSite`(스위치 + 확인된 키)일 때만 '지금 결제'를 연다. 주문 설정의 '선결제만'은 그 전까지 '준비 중' 표시.

매장 운영 (2026-12-15, 시안 CustPrepay 11-4, 사용자 "3번부터 시작"):
- 표시: 결제 상태 `paid`는 '결제 완료 · 온라인'(주문 이력 필터 '온라인 결제 완료', 결제 수단 '온라인 결제'). 매출은 원래 `pg`를 '온라인 결제'로 셌다.
- 환불 후 취소: 온라인 결제 주문은 조리 전(접수 전 · 조리 전)에만, 주문 화면 · 주방 ⋯에서 결제·주문 취소 권한 두 개로. `refundPaidOrder` → `refundPrepayOrder`가 취소 기록(`requested`, 멱등 키 `prepay-refund-{시도}-{uuid}`)을 남기고 토스에 전액 취소를 요청한다. 성공하면 기록 `succeeded`, 주문 `cancelled · refunded`(결제 시도는 `paid`로 남는다: DB 규칙 `paid ⇔ paid_at`). 토스가 거절하면 기록 `failed`, 주문 그대로. 응답이 없으면 `needs_review`로 남기고, 다시 누르면 토스에 결제 상태를 물어 `CANCELED`면 마무리한다. 조리를 시작한 온라인 결제 주문은 환불하지 않는다(부분 취소와 함께 다음 단계).
- 손님 주문내역: 매장이 취소 · 환불한 온라인 결제 주문에 "결제한 n원은 취소했어요. 카드사에 따라 3~5일 뒤 돌아와요." (`paidOnline`, 서버가 `payment_method = pg`로 붙인다).
- 정리 크론 `GET /api/cron/close-prepay-attempts`(매일 20:45 UTC, `CRON_SECRET`, 스위치가 꺼져 있으면 건너뜀): 30분이 지나도 `ready`인 시도(최대 100건)를 토스에 물어, 결제가 없으면(404) · 승인 전(READY · IN_PROGRESS)이면 `expired`, DONE이면 주문으로 마무리한다(웹훅을 놓친 경우).

테스트 키 전 과정 확인 (2026-12-15, Preview, 매장 261203test, 사용자가 키 입력 · 결제): 키 확인 → 1,000원 시험 결제 통과 → 주문 받는 방식 '선결제 / 후결제' → QR Table 1에서 9,000원 '지금 결제'(카카오페이, 테스트) → 주문 #42 `paid · pg` · 카운터 '결제 완료 · 온라인' → 접수하기 → 환불 후 취소 → 토스 전액 취소 성공, 주문 `cancelled · refunded`. 이때 결제 시도를 `cancelled`로 바꾸는 갱신이 DB 규칙에 막혀(조용히 실패) 그 갱신을 뺐다. Preview에서 하려면 Vercel Preview에 `POSTPAY_ORDER_ENABLED` · `ORDER_DASHBOARD_ENABLED` · `TABLE_MANAGEMENT_ENABLED` · `CALL_ENABLED` · `ORDER_PREPAY_ENABLED`(모두 true)와 Supabase Auth Redirect URL `https://artimenu-site-*-designerhamcos-projects.vercel.app/**`가 필요하다(둘 다 2026-12-15 추가). 미리보기는 운영 DB를 같이 쓴다.

시범 매장 명단 (2026-12-15): `ORDER_PREPAY_ALLOWED_SITE_IDS`(쉼표로 메뉴판 ID, `*` = 모든 매장). 운영(Production)은 명단에 있는 매장만 선결제가 열리고, 명단이 비면 `ORDER_PREPAY_ENABLED=true`여도 아무 매장도 열리지 않는다. Preview · 로컬은 명단이 비면 모든 매장이 열린다(테스트 키 시험). 손님 메뉴판의 '지금 결제', 설정 화면의 선결제 선택, 결제 준비 API가 이 명단을 따른다. 이미 시작된 결제의 승인 · 웹훅 · 정리 크론 · 환불은 명단과 상관없이 마무리한다.

남은 것: 실제 키 파일럿(운영 `ORDER_PREPAY_ENABLED` + `ORDER_PREPAY_ALLOWED_SITE_IDS`에 시범 매장 ID, 웹훅 등록).

접수 전 온라인 결제 주문 (2026-12-15, 사용자 "고쳐 줘"): 접수 전 주문의 '주문 취소' 자리(서랍 · 리스트 · 휴대폰 카드)가 결제한 주문이면 '환불 후 취소'로 바뀌어, 접수하지 않고 바로 토스 전액 환불로 거절한다(받지 않을 주문이 주방 · 자동 인쇄로 넘어가지 않게).

손님 결제 버튼은 고객 메뉴판 영역이라 따로 승인한다. 손님 결제 방식(후결제 · 선결제)은 주문 받는 방식 › 손님 휴대폰 (QR)에서만 고른다. 선결제 설정은 그쪽으로 안내만 한다.

설정 화면에서 아직 확인하지 않은 것: 토스 결제창 v2 SDK(`https://js.tosspayments.com/v2/standard`)로 실제 테스트 키 결제창이 열리는지, 결과 주소로 `paymentKey`·`orderId`·`amount`가 돌아오는지. 마이그레이션을 적용한 뒤 테스트 키로 확인한다. 웹훅 주소(`/api/pg/webhook/{token}`)는 화면에 보이지만 받는 곳은 손님 결제와 함께 만든다.

## 남은 확인 (실결제 전 필수)

1. 토스페이먼츠·포트원 서면 문의: 가맹점이 솔루션사(아티메뉴)에 시크릿 키를 맡겨도 되는지, 호스팅사·연동 파트너 등록이 필요한지.
2. 변호사 검토: 전자금융거래법(전자지급결제대행 등록 대상 여부), 여신전문금융업법(가맹점 명의 대여 금지 → PG 계약 사업자와 메뉴판 사업자 일치), 전자상거래법(매장 안 QR 주문의 고지 의무).
3. 약관·개인정보 처리방침: 선결제 판매·환불 책임은 매장, 결제 기록 항목·보관 기간 추가, 새 동의 버전.
4. PG 조회로 가맹점 사업자번호를 받을 수 있는지(못 받으면 사장님 확인 체크).
5. 포트원 이용료.

## 다음 순서

1. ~~결제 확정 RPC~~ · ~~결제 준비 API~~ · ~~웹훅~~ (2026-12-14, 위 '손님 결제 서버 흐름'). 손님 결제창 화면은 시안 CustPrepay 승인됨, 다음 PR.
2. ~~30분 정리 크론~~ (2026-12-15, 매일 한 번).
3. (번호 유지)
4. ~~직원 화면: PG 주문 표시와 조리 전 전액 취소~~ (2026-12-15).
5. 테스트 키로 Preview 전 과정 확인 → 파일럿 매장 소액 실결제(사용자 승인).
6. 포트원 V2 어댑터, 부분 취소.

---

# 과거 기록: 선결제 PG 구조 권장안 (2026-08-07)

아래는 아티메뉴 포트원 계정 아래 매장을 두는 안을 검토하던 때의 기록이다. 2026-12-14 결정(사장님 직접 계약)이 우선한다. 안전 계약 10개는 그대로 유효하다.

## 결론

ArtiMenu 선결제는 `PortOne V2`를 기술 연동 계층으로 사용하는 방향을 권장한다. 저장소에는 이미 ArtiMenu 자체 상품 결제의 PortOne V2 조회·금액 검증·취소 코드가 있고, 서비스 소개와 약관도 PortOne 기반 결제를 전제로 한다.

현재 제품 방향은 음식점 주문 결제에서 각 음식점 사업자가 PG 계약과 정산의 주체, 즉 merchant of record가 되는 것이다. 독립된 사업자등록번호를 가진 여러 음식점을 PortOne 한 고객사 계정의 하위 상점으로 운영할 수 있는지, 아니면 음식점마다 별도 PortOne 계정과 API Secret이 필요한지는 PortOne의 서면 확인 전까지 확정하지 않는다.

PortOne에는 플랫폼 고객사가 음식점을 파트너(하위셀러)로 등록하고 음식점별 계좌·수수료·정산주기를 관리하는 `파트너 정산 자동화`도 있다. 공식 가이드는 배달 플랫폼이 주문별로 식당과 정산하는 경우를 사용 사례로 명시한다. 그러나 이 구조는 ArtiMenu가 플랫폼 고객사로서 하위 정산을 운영하는 별도 모델이며, 각 음식점이 직접 merchant of record가 되는 현재 방향과 동일하다고 보지 않는다.

이 확인 없이 ArtiMenu 법인 MID로 음식점 고객의 주문 결제를 받거나, 음식점별 API Secret 저장 구조를 임의로 만들지 않는다.

## 현재 저장소 감사

- 기존 ArtiMenu 상품 결제는 `lib/portone.ts`, `lib/portone-billing.ts`, `/api/payment/complete`에서 PortOne V2 API Secret을 서버 전용으로 사용한다.
- 기존 완료 경로는 브라우저 성공 응답을 그대로 신뢰하지 않고 PortOne 결제 조회, 상태, 금액, 결제 ID를 다시 검증한다.
- 음식점 주문 스키마는 `payment_status=paid`, `payment_method=pg`를 이미 표현할 수 있지만 주문별 PG 거래 ID, 취소 금액, 웹훅 처리 이력, 음식점별 merchant 설정은 아직 없다.
- 현재 후불 주문은 별도 default-off gate와 site allowlist 뒤에서만 동작하며 선결제를 시작하지 않는다.
- 기존 PortOne Secret은 ArtiMenu 자체 상품 결제용이므로 음식점 주문 결제에 재사용하지 않는다.

## 공식 문서에서 확인된 공통 조건

- PortOne V2 브라우저 결제 요청에는 `storeId`, `channelKey`, 고유한 `paymentId`가 필요하다.
- 브라우저 결제 결과만으로 완료 처리하지 않고 서버에서 결제 상태와 금액을 조회·검증해야 한다.
- 웹훅은 원문 body와 서버 SDK를 사용해 위조 여부를 검증해야 한다.
- PG MID는 계약·결제수단·과세·수수료 설정의 기준이며, PortOne 하위 상점은 각각 별도의 Store ID를 가진다.
- V2 API Secret은 Owner 또는 Admin이 발급하며 서버 밖으로 노출하면 안 된다.
- PortOne 파트너 정산 자동화는 플랫폼 고객사가 파트너(하위셀러)의 계좌, 계약, 중개수수료와 정산주기를 등록하고 주문별 정산금액과 이체 예정액을 계산하는 별도 제품이다.
- KG이니시스는 오픈마켓 고객사가 매출전표에 하위 상점 사업자등록번호·상점명·금액을 등록하는 API를 제공한다. 이 전표 기능만으로 하위 상점이 PG 계약 또는 직접 정산의 주체라는 사실이 증명되지는 않는다.
- V2 `storeDetails.businessRegistrationNumber`는 일부 PG에서 매출전표의 판매사업자 정보로 전달되는 표시 파라미터이며, merchant 계약·정산 구조를 대체하지 않는다.

공식 참고:

- [PortOne V2 인증 결제](https://developers.portone.io/opi/ko/integration/start/v2/checkout)
- [PortOne 퀵 가이드](https://developers.portone.io/opi/ko/quick-guide/payment)
- [PortOne 연동 정보와 Store ID·API Secret](https://developers.portone.io/opi/ko/console/guide/channel-manage)
- [PortOne 상점 계정 관리](https://developers.portone.io/opi/ko/console/guide/account?v=v2)
- [PortOne PG·MID 용어](https://developers.portone.io/opi/ko/support/pg-terms?v=v2)
- [PortOne 파트너 정산 자동화](https://developers.portone.io/platform/ko/readme)
- [PortOne 파트너 정산 처리 과정](https://developers.portone.io/platform/ko/guides/process)
- [KG이니시스 영수증 내 하위 상점 거래 등록](https://developers.portone.io/opi/ko/integration/pg/v2/inicis-v2?v=v2#api-%EC%98%81%EC%88%98%EC%A6%9D-%EB%82%B4-%ED%95%98%EC%9C%84-%EC%83%81%EC%A0%90-%EA%B1%B0%EB%9E%98-%EB%93%B1%EB%A1%9D)
- [PortOne V2 결제 요청의 상점 정보](https://developers.portone.io/sdk/ko/v2-sdk/payment-request?v=v2#requestpayment-%EC%9A%94%EC%B2%AD-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EC%A0%95%EC%9D%98)

## PortOne에 확인할 핵심 질문

다음 내용을 PortOne 영업 또는 기술지원에 서면으로 문의한다.

```text
ArtiMenu는 여러 독립 음식점 사업자에게 테이블 주문 SaaS를 제공합니다.
결제 대금의 merchant of record와 정산 주체는 각 음식점 사업자이며,
ArtiMenu는 결제 화면·주문·웹훅의 기술 연동만 제공합니다.

사업자등록번호와 정산 계좌가 서로 다른 음식점들을
하나의 PortOne 고객사 계정 아래 하위 상점으로 구성하고,
각 음식점 명의의 PG MID·정산을 연결할 수 있나요?

가능하다면 필요한 계약 유형, 하위 상점 생성 방식,
API Secret 범위와 웹훅 구분 방법을 알려주세요.

불가능하다면 음식점마다 별도 PortOne 계정과 API Secret이 필요한지,
SaaS 기술사가 이를 안전하게 대리 연동하는 권장 방식을 알려주세요.

또한 PortOne 파트너 정산 자동화를 사용하는 대안에서는
PG 가맹점과 결제 판매 주체가 ArtiMenu와 음식점 중 누구인지,
카드 매출전표에 어느 사업자가 판매자로 표시되는지,
ArtiMenu가 부담하는 계약·정산·세금계산서·지급 책임을 알려주세요.
```

API Secret, MID 비밀번호, 계약 서류 원본은 채팅이나 저장소에 붙이지 않는다. 답변에는 계약 구조와 필요한 식별자 종류만 남긴다.

## 답변과 무관하게 고정할 안전 계약

1. 브라우저에는 결제 요청에 필요한 공개 식별자만 전달한다.
2. API Secret과 웹훅 Secret은 서버 전용 secret store에서 참조하고 일반 테이블에 평문 저장하지 않는다.
3. 서버가 주문 예정 금액과 통화를 먼저 고정하고 예측 불가능한 `paymentId`를 발급한다.
4. 결제 완료는 PortOne 조회 또는 검증된 웹훅으로 상태·금액·통화·주문 식별자가 모두 일치할 때만 인정한다.
5. 결제 완료와 주문 생성은 같은 idempotency key로 재시도 가능해야 한다.
6. 결제 성공 후 주문 생성 실패는 자동 재처리 대상이며 새 결제를 요구하지 않는다.
7. 웹훅은 중복·역순·지연 도착을 정상 상황으로 처리한다.
8. 취소·부분취소·환불은 원 결제와 누적 취소 가능액을 서버에서 다시 확인한다.
9. Production은 명시적 feature gate와 승인된 pilot site allowlist 전까지 fail closed 상태를 유지한다.
10. 실결제·취소·환불은 별도 사용자 승인과 소액 pilot 절차 없이는 실행하지 않는다.

## 권장 구현 순서

PortOne 답변으로 `음식점 직접 merchant`와 `ArtiMenu 플랫폼 하위 정산` 중 제품·계약 모델을 결정하고 첫 pilot 음식점이 확정되면 다음을 작은 PR로 나눈다.

1. 음식점 merchant 설정 계약과 secret reference 구조
2. 결제 시도·웹훅 event·취소 이력 DB migration 초안과 RLS 감사
3. default-off 결제 준비 API와 모바일 PortOne V2 checkout
4. 서버 결제 조회·금액 검증과 원자적 주문 확정
5. 서명 검증 웹훅과 중복·역순 재처리
6. 전액 취소 후 정책이 확정된 범위에서 부분취소·환불
7. 로컬 mock·sandbox QA
8. 사용자 승인 아래 pilot 음식점 Production 설정과 소액 실결제

PortOne 답변 전까지는 1번의 최종 데이터 구조도 확정하지 않고, 기존 후불 주문을 그대로 유지한다.
