# 아티메뉴 보안 3단계 — 중요한 작업 전 본인 확인 · 인증 앱 2단계 인증 (현행, 2026-12-10)

시안: 캔버스 `Reauth` / `ReauthMobile` (사용자 승인 "시안대로 만들기").

## 본인 확인 (모든 사장님 계정)

- 아래 작업은 10분 안에 본인 확인을 마친 **로그인 세션**만 할 수 있다. 화면(`useStepUp().ensure`)과 서버(`hasRecentStepUp`) 둘 다 확인한다.
  - 회원 탈퇴 — `POST /api/account/delete`
  - 구독 환불·중도해지 — `POST /api/business-subscriptions/refund/confirm`
  - 알림톡 잔액 환불 신청 — `handleRefundForActor` (`refund-request`만, 취소는 제외)
  - 직원 초대 · 역할 변경 · 개별 권한 변경 · 메뉴판 추가 — `app/mypage/staff/actions.ts` (초대 재전송·취소, 별명, 접근 회수는 제외). 직원 관리 묶음은 **1시간** (`ensure(purpose, "staff")`, `hasRecentStepUp(supabase, "staff")`, 2026-12-16)
  - 2단계 인증 켜기·끄기 — `/api/account/mfa/enroll`, `/api/account/mfa/unenroll`
- 확인 창은 "확인하면 10분 동안(직원 관리는 1시간 동안 직원 관리는) 다시 묻지 않아요"를 보여 주고, 확인 뒤 같은 내용의 토스트를 띄운다.
- 방법: 가입 이메일로 6자리 코드(Resend, 직원 초대와 같은 발송). 코드 10분 유효, 다시 보내기 60초 뒤, 30분에 5번까지, 한 코드에 5번 틀리면 잠김. 인증 앱을 켠 사람은 인증 앱 코드가 기본이고 "이메일로 받기"로 바꿀 수 있다.
- 기록: `account_step_up_challenges` (마이그레이션 `20261210220000_account_step_up.sql`, service role 전용). 코드는 `sha256(user:session:code)`만 저장. 확인은 JWT `session_id`에 묶여 다른 기기의 세션은 쓸 수 없다. 하루 지난 행은 코드를 보낼 때 지운다.
- 개발 환경에서 메일 발송이 꺼져 있으면 코드를 서버 로그에 찍는다(운영에서는 하지 않는다).

## 인증 앱 2단계 인증 (선택)

- 계정 정보 › 2단계 인증 카드(`TwoFactorCard`): 켜기 = 본인 확인 → QR·키(Supabase TOTP, issuer "아티메뉴") → 첫 코드 확인. 끄기 = 본인 확인 → 확인 창 → 모든 TOTP factor 해제.
- 켠 사람이 로그인하면(비밀번호·카카오 모두) 세션이 aal1이라 `lib/supabase/proxy.ts`가 계정 화면(`/mypage` `/admin` `/apply` `/staff`)을 `/login/verify`로 보내고 계정 API(`lib/mfa-gate.ts`)는 401로 거절한다. 손님 메뉴판·주문·대기판·웹훅·크론은 막지 않는다.
- 복구 코드는 없다(Supabase 미지원). 휴대폰을 잃어버리면 고객센터 문의 → 본인 확인 → 관리자가 Supabase 대시보드에서 해당 사용자의 MFA factor를 지운다.
- 운영 Supabase Auth에서 TOTP MFA(기본 켜짐)가 켜져 있어야 한다.

## 남은 것

- 비밀번호 재설정 메일 링크로 들어온 세션은 aal1이라, 2단계 인증을 켠 사람은 재설정 후 계정 화면에서 인증 앱 코드를 넣게 된다(재설정 자체는 막지 않는다).


## 방금 로그인한 세션 (2026-12-16)

로그인할 때 비밀번호·메일 코드·인증 앱을 직접 넣었다면(JWT `amr`의 password · otp · totp), 그 로그인 시각이 범위(기본 10분, 직원 관리 1시간) 안이면 따로 코드를 묻지 않아요. 카카오 같은 외부 로그인과 토큰 갱신은 해당하지 않아요. 같은 세션에서 1분 안에 창을 다시 열면 새 코드를 보내는 대신 방금 보낸 코드를 그대로 써요.
