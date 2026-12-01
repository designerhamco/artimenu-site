# 아티메뉴 프로젝트 안내 (ArtiMenu)

## 프로젝트 문서

먼저 [아티메뉴 프로젝트 문서 안내](docs/artimenu-project-guide.md)에서 문서별 역할과 현행/과거/검토 상태를 확인합니다.

- [기능별 문서 범위·보완 점검표](docs/feature-documentation-coverage.md): 메뉴판 관리·구독·결제·운영·계정·권한·QR·AI·파일·알림·복구 자료의 범위
- [Supabase 데이터 저장·보관·삭제 안내](docs/supabase-data-lifecycle-guide.md): DB·Storage·Auth·권한·보관/복구·백업의 구분
- [백업·장애 복구 운영 절차](docs/runbooks/backup-disaster-recovery.md): DB/파일 별도 복원, 격리 검증과 재개 기준. 실설정·복구 훈련은 미확인
- [메뉴판 관리 초안·저장·공개 계약](docs/menu-management-save-contract.md): 탭별 저장·샘플 복원·파일·번역·미저장/부분 실패 경계
- [구독·결제 상태와 실패 복구 계약](docs/subscription-payment-state-contract.md): 승인/생성/이용권, 갱신·전환·환불·재시도와 남은 한계
- [서비스·요금·이용권 기준](docs/service-pricing-contract.md): 가격 원본, 서비스 구성과 기존 계약의 구분
- [약관·개인정보·동의 검토 현황](docs/legal-policy-review.md): 공개 원문 위치와 아직 확인이 필요한 사항

- [개발 작업 규칙](AGENTS.md): 모든 작업에서 따르는 공통 기준
- [템플릿 문서 안내](docs/template-docs-index.md): 기본/디자이너 구분, 리스트·앨범 등록표, 구조별 레이아웃, 보기옵션과 과거 기록 구분
- [미리보기 보기옵션](docs/template-preview-display-options.md): 기능·디자인 탭, 기본값, 임시 미리보기의 범위
- [템플릿 공통 규칙](docs/template-spacing-contract.md): 레이아웃·타이포그래피·언어·기기별 경계
- [스타터 번역·문구 수정 기준](docs/starter-translations-qa.md): 4개 언어 동시 수정, 미리보기·신규 구매 번역 동등성, 검수 방법
- [메뉴 템플릿 구조](docs/menu-template-architecture.md): 렌더러와 공통 모듈의 역할
- [공식 사이트 디자인 시스템](docs/site-design-system.md): 사이트 UI의 공통 구성 기준
- [Claude Code 개발 인계·안전 운영 가이드](docs/claude-development-runbook.md): 깨끗한 작업 폴더, 권한 경계, PC 우선 반응형 검증, PR/Preview 초기 절차

## 로컬 개발 시작

```bash
npm ci --legacy-peer-deps
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다. 실제 값은
`.env.example`의 설명을 참고해 커밋되지 않는 `.env.local`에 필요한 항목만
설정합니다. Production 비밀값은 일반 로컬 개발에 사용하지 않습니다.

현재 `react-day-picker@8.10.1`의 peer 선언이 React 19를 포함하지 않아 npm 11의
일반 `npm ci`는 `ERESOLVE`로 중단됩니다. `--force`로 새 의존성 해석을 만들지
말고 위 명령으로 `package-lock.json`을 그대로 설치합니다. 라이브러리 호환 버전
전환은 별도 작업에서 검증합니다.

## 변경 검증

```bash
npm run check:site-ui
npm test
./node_modules/.bin/tsc --noEmit --incremental false
npm run lint -- <changed-files>
npm run build
```

`next.config.ts`가 build 중 TypeScript 오류를 별도로 무시하므로 독립 `tsc`
검사를 반드시 실행합니다. 전체 lint의 기존 baseline과 새 오류를 구분해
보고하며, 새 변경 파일은 lint를 통과해야 합니다.

## Claude Code로 시작

기존 수정 폴더를 공유하지 말고 최신 `origin/tablescene-next`에서 깨끗한 clone
또는 worktree를 만듭니다. 처음에는 Plan 모드에서 문서와 현행 구조를 조사하고,
초기 작업은 PR/Preview까지 진행한 뒤 merge·Production 배포 전에 멈춥니다.
상세 절차와 첫 프롬프트는
[Claude Code 개발 인계·안전 운영 가이드](docs/claude-development-runbook.md)를
따릅니다.

저장소의 Next.js 버전에는 일반 지식과 다른 규칙이 있을 수 있습니다. 구현 전에
`node_modules/next/dist/docs/`의 관련 문서를 확인합니다.

## 프레임워크·배포 참고 자료

- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying)
- [Claude Code Documentation](https://code.claude.com/docs/en/overview)

## 인증 이메일의 비밀번호 재설정 경로

Password reset uses Supabase Auth `resetPasswordForEmail` and the `/reset-password` route.

Before testing in production, configure Supabase Dashboard -> Authentication -> URL Configuration:

- Site URL: `https://<production-domain>`
- Redirect URLs:
  - `http://localhost:3000/reset-password`
  - `https://<production-domain>/reset-password`
  - `https://*.vercel.app/reset-password` for Vercel preview testing

Set `NEXT_PUBLIC_SITE_URL` in Vercel to the production site origin so password reset emails use the correct `redirectTo` URL.

Production uses Supabase Auth with Resend custom SMTP. Keep the provider, sender,
redirect URLs, and delivery checks aligned with
[`docs/runbooks/supabase-auth-email-templates.md`](docs/runbooks/supabase-auth-email-templates.md).
