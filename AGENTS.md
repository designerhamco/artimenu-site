# 아티메뉴 개발 작업 규칙

개발 도구가 자동으로 읽는 공통 규칙이다. 프로젝트 문서의 전체 안내는 [아티메뉴 프로젝트 문서 안내](docs/artimenu-project-guide.md)를 따른다. 아래 Next.js 관리 블록은 자동 생성 지침이므로 보존한다.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 문서 제목·상태 표시

- 편집/운영 변경 전 docs/menu-management-save-contract.md, docs/subscription-payment-state-contract.md, docs/runbooks/backup-disaster-recovery.md에서 담당 경계를 확인한다. 저장 버튼 dirty 제어를 전역 미저장 이동 보호로, 개별 검증을 전체 저장 원자성으로, 내부 결제 상태를 외부 승인 결과로 확대하지 않는다. 문서의 운영값 미확인·미실행·구현 TODO는 증거 없이 완료로 바꾸지 않는다.

- 기능 문서 점검은 docs/feature-documentation-coverage.md와 docs/supabase-data-lifecycle-guide.md를 따른다. 메뉴판 설정·구독·결제·매장 운영 외에도 계정/직원 권한·QR/세션·AI/크레딧·파일·알림·배포/백업/복구를 포함한다. 문서/스키마 파일 존재와 실제 배포·데이터 저장·정리 실행·복구 검증을 구분한다. 백업 운영 확인이 없으면 복구 완료라고 주장하지 않고, 서비스 재구독 복구를 DB/Storage 장애 복구와 혼동하지 않는다.

- 사람이 보는 제목과 목차 링크는 아티메뉴와 담당 기능을 명시한다. 원문/현행 규칙/검토안/검수 이력/운영 절차를 구분하고, 과거 기록은 최신 사양처럼 표시하지 않는다. 도구가 자동으로 읽는 AGENTS.md·CLAUDE.md 파일명과 Next.js 관리 블록은 유지한다. 가격·서비스의 코드 원본과 약관·개인정보 공개 원문을 문서에서 연결하고, MD 존재를 전체 정합성·법적 검토·운영 활성화 완료로 주장하지 않는다. 문서 전체 진입점은 docs/artimenu-project-guide.md다.

## 디자인

- 꼭 지킬 것은 [디자인 한 장](docs/design-rules.md)뿐이다. 거기에 없는 구성·간격·제목 크기·분위기는 자유롭게 새로 그린다.
  지금 화면의 모양은 코드에 있을 뿐 규칙이 아니다.
- 화면을 고친 뒤 크기·색·간격 값이나 시안 이름을 문서에 새로 적지 않는다. 기능이 바뀐 것만 아래 규칙 문서에 한두 줄로 적고, 옛 내용은 고쳐 쓴다.

## 고치는 곳에 따라 먼저 읽을 것

| 고치는 곳 | 기능 규칙 |
| --- | --- |
| 매장 운영 | [docs/rules/store-operations.md](docs/rules/store-operations.md) |
| 내 메뉴판 · 편집기 · 미리보기 | [docs/rules/my-page-editor.md](docs/rules/my-page-editor.md) |
| 메인 · 소개 · 템플릿 · 요금 · 구매 · 고객센터 | [docs/rules/public-site.md](docs/rules/public-site.md) |
| 손님 메뉴판 · 템플릿 · 스타터 · 픽업 대기판 | [docs/rules/customer-menu.md](docs/rules/customer-menu.md) — 요청이 있을 때만 고친다 |

## 일하는 방식

- 디자인을 고친다고 기능이나 버튼을 옮기거나 숨기거나 빼지 않는다. 필요하면 먼저 묻는다.
- 일상적인 디자인 수정은 확인을 마치면 커밋, PR, 병합까지 진행한다. 기능이 크게 바뀌거나 DB·결제·실제 발송이 걸리면 먼저 묻는다.
- DB 변경 파일은 그 코드를 배포하기 전에 적용해야 하는지 PR에 적는다. `menu_sites`에 손님 화면이 읽는 열을 더하면 anon 권한도 준다.
- 손님 화면은 사이트 디자인 작업에서 건드리지 않는다.
- 새 화면은 공통 부품(`components/renewal`, `components/layout/SitePage.tsx`)을 쓰고, 검사가 실패하면 예외 목록을 늘리지 말고 원인을 고친다.
- 바뀐 부분에 맞는 테스트와 `npm run check:site-ui`를 돌린다. 화면은 PC와 휴대폰에서 본다.
