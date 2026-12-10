# Supabase Auth 이메일 템플릿 적용 런북

최종 갱신: 2026-09-09

## 목적

Supabase 기본 영문 메일 제목인 `Confirm your sign up` 등을 아티메뉴 한국어 브랜드 메일로 교체한다.

이 런북은 현재 제품에서 사용하는 다음 두 인증 메일만 대상으로 한다.

- 회원가입 이메일 인증
- 비밀번호 재설정

직원 초대 메일은 Supabase Invite가 아니라 아티메뉴의 별도 직원 초대 발송 경로를 사용하므로 이 런북에 포함하지 않는다. Magic Link, 이메일 변경, 재인증 메일은 현재 제품 흐름에서 사용하지 않으므로 임의로 활성화하거나 변경하지 않는다.

## 저장소 준비물

| Supabase 화면 | 제목 | HTML 본문 |
| --- | --- | --- |
| Confirm sign up | `[아티메뉴] 이메일 인증을 완료해 주세요` | [`docs/auth-email-templates/confirm-signup.html`](../auth-email-templates/confirm-signup.html) |
| Reset password | `[아티메뉴] 비밀번호 재설정 안내` | [`docs/auth-email-templates/reset-password.html`](../auth-email-templates/reset-password.html) |
| Security notifications › Password changed | `[아티메뉴] 비밀번호가 변경되었어요` | [`docs/auth-email-templates/password-changed.html`](../auth-email-templates/password-changed.html) (2026-12-07 준비, 미적용) |

회원가입 HTML은 Supabase의 `{{ .ConfirmationURL }}`을 사용한다. 비밀번호 재설정 HTML은 브라우저에 종속되는 PKCE 코드 교환을 피하기 위해 `{{ .SiteURL }}`과 `{{ .TokenHash }}`로 `/auth/recovery` 확인 화면을 연다. 사용자가 확인 버튼을 직접 누르면 서버가 `verifyOtp({ type: "recovery" })`로 토큰을 검증하고 `/reset-password`로 이동한다. 메일 보안 스캐너의 GET 선열람만으로 토큰이 소비되지 않도록 확인 화면의 GET 요청에서는 검증하지 않는다.

## Production 적용 상태

2026-09-01 사용자 승인 아래 Supabase Production 프로젝트 `tablescene-prod`에 위 두 템플릿을 적용했다. 저장 후 각 편집 화면을 새로고침해 제목과 한국어 본문을 확인했다. 2026-09-09 운영 QA에서 기존 비밀번호 재설정 링크가 `pkce_code_verifier_not_found`로 실패한 사실을 확인해, 앱과 Reset password 템플릿을 TokenHash 기반 복구 흐름으로 변경했다. PR #117의 Vercel Production 배포 성공 후 Production Reset password 템플릿을 저장하고, 화면 새로고침 뒤 `/auth/recovery?token_hash={{ .TokenHash }}` 링크가 유지되는 것을 다시 확인했다. 이후 실제 재설정 메일 수신, 확인 화면, 새 비밀번호 저장, 새 비밀번호 로그인을 사용자 QA로 확인했다.

- 변경함: `Confirm sign up`, `Reset password`의 Subject와 Body
- 변경하지 않음: 다른 Auth 템플릿, 보안 알림, 사용자 계정
- custom SMTP: Resend의 `dndcommerce.co.kr` 인증 도메인과 전용 sending key를 사용해 활성화
  - 발신자: `아티메뉴 <no-reply@dndcommerce.co.kr>`
  - SMTP host/port: `smtp.resend.com:465`
  - username: `resend`
  - 사용자별 최소 발송 간격: 60초
  - API key 원문은 저장소·문서·로그에 기록하지 않는다.
- Auth URL 재확인:
  - Site URL: `https://tablescene-menu-site2.vercel.app`
  - 허용 redirect: Production과 Vercel Preview의 `/auth/callback`, `/auth/recovery`, `/reset-password`
