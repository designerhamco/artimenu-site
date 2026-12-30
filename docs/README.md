# ArtiMenu 문서 안내

이 디렉터리는 현재 서비스 계약과 과거 구현 기록을 분리한다. 새 작업은 먼저 [프로젝트 가이드](artimenu-project-guide.md)와 [기능별 문서 연결표](feature-documentation-coverage.md)에서 현행 원본을 찾는다.

## 현행 기준 진입점

- 공식 사이트 디자인: [디자인 한 장](design-rules.md) — 꼭 지킬 것 여덟 가지. 없는 것은 자유롭게 그린다.
- 기능 규칙: [매장 운영](rules/store-operations.md), [내 메뉴판·편집기](rules/my-page-editor.md), [공식 사이트](rules/public-site.md), [손님 메뉴판](rules/customer-menu.md)
- 메뉴판 템플릿: [템플릿 문서 인덱스](template-docs-index.md), [간격 계약](template-spacing-contract.md), [아키텍처](menu-template-architecture.md)
- 서비스·구독: [서비스·요금](service-pricing-contract.md), [구독·결제 상태](subscription-payment-state-contract.md)
- 정책·운영: [법적 정책 검토](legal-policy-review.md), [데이터 생명주기](supabase-data-lifecycle-guide.md), `runbooks/`

## 문서 상태 원칙

- `docs/`와 `docs/runbooks/`에는 현재 계약, 현재 운영 절차, 아직 실행 가능한 마이그레이션 기록을 둔다.
- 완료된 rollout, 폐기된 실험, 호환을 위해서만 남기는 옛 계약은 [`docs/archive/`](archive/README.md)에서 보존한다.
- archive 문서는 구현 근거로 복원하지 않는다. 현재 문서가 archive를 링크할 때는 역사나 호환 근거임을 함께 밝힌다.
- 약관, 개인정보, 결제, 데이터 삭제, 운영 DB 적용 기록은 참조가 적다는 이유로 삭제하지 않는다.
