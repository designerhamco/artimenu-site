# 아티메뉴 약관·개인정보 처리방침 개정과 동의 기록 (6단계, 2026-12-10)

현행 규칙 문서다. 법률 검토 전 초안이며, 이 문서가 있다고 법적 검토나 운영 활성화가 끝났다는 뜻은 아니다.

## 원문 위치

- 이용약관: `lib/legal-documents.ts` (`termsContent`, 공개 `/terms`). 가격·알림톡 단가는 `lib/service-tiers.ts`의 `serviceTierPricebook`에서 읽고, 오픈 멤버 가격 기간은 `lib/policy-dates.ts`의 `PROMOTION_PERIOD_LABEL`에서 읽는다.
- 개인정보 처리방침: `app/privacy/page.tsx` (공개 `/privacy`).
- 가입 화면의 개인정보 수집·이용 동의 문서: `components/legal/SignUpConsentDocuments.tsx`.
- 알림톡 충전·환불 안내: `lib/alimtalk-billing-policy.ts` (공개 `/policies/alimtalk`).
- 시행일: `lib/policy-dates.ts`의 `POLICY_EFFECTIVE_DATE` (2026년 12월 10일).

## 이번 개정에서 더한 것

- 약관: 용어(손님, 매장 운영 기능, 이용 범위, 알림톡, 충전금, 직원 계정), 본인 확인·2단계 인증·자동 입력 방지(제6조), 체험 중 ③까지 이용(제9조), 이용 범위 ①②③과 올리기·내리기, 디스플레이 세트 할인(제10조), 오픈 멤버 가격(제15조), 매장 운영 기능(제20조), 직원 계정(제21조), 알림톡·충전금(제22조), 손님 개인정보 처리 위탁(제23조), 금지행위·면책 보강.
- 처리방침: 처리 목적·항목(직원, 알림톡, 보안), 보유기간, 수탁자(NHN Cloud, Resend, Cloudflare), 손님 개인정보 수탁 처리(제7조), Cloudflare·Resend 국외 이전, 안전성 조치.

## 동의 기록

- 버전: `lib/consent-records.ts`의 `CONSENT_POLICY_VERSION` (terms, privacy). 문서를 고쳐 다시 동의를 받아야 하면 이 값을 올린다.
- 기록: `account_consent_records` (마이그레이션 `20261210230000_account_consent_records.sql`, 배포 전 운영 DB에 적용). 종류 terms · privacy · marketing, 버전, 동의 여부, 경로 sign_up · reconsent · marketing_settings, 시각. 탈퇴 뒤에도 분쟁 대응을 위해 남기므로 auth.users 외래 키가 없다. 쓰기는 service role만.
- 현재 버전에 동의했다는 표시는 `app_metadata.consents`. 세션 토큰에 실려 프록시(`lib/supabase/proxy.ts`)가 네트워크 없이 읽는다.
- 이메일 가입: 가입 화면 동의와 버전을 user_metadata에 담고, 인증 메일로 처음 로그인할 때 `/auth/callback`이 기록을 옮긴다(`carrySignUpConsent`).
- 카카오 가입·약관 개정 뒤 기존 회원: 로그인 직후 또는 `/mypage`·`/apply`·`/staff`에 들어갈 때 `/consent`로 간다. 가입 화면과 같은 동의 항목이고, 광고 수신은 한 번도 묻지 않은 사람에게만 묻는다.
- 광고 수신 설정 변경(계정 정보)도 기록한다.
- 유료 신청의 동의 스냅샷(`consent_snapshot`)에 termsVersion · privacyVersion을 더했다.

## 손님 휴대전화번호 30일 파기

- `menu_customer_orders.notification_phone`을 주문일로부터 30일 뒤 비운다 (`/api/cron/clear-order-phones`, 매일 20:30 UTC, `lib/order-phone-retention.ts`). 주문 내역·금액은 남긴다.
- 알림톡 발송 기록에는 가린 번호(`masked_phone`)만 있다.
- 손님 주문 담기 화면의 번호 칸 아래 안내(2026-12-11, 사용자 승인한 손님 화면 변경): "이 주문의 확인과 조리 완료 알림(카카오 알림톡)에만 쓰는 번호입니다. 주문일로부터 30일이 지나면 지웁니다." (en/ja/zh는 `lib/menu-ui-copy.ts`). 직원 주문 받기 화면에도 "번호는 30일 뒤 지워져요"를 붙였다.

## 아직 안 한 것 / 법률 검토 때 확인할 것

- Supabase·Vercel의 국외 이전 기재 여부(프로젝트 리전과 회사 소재지 확인), Cloudflare·Resend 보유기간 표현.
- 본인 확인 기록(`account_step_up_challenges`)의 파기 주기 명시.
- 손님 개인정보 수탁 조항(약관 제23조)이 개인정보 보호법 제26조 위탁 문서 요건을 채우는지.
- 오픈 날짜가 정해지면 오픈 멤버 가격 기간(`PROMOTION_*`)을 맞춘다.