- 재설정 메일 전송 QA: 기존 QA 계정에 비밀번호 재설정 메일을 요청해 Resend `delivered` 상태, 한국어 제목·HTML 본문, 위 발신자와 Supabase recovery redirect를 확인했다. SMTP 활성화 직후 전파 전 요청은 기존 영문 기본 템플릿으로 발송됐지만, 템플릿을 재저장하고 전파를 기다린 뒤 한국어 템플릿 발송을 재확인했다. 네이버 받은편지함 데스크톱 화면에서도 제목·발신자·본문 카드·재설정 버튼이 깨짐 없이 표시됐다.
- 회원가입 메일 전송 QA: Production과 분리된 신규 QA 계정으로 가입해 Gmail 실제 수신, 한국어 제목·HTML 본문·발신자, DKIM·SPF·DMARC 통과를 확인했다. 메일의 인증 링크는 Supabase verify와 `/auth/callback`을 거쳐 `/mypage`로 이동했고 해당 QA 계정의 로그인 세션이 생성됐다.
- 로컬 모바일 렌더링 QA: 390px viewport에서 회원가입·비밀번호 재설정 HTML의 가로 overflow와 console/page 오류가 없음을 확인했다.
- 비밀번호 재설정 기능 QA: 새 TokenHash 링크에서 확인 화면을 거쳐 비밀번호를 저장하고, 변경된 비밀번호로 로그인되는 것을 Production에서 확인했다. 기존·만료 링크는 재설정 화면으로 진입하지 않고 재요청 안내로 fail closed 한다.
- 남은 확인: 실제 모바일 메일 클라이언트에서 두 메일의 시각적 렌더링을 확인하는 비기능 QA만 남아 있다.

## 2026-12-07 보안 기본 단계 (준비만, 운영 미적용)

- 앱 변경: 가입·재설정 비밀번호는 `lib/password-policy.ts` 한 규칙(영문+숫자, 8~72바이트, 이메일 앞부분 금지)을 따른다. 재설정 뒤 `signOut({ scope: "global" })`로 모든 기기의 세션을 끊는다. 가입 오류는 정해진 코드만 화면에 보이고(`lib/auth-sign-up-errors.ts`), 이미 가입된 이메일은 새 가입과 같은 안내로 답한다.
- 운영 Supabase에서 할 일(사용자 승인 후 Dashboard에서 사람이 적용):
  1. Authentication → URL Configuration의 Site URL이 현재 공개 주소인지 확인한다. 위 기록의 값(`tablescene-menu-site2.vercel.app`)이 남아 있으면 재설정 메일 링크(`{{ .SiteURL }}`)가 옛 주소로 간다. 정식 도메인 오픈 때 Site URL과 Redirect URLs를 함께 바꾼다.
  2. Authentication → Email → Security notifications에서 Password changed를 켜고 위 제목과 `password-changed.html`을 붙여 넣는다. 다른 알림은 켜지 않는다.
  3. Authentication → Policies(Password)에서 최소 길이 8과 "letters and digits" 요구를 앱 규칙과 맞추고, 유료 요금제라면 유출 비밀번호 차단(Leaked password protection)을 켠다. 기존 비밀번호는 다음 변경 때부터 적용된다.
  4. Rate Limits에서 이메일 발송·토큰 검증 한도가 기본값 이하인지 확인한다.

## 적용 전 확인

1. Supabase Dashboard에서 대상 프로젝트가 Production `tablescene-prod`인지 확인한다.
2. Authentication → URL Configuration에서 Site URL이 실제 아티메뉴 공개 도메인인지 확인한다.
3. Redirect URLs에 다음 실제 공개 주소가 허용되어 있는지 확인한다.
   - `https://<공개-domain>/auth/callback`
   - `https://<공개-domain>/auth/recovery`
   - `https://<공개-domain>/reset-password`
4. Authentication → SMTP Settings의 발신자 주소·발신자 이름·도메인 인증 상태를 확인한다.
5. 메일 제공자의 링크 추적 기능은 인증 URL을 다시 쓰지 않도록 비활성화한다.

URL·SMTP·도메인 설정은 Production Auth 변경이므로 승인된 운영 작업에서만 수정한다.

## Dashboard 적용 순서

