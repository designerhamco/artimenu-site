# 아티메뉴 자체 도메인 연결 체크리스트 (운영 절차)

기준일: 2026-12-30. **아직 실행하지 않은 절차 문서**다. 도메인 등록·Vercel 설정·외부 서비스 설정은 하지 않았고, 환경 변수 파일과 외부 서비스의 실제 설정 화면도 보지 않았다. 코드에 주소가 박힌 곳은 저장소에서 찾아 확인했고, 외부 서비스 항목은 코드와 문서에서 쓰는 것을 근거로 적었다. 실행하면서 각 항목을 실제 화면에서 다시 확인한다.

## 지금 상태 (2026-12-30 확인)

| 항목 | 상태 |
| --- | --- |
| 운영 주소 | `https://artimenu-site.vercel.app` 하나뿐 |
| `artimenu.com` | **우리 것이 아님.** 다른 회사(터키 QR 메뉴 서비스)가 2026-03-10에 등록해 쓰고 있다. 안내·그림·문서에 우리 주소처럼 쓰지 않는다 |
| `artimenu.kr` | 등록 조회에서 "등록되어 있지 않습니다" (등록 가능) |
| 새로 만드는 QR 주소 | 운영 서버가 `https://artimenu-site.vercel.app`을 내려 준다 (QR 관리 창이 받는 `publicBaseUrl`) |

QR 주소는 접속한 주소가 아니라 환경 변수로 정해진다. `NEXT_PUBLIC_PUBLIC_MENU_BASE_URL`이 있으면 그 값, 없으면 `NEXT_PUBLIC_SITE_URL`, 둘 다 없을 때만 QR을 받는 화면의 주소다 (`lib/menu-url.ts`, `app/api/qr/route.ts`). 두 변수 중 어느 쪽에 값이 들어 있는지는 확인하지 않았다.

## 1. 도메인 준비

- [ ] `artimenu.kr` 등록 (`.kr`은 국내 주소·본인 확인 필요, 자동 연장 켜기)
- [ ] Vercel 프로젝트 › Settings › Domains에 `artimenu.kr`, `www.artimenu.kr` 추가
- [ ] 등록업체 DNS 관리에 Vercel이 보여 주는 레코드 값 입력
- [ ] Vercel에서 'Valid'와 https 확인, 새 주소로 첫 화면이 열리는지 확인
- [ ] `artimenu-site.vercel.app`은 **지우지 않는다** — 인쇄된 QR, 설치된 앱, 주방용·카운터용 바로가기가 이 주소를 쓴다

## 2. 외부 서비스에 새 주소 추가

기존 주소는 남기고 **추가만** 한다. 옮기는 동안 두 주소가 모두 동작해야 한다.

- [ ] Supabase Auth: Redirect URLs에 `https://artimenu.kr/**` 추가
- [ ] 카카오 개발자 콘솔: 사이트 도메인에 추가 (카카오 로그인·연결)
- [ ] Cloudflare Turnstile: 허용 도메인에 추가 — 빠지면 새 주소에서 로그인·가입의 보안 확인이 실패한다 ([등록 기록](supabase-auth-email-templates.md))
- [ ] 토스페이먼츠: 심사·계약에 등록한 사이트 주소가 있으면 변경 문의 (구독 결제, 매장 선결제)
- [ ] 새 주소에서 로그인 · 카카오 로그인 · 가입 메일 · 결제를 한 번씩 시험

## 3. Vercel 환경 변수 바꾸기

**2번이 끝난 뒤에 한다.** 먼저 바꾸면 가입 메일 링크와 로그인이 새 주소에서 막힌다.

- [ ] `NEXT_PUBLIC_SITE_URL` (값이 있으면 `NEXT_PUBLIC_PUBLIC_MENU_BASE_URL`도) → `https://artimenu.kr`
- [ ] Supabase Auth의 Site URL을 같은 때 새 주소로 변경
- [ ] 다시 배포

이 값을 바꾸면 함께 바뀌는 것:

- 새로 만드는 QR 주소 (메뉴판 · 테이블)
- 가입 확인 · 비밀번호 재설정 메일의 링크 (`app/auth/actions.ts`)
- 직원 초대 메일의 링크 (`lib/server/staff-invitation-service.ts`)

## 4. 코드 수정

- [ ] 가이드 그림 예시 주소 4곳: `components/renewal/AmGuideScene.tsx`, `components/renewal/AmDisplayGuideScene.tsx`, `lib/display-page.ts` (`DISPLAY_ADDRESS`), `components/mypage/OperationalNotifyGuide.tsx` (기본값)
- [ ] 윈도우 연결 프로그램: `windows-connector/server.go`의 `siteOrigins`가 `artimenu-site.vercel.app` 하나다. 새 주소를 추가해 새 버전을 만들고 매장 PC에 다시 설치해야 새 주소에서 영수증 인쇄와 카드 단말기가 된다 ([윈도우 연결 프로그램](../windows-connector.md))
- [ ] 안드로이드 앱: `android/app/build.gradle.kts`의 `startUrl` · `appHost`. 새 버전으로 다시 빌드·배포 ([안드로이드 앱](../android-app.md))
- [ ] 문서의 주소: 개인정보처리방침 URL과 앱 출시 문서, 점검용 스크립트의 기본 주소 (`scripts/qa-notification-retention-production.mjs`, `docs/runbooks/*-regression-qa.md`)

## 5. 매장에 안내할 것

- [ ] 주방용 · 카운터용 바로가기: 받을 때의 주소가 파일에 들어 있다. 새 주소로 쓰려면 새 주소에서 다시 받는다
- [ ] 알림 · 소리, 자동 인쇄 설정: 브라우저가 주소별로 따로 기억한다. 새 주소로 처음 들어오면 알림 허용과 설정을 다시 한다
- [ ] 로그인: 새 주소에서는 한 번 다시 로그인한다
- [ ] 인쇄된 QR은 그대로 써도 된다

## 6. 마무리 확인

- [ ] 새 주소로 받은 QR을 휴대폰으로 찍어 메뉴판과 주문이 열리는지
- [ ] 옛 주소 QR도 여전히 열리는지
- [ ] 옛 주소를 새 주소로 넘길지 결정 — QR·앱·바로가기가 다 옮겨진 뒤에 한다

## 하지 않은 것

도메인 등록, Vercel·Supabase·카카오·Turnstile·토스페이먼츠 설정 확인과 변경, 환경 변수 조회, 4번의 코드 수정은 이 문서를 쓰면서 하지 않았다. 실행한 항목은 날짜와 함께 이 문서에 기록한다.
