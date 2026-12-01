# Claude Code 개발 인계·안전 운영 가이드

이 문서는 Claude Code가 아티메뉴 저장소를 처음 다룰 때의 기본 절차입니다.
`AGENTS.md`의 상세 계약을 대체하지 않으며, 충돌할 때는 사용자의 최신 지시와
`AGENTS.md`를 우선합니다.

## 1. 시작 원칙

- 기존에 수정 중인 작업 폴더를 그대로 열지 않습니다. 최신
  `origin/tablescene-next`에서 깨끗한 clone 또는 별도 worktree를 만듭니다.
- 처음에는 Plan 모드로 저장소와 관련 계약을 읽고, 분석 결과와 변경 범위를 먼저
  제안합니다. 승인 전에는 구현하지 않습니다.
- 한 브랜치를 Claude와 다른 에이전트가 동시에 수정하지 않습니다.
- `pwd`, `git status --short --branch`, `git rev-parse --short HEAD`로 대상
  폴더·브랜치·기준 커밋을 먼저 기록합니다.
- 실제 비밀값을 채팅, 문서, 로그, 커밋에 넣지 않습니다. `.env.example`에는
  변수 이름과 설명만 유지합니다.

예시:

```bash
git clone --branch tablescene-next \
  https://github.com/designerhamco/tablescene-menu-site2.git \
  tablescene-next-claude
cd tablescene-next-claude
npm ci --legacy-peer-deps
claude --permission-mode plan
```

현재 `react-day-picker@8.10.1`의 선언된 peer 범위가 React 19를 포함하지 않아
npm 11의 깨끗한 `npm ci`는 `ERESOLVE`로 중단된다. 의존성 버전을 임의로
바꾸거나 `--force`를 사용하지 말고, 잠금파일을 그대로 설치하는 위 명령을
사용한다. 이 예외는 `react-day-picker` 호환 버전 전환을 별도 검증한 뒤 제거한다.