1. Supabase Dashboard → Authentication → Email Templates를 연다.
2. `Confirm sign up`을 선택한다.
3. Subject에 `[아티메뉴] 이메일 인증을 완료해 주세요`를 입력한다.
4. Body에 `docs/auth-email-templates/confirm-signup.html` 전체를 붙여 넣고 저장한다.
5. `Reset password`를 선택한다.
6. Subject에 `[아티메뉴] 비밀번호 재설정 안내`를 입력한다.
7. Body에 `docs/auth-email-templates/reset-password.html` 전체를 붙여 넣고 저장한다.
8. 다른 Auth 템플릿과 보안 알림 설정은 변경하지 않는다.

## 실제 수신 QA

Production 고객 데이터와 분리된 전용 QA 이메일 계정을 사용한다.

### 회원가입

1. 아티메뉴 `/sign-up`에서 신규 QA 계정으로 가입한다.
2. 제목이 `[아티메뉴] 이메일 인증을 완료해 주세요`인지 확인한다.
3. 데스크톱·모바일 메일에서 본문과 버튼이 잘리지 않는지 확인한다.
4. `이메일 인증하기`를 한 번 누른다.
5. `/auth/callback`을 거쳐 의도한 `next` 경로로 이동하고 로그인 세션이 생성되는지 확인한다.

### 비밀번호 재설정

1. 아티메뉴 `/forgot-password`에서 전용 QA 계정으로 재설정 메일을 요청한다.
2. 제목이 `[아티메뉴] 비밀번호 재설정 안내`인지 확인한다.
3. `비밀번호 재설정하기`를 눌러 `/auth/recovery` 확인 화면이 정상적으로 열리는지 확인한다.
4. `비밀번호 재설정 계속하기`를 눌러 `/reset-password`로 이동하는지 확인한다.
5. 새 비밀번호 저장 후 로그아웃되고 새 비밀번호로 로그인되는지 확인한다.
6. 같은 재설정 링크를 다시 사용했을 때 안전하게 만료 안내가 표시되는지 확인한다.
7. 재설정 메일 요청 브라우저와 링크를 여는 브라우저가 달라도 정상 작동하는지 확인한다.

## 성공 기준

- 두 메일 제목과 본문에 Supabase 기본 영문 브랜드 문구가 남지 않는다.
- 발신자 이름·주소가 계약한 아티메뉴 발신 정보와 일치한다.
- 인증 링크와 재설정 링크가 공개 도메인으로 이동한다.
- 회원가입 인증 후 의도한 경로로 이동한다.
- 비밀번호 재설정 후 새 비밀번호로 로그인할 수 있다.
- 스팸함 포함 실제 수신이 확인되고 링크가 메일 제공자에 의해 변형되지 않는다.
- 기존 직원 초대 메일 흐름은 영향을 받지 않는다.

## 롤백

적용 직전에 기존 Subject와 Body를 별도 텍스트로 보관한다. 링크 오류나 렌더링 문제가 확인되면 해당 템플릿만 이전 Subject와 Body로 되돌리고 저장한다. SMTP나 다른 Auth 설정은 함께 변경하지 않는다.

## 보안 메모

- 템플릿에는 secret, API key, access token을 넣지 않는다.
- `{{ .ConfirmationURL }}`과 `{{ .TokenHash }}`가 포함된 URL은 인증용 일회성 링크이므로 로그·분석 도구에 기록하지 않는다.
- `/auth/recovery`는 GET 요청에서 토큰을 검증하지 않는다. 사용자의 명시적인 POST 확인 뒤에만 `verifyOtp`를 호출한다.
- 메일 본문에 사용자 metadata를 표시하지 않는다.
- 링크 추적과 보안 스캐너의 URL 선열람은 일회성 인증 링크를 먼저 소비할 수 있으므로 실제 발송 업체 설정에서 확인한다.
- Supabase Management API로 Production 템플릿을 자동 PATCH하지 않는다. 사람의 최종 확인 후 Dashboard에서 두 템플릿만 적용한다.

## 공식 기준