Claude Code를 처음 설치하는 경우에는 공식 설치 명령과 최신 요구사항을
[Claude Code 공식 문서](https://code.claude.com/docs/en/overview)에서 다시
확인합니다. 저장소의 공유 제한은 `.claude/settings.json`, 개인별 허용은
커밋되지 않는 `.claude/settings.local.json`에서 관리합니다. 초기 인계 단계에는
MCP 서버를 추가하지 않습니다.

## 2. 환경과 외부 서비스

- 일반 개발은 로컬 또는 승인된 staging Supabase만 사용합니다.
- Production Supabase의 Database/Auth/Storage 조회·변경, SQL 실행, migration,
  Edge Function 배포, secret 조회·변경은 작업마다 사전 승인을 받습니다.
- 결제 승인·취소·환불·정기결제 변경, 알림톡/이메일 실발송, 운영 cron 실행도
  각각 별도 승인을 받습니다.
- Production 키를 로컬 파일에 복사하지 않습니다. 필요한 경우 승인된 비밀
  관리자와 최소 권한 Preview 환경을 사용합니다.
- `.env.local`, `.env.*.local`, `.vercel`, `*.auth.json`, PEM 파일은
  Claude가 읽거나 수정하지 않습니다.

## 3. 디자인 범위와 반응형 기준

아티메뉴 운영 화면은 PC 사용 비중이 90% 이상인 제품입니다. 따라서 정보 밀도,
작업 효율, 2열 구조와 긴 폼·테이블은 PC부터 설계하고 검증합니다. 이는
모바일·태블릿을 포기한다는 뜻이 아닙니다.

- PC 우선 기준: 1280, 1440/1512, 1920 이상에서 위계·정렬·밀도·최대 폭을 먼저
  검증합니다.
- 반응형 완료 기준: 320/390px phone, 768/820/1024px tablet에서도 잘림,
  가로 넘침, 접근 불가한 기능, 지나치게 작은 터치 영역이 없어야 합니다.
- PC에서 기능을 숨겨 모바일만 맞추거나, 모바일을 PC 축소판처럼 만들지 않습니다.
- 공통 토큰과 공유 컴포넌트를 먼저 고칩니다. 페이지별 임의 px 보정이나 별도
  폰트 체계를 추가하지 않습니다.
- 크기·간격·타이포그래피 변경은 기능의 이동·삭제·재배치 권한이 아닙니다.

### 고객 메뉴판 템플릿 경계

손님이 보는 메뉴판 템플릿과 렌더러는 별도 제품 경계입니다. 명시적 요청 없이
다음 영역을 수정하지 않습니다.

- `app/menu/**`
- `components/menu-templates/**`
- `components/public-menu/**`
- 템플릿 starter 데이터, 렌더러 fit/packing/scroll 규칙

`내 메뉴판`, `매장 운영`, 편집기 같은 운영 사이트 UI를 고치는 일은 고객
메뉴판 디자인을 바꾸는 권한을 포함하지 않습니다. 템플릿 작업이 명시되면 먼저
`docs/template-spacing-contract.md`와 관련 계약을 읽고 별도 브랜치에서
검증합니다.

## 4. 구현 전 조사

1. `CLAUDE.md`, `AGENTS.md`, 이 문서와 변경 영역의 계약 문서를 읽습니다.
2. 현재 동작과 기본·선택·오류·비활성·빈 상태를 확인합니다.
3. 최신 Next.js 동작은 이 저장소의
   `node_modules/next/dist/docs/`에서 관련 문서를 먼저 읽습니다.
4. 기존 공통 컴포넌트·토큰·테스트가 해결하는 범위를 찾습니다.
5. 변경할 파일, 건드리지 않을 경계, 검증 폭을 사용자에게 제안합니다.

## 5. 필수 검증

변경 범위에 맞게 아래 검사를 실행합니다.

```bash
npm run check:site-ui
npm test
./node_modules/.bin/tsc --noEmit --incremental false
npm run lint -- <changed-files>
npm run build
```

- `next.config.ts`가 Next build의 TypeScript 오류를 별도로 무시하므로 독립
  `tsc` 검사를 생략하지 않습니다.
- 현재 전체 `npm run lint`에는 기존 파일의 baseline 오류가 남아 있으므로,
  새 작업은 변경 파일 lint를 반드시 통과시키고 전체 lint 결과는 기존/신규로
  구분해 보고합니다. baseline을 숨기기 위해 규칙을 완화하지 않습니다.
- UI는 keyboard focus, hover/pressed, loading, error, disabled, empty state와
  위 반응형 폭을 확인합니다.
- 고객 메뉴판 경계를 건드린 경우 해당 템플릿 계약의 전용 QA까지 추가합니다.

## 6. Git, PR, Preview 초기 운영

Claude 전환 초기 2~3개 작업은 다음 순서로 제한합니다.

1. 작은 단위의 `codex/` 또는 합의된 작업 브랜치
2. 로컬 검증과 커밋
3. push 및 PR 생성은 사용자 승인 후 실행
4. Vercel Preview에서 변경 범위만 확인
5. 결과와 남은 위험을 보고하고 정지

이 초기 단계에서는 Claude가 PR merge 또는 Production deploy를 실행하지
않습니다. 강제 push, history rewrite, 브랜치 삭제, destructive data 작업도
금지합니다. 운영 방식 확대는 초기 작업 결과를 본 뒤 사용자가 명시적으로
결정합니다.

Production 배포가 별도로 승인·완료된 경우 Claude는 배포 revision과 시스템
상태만 보고합니다. 실제 Production 화면의 최종 육안 확인은 사용자가 합니다.
사용자가 요청하지 않는 한 Claude가 운영 화면을 다시 열어 확인하지 않습니다.

## 7. Node와 CI 후속 결정

- 현재 설치된 Next.js 16.3.1의 최소 Node 요구사항은 `>=20.9.0`이고, 이 인계
  준비에서는 Node 24로 핵심 검사와 build가 통과했습니다.
- 실제 Vercel 프로젝트의 Node 설정은 저장소만으로 확인할 수 없습니다. 따라서
  `.nvmrc`와 `package.json#engines`는 임의로 추가하지 않습니다.
- 저장소와 Vercel의 실제 버전을 read-only로 확인한 뒤 local/CI/Vercel을 같은
  major로 고정합니다.
- 최소 권한 GitHub Actions는 비밀값 없이
  `check:site-ui`, test, tsc, build가 재현되는지 별도 PR에서 추가합니다.
  Production secret, Supabase key, Vercel deploy token은 PR workflow에 넣지
  않습니다.

## 8. 첫 작업 프롬프트

다음 프롬프트로 시작하고, 첫 응답은 분석만 받습니다.

> 최신 `origin/tablescene-next`에서 만든 깨끗한 작업 폴더인지 먼저 확인해줘.
> `CLAUDE.md`, `AGENTS.md`, `docs/claude-development-runbook.md`와 변경
> 영역의 계약 문서를 모두 읽어. 이번에는 구현하지 말고 현재 구조, 문제 원인,
> 공통 디자인 시스템에서 고쳐야 할 지점, 영향을 받는 페이지와 상태, PC 우선 및
> phone/tablet 반응형 검증 계획, 손님용 메뉴판 템플릿을 건드리지 않는 경계를
> 파일 근거와 함께 제안해줘. Production·결제·Supabase·배포 작업은 하지 마.

분석이 맞는지 확인한 뒤 두 번째 프롬프트에서 구현 범위와 검증 기준을 명시합니다.