- [Supabase Auth Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates) — 지원 템플릿, `{{ .TokenHash }}` 기반 SSR 링크, Dashboard 편집 위치, 링크 추적·선열람 주의사항
- [Supabase PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow) — PKCE verifier의 브라우저 로컬 저장과 동일 브라우저 교환 제약
- [Supabase verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp) — 서버에서 recovery TokenHash를 검증하는 공식 API


## 2026-10-22 좁은 화면 보완 확인

저장소 가입/재설정 HTML에 긴 가짜 인증 링크를 넣고, 기존 2026-09-01 가입 메일 HTML은 실제 인증 URL을 모두 대체 링크로 제거해 확인했다. 외부 요청을 차단한 로컬 HTML 브라우저에서 3종×320/390/430px, 실제 높이 844px의 9조합 모두 가로 넘침 0·제목/버튼 표시를 확인했다. 새 메일 전송·인증 링크 클릭·계정/비밀번호 변경은 없으며 임시 검수 서버와 기기 크기 변경은 정리했다.

이는 모바일 너비 브라우저의 HTML 확인이며 실제 휴대폰 메일 앱 검수로 기록하지 않는다. 실제 기기 메일 앱이 연결돼 있지 않아 가입/재설정 두 메일의 앱별 시각 확인은 위 잔여 항목으로 유지한다. 비공개 증빙은 `/private/tmp/qa-email-mobile-browser-preflight.json`, `qa-email-received-430.jpg`이며 인증 URL/토큰은 저장소에 포함하지 않는다.

## 2026-12-07 봇 확인 Turnstile (2026-12-10 운영 적용)

로그인·이메일 가입·비밀번호 재설정 메일 요청·새 비밀번호 확인에 Cloudflare Turnstile을 붙였다(`lib/turnstile.ts`, `components/auth/TurnstileField.tsx`). 위젯은 `NEXT_PUBLIC_TURNSTILE_SITE_KEY`가 있을 때만 그려지고 평소에는 보이지 않으며(`interaction-only`), Cloudflare가 확인을 요구할 때만 체크 칸이 열린다. 토큰은 Supabase Auth에 `captchaToken`으로 넘기고, 검증은 Supabase가 Cloudflare 비밀 키로 한다. 카카오 로그인은 대상이 아니다. 실패하면 "보안 확인이 끝나지 않았어요…" 안내가 나온다.

운영 적용 기록 (2026-12-10): 아래 1–3을 이 순서로 마쳤다. Cloudflare 위젯 이름 `ArtiMenu`(호스트 `artimenu-site.vercel.app`, Managed), Vercel Production에 `NEXT_PUBLIC_TURNSTILE_SITE_KEY`(Config), #1079·#1088 배포 후 운영 로그인 화면에서 토큰 발급 확인, Supabase CAPTCHA protection 켬(Turnstile). 사장님이 시크릿 창 로그인을 확인했다. 가입·재설정 메일 요청은 따로 해 보지 않았다. 정식 도메인이 생기면 Cloudflare 위젯 호스트에 추가해야 한다.

운영에 켜는 순서 (반드시 이 순서, 거꾸로 하면 모든 로그인이 막힌다):

1. Cloudflare 대시보드 → Turnstile → 사이트 추가: 도메인 `artimenu-site.vercel.app`(정식 도메인이 생기면 함께), 위젯 모드 Managed. 사이트 키와 비밀 키를 받는다.
2. Vercel Production 환경변수 `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = 사이트 키 → 재배포. 로그인 화면에서 위젯 스크립트가 로드되는지 확인한다. 이때 Supabase는 아직 토큰을 무시하므로 로그인은 그대로 된다.
3. Supabase 대시보드(tablescene-prod) → Authentication → Attack Protection → CAPTCHA protection 켜기, 제공자 Turnstile, 비밀 키 입력.
4. 로그인·가입·재설정 메일 요청을 한 번씩 해 본다.

되돌리기: Supabase의 CAPTCHA protection을 먼저 끈 뒤 필요하면 환경변수를 지운다. Preview 배포에는 Production 키를 넣지 않는다(도메인이 달라 위젯이 실패한다). Preview에서 확인하려면 Cloudflare 테스트 사이트 키를 Preview 환경변수에만 둔다.
