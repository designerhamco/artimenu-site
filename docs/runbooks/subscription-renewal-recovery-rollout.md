# 구독 갱신 유예·복구 운영 적용 런북

기준일: 2026-12-03  
대상 migration: `supabase/migrations/20261202145314_subscription_renewal_recovery_lifecycle.sql`

이 문서는 자동 갱신 실패 뒤 **7일 서비스 유예 → 30일 복구 보관 → 내 메뉴판 목록 종료** 흐름을 운영에 안전하게 적용하기 위한 절차다. 정상 갱신 완료는 주문·결제 원장, 구독 기간, 이용권을 한 트랜잭션으로 확정한다. 고객이 보는 메뉴판 템플릿과 저장된 메뉴 콘텐츠는 이 작업 범위가 아니다.

## 현재 준비 상태

- 애플리케이션 코드, migration, 단위 검사, 타입 검사, 변경 파일 lint, `check:site-ui`, 전체 테스트와 Production build를 통과했다.
- 실제 migration 파일을 PGlite 0.6.1의 격리 PostgreSQL에서 실행했다.
- 격리 검증에서 migration 실행, 유료 갱신 원자성, 같은 결제 ID 재적용 안전성, 결제 문제 보관 전환 원자성, 보관 전환 재적용 안전성, 기존 계약 만료 뒤 복구용 `pending` 계약 생성, 이른 보관 전환 거부와 트랜잭션 rollback을 확인했다.
- Vercel Preview build는 성공했다.
- Production Supabase에는 Preview branch가 없다. 용도를 확인하지 못한 별도 비활성 프로젝트는 사용하거나 깨우지 않았다.
- 실제 카드 승인·실패, Production SQL, 고객 구독/이용권/메뉴 상태, Production Cron 실행 설정은 변경하지 않았다.
- 2026-11-25 계정 확인 기록은 PortOne LIVE 채널 0개·TEST 채널 4개이며, 운영 PG 계약 완료 상태가 아니다. 실행 직전 PortOne 콘솔에서 이 상태를 다시 확인한다.
- 전역 Cron을 켜지 않고도 정확한 구독 UUID 한 건만 dry-run하거나 TEST 채널로 검수할 수 있는 별도 실행 게이트를 코드에 추가했다. 게이트와 허용 목록은 현재 설정하지 않았고, TEST 청구도 실행하지 않았다.

격리 검증은 SQL의 문법·constraint·함수 트랜잭션 계약을 확인하지만 Production schema와 실제 결제사의 통합 검증을 대체하지 않는다.

### 2026-12-03 Production 읽기 전용 스냅샷

- 갱신 수명주기 컬럼 7개와 RPC 2개는 아직 존재하지 않는다. 이 migration은 Production에 적용되지 않은 상태다.
- 구독 상태: `active` 19건, `failed` 5건, `pending` 1건, `canceled` 3건.
- 이용권 상태: `active` 31건, `archived` 5건, `pending_delete` 2건.
- 메뉴판 상태: `draft` 33건, `published` 14건, `archived` 3건.
- 결제 예정일이 지난 활성 구독 17건, 기존 결제 문제 상태 5건, 기간 종료 해지 예정 1건이다.
- 동일 메뉴판의 활성 계약 중복은 0건이고, 활성 구독에 활성 이용권이 없는 불일치도 0건이다.
- Health Advisor는 오류·경고 0건이다. Security Advisor는 오류 0건, 기존 함수 관련 경고 23건이다. 새 RPC는 아직 없으므로 migration 적용 뒤 다시 검사한다.

이 스냅샷 기준으로 전역 실행 게이트를 켜면 여러 구독이 한꺼번에 처리될 수 있다. 따라서 migration과 코드 배포 뒤에도 전역 실행은 닫아 두고, 허용된 단일 TEST 구독의 dry-run과 TEST 채널 검수를 먼저 완료한다.

### 2026-12-03 Production migration 이력 대조

- Production 이력에는 `20261103093145_payment_terminal_preparation.sql`이 적용된 것으로 기록되어 있고 실제 테이블·함수도 존재하지만, 기준 브랜치에는 해당 파일이 빠져 있었다. 운영에 적용했던 커밋의 원본과 blob hash가 같은 파일을 이 변경에 복원했다.
- `20261127070123_add_ai_support_account_usage.sql`은 Production 이력에만 빠져 있다. 실제 테이블 컬럼·제약·RLS·역할별 권한·함수 signature·`search_path`와 함수 본문 3개를 파일과 대조했고 모두 일치했다. 따라서 이 SQL을 다시 실행하지 않고, 별도 승인 뒤 해당 버전만 `applied`로 이력 복구한다.
- 전체 migration 디렉터리의 `supabase db push --linked --dry-run`은 과거에 수동 적용된 옛 migration 다수를 `--include-all`로 실행하라고 요구한다. 이 명령을 따르지 않는다. 오래된 migration 전체의 재실행은 현재 작업 범위가 아니며 장애 위험이 있다.

승인 뒤 Production schema를 적용할 때는 다음 순서를 지킨다.

1. AI 지원 객체의 파일 일치 결과를 다시 확인하고 `supabase migration repair --linked --status applied 20261127070123`로 **이력만** 복구한다.
2. `supabase migration list --linked`에서 `20261127070123`의 Local·Remote 버전이 일치하는지 확인한다.
3. `supabase db query --linked --file supabase/migrations/20261202145314_subscription_renewal_recovery_lifecycle.sql`로 승인된 파일 한 건만 실행한다. 파일 자체의 `begin`/`commit`을 보존한다.
4. 1절과 3절의 조회로 객체·권한과 기존 상태 집계가 예상대로인지 확인한다. 실행 오류 또는 검증 불일치가 있으면 `20261202145314`를 이력에 기록하지 않고 중단한다.
5. 검증이 끝난 뒤에만 `supabase migration repair --linked --status applied 20261202145314`로 적용 이력을 기록한다.
6. `supabase migration list --linked`에서 두 버전이 일치하는지 최종 확인한다.

`migration repair`는 schema를 만들거나 고치는 명령이 아니다. 실제 객체가 파일과 일치한다는 증거 없이 `applied`로 표시하지 않는다. 반대로 정확한 migration 파일 실행이 끝났더라도 이력 기록을 생략한 채 다음 배포로 넘어가지 않는다.

## 적용 전 불변조건

다음 중 하나라도 충족하지 않으면 다음 단계로 넘어가지 않는다.

1. `ENABLE_SUBSCRIPTION_CRON_EXECUTE`는 `false` 또는 미설정 상태다.
2. Production 변경 직전 별도의 명시적 승인이 있다.
3. schema 적용 대상은 위 migration 파일 한 건뿐이다. 이미 적용된 AI 지원 migration에는 이력 복구만 수행한다. 과거 migration 전체를 `db push --include-all` 또는 linked `migration up`으로 재실행하지 않는다.
4. 조회 결과에는 고객 이름, 이메일, 전화번호, 빌링키, 결제 ID, 주문 ID, 원문 payload를 출력하지 않는다.
5. 기존 결제·구독·이용권·메뉴판 수를 식별정보 없는 집계값으로 기록한다.
6. 동일 결제 시도에는 안정적인 기존 결제 ID만 사용한다. timeout, 외부 상태 불명, PAID 뒤 내부 반영 실패를 새 결제 ID로 우회하지 않는다.
7. 개별 갱신 검수는 `ENABLE_SUBSCRIPTION_RENEWAL_QA_EXECUTE=true`와 `SUBSCRIPTION_RENEWAL_QA_ALLOWED_IDS=<정확한 구독 UUID>`가 함께 설정된 한 건에만 허용한다. 서버는 청구 전 빌링키가 설정된 TEST 채널에서 발급됐는지, 청구 후 결제가 TEST 채널인지 다시 확인하고 하나라도 확인되지 않으면 실패 폐쇄한다.

## 1. Production 읽기 전용 사전 점검

### 1.1 대상 객체 상태

아래 결과를 기록한다. 새 컬럼이나 함수가 일부만 존재하거나 정의가 예상과 다르면 적용하지 않고 원인을 먼저 확인한다.

```sql
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'business_subscriptions'
  and column_name in (
    'renewal_failure_started_at',
    'renewal_grace_ends_at',
    'renewal_next_retry_at',
    'renewal_last_attempt_at',
    'renewal_attempt_count',
    'renewal_failure_kind',
    'renewal_last_error_code'
  )
order by column_name;

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.business_subscriptions'::regclass
  and conname in (
    'business_subscriptions_status_check',
    'business_subscriptions_renewal_attempt_count_check',
    'business_subscriptions_renewal_failure_kind_check'
  )
order by conname;

select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and indexname in (
    'business_subscriptions_active_menu_site_idx',
    'business_subscriptions_renewal_retry_due_idx'
  )
order by indexname;

select p.proname, pg_get_function_identity_arguments(p.oid) as arguments
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'finalize_paid_subscription_renewal',
    'start_subscription_payment_issue_retention'
  )
order by p.proname;
```

### 1.2 기존 데이터 집계

이 조회는 상태 분포만 기록하며 행 식별자를 출력하지 않는다.

```sql
select status, count(*)
from public.business_subscriptions
group by status
order by status;

select status, count(*)
from public.service_entitlements
group by status
order by status;

select status, count(*)
from public.menu_sites
group by status
order by status;

select
  count(*) filter (
    where status = 'active'
      and next_billing_at is not null
      and next_billing_at <= now()
  ) as due_active_subscriptions,
  count(*) filter (
    where status in ('past_due', 'payment_failed', 'failed', 'needs_action')
  ) as existing_payment_issue_subscriptions,
  count(*) filter (
    where status = 'active'
      and cancel_at_period_end is true
      and current_period_end is not null
      and current_period_end <= now()
  ) as due_cancellations
from public.business_subscriptions;

-- migration이 다시 만드는 활성 메뉴판 고유 index가 충돌 없이 생성되는지 확인한다.
select menu_site_id, count(*) as active_contract_count
from public.business_subscriptions
where menu_site_id is not null
  and status in ('pending', 'active', 'past_due', 'payment_failed', 'needs_action')
group by menu_site_id
having count(*) > 1;

select count(*) as active_subscription_without_active_entitlement
from public.business_subscriptions s
where s.status = 'active'
  and not exists (
    select 1
    from public.service_entitlements e
    where e.subscription_id = s.id
      and e.user_id = s.user_id
      and e.status = 'active'
  );
```

활성 계약 중복 조회는 0행이어야 한다. 결과가 있으면 migration의 unique index 생성이 실패하므로 대상 계약을 임의로 지우거나 합치지 말고 원인을 먼저 조사한다. `active_subscription_without_active_entitlement`가 0이 아니면 자동 실행을 켜지 않는다. 기존 결제 문제 상태가 있다면 각각의 외부 승인 상태와 내부 원장 정합성을 별도 검토하기 전에는 새 결제를 보내지 않는다.

## 2. 승인된 migration 한 건 적용

1. 위 사전 점검, migration 이력 대조와 변경 승인을 같은 작업 기록에 남긴다.
2. 위 이력 대조 절차에 따라 이미 적용된 AI 지원 migration의 이력만 먼저 복구한다.
3. `20261202145314_subscription_renewal_recovery_lifecycle.sql` 전체를 하나의 트랜잭션으로 정확히 한 번 실행한다.
4. 오류가 나면 트랜잭션이 rollback됐는지 확인하고 중단한다. SQL 일부를 떼어 임의로 재실행하거나 적용 이력을 먼저 기록하지 않는다.
5. 적용 직후 검증이 끝난 뒤에만 `20261202145314`를 적용 이력으로 기록한다.
6. 과거 migration을 함께 적용하지 않는다.

이 migration은 갱신 실패 메타데이터 컬럼과 constraint/index를 추가하고 다음 두 service-role 전용 RPC를 만든다.

- `finalize_paid_subscription_renewal`: 결제사 PAID·금액을 서버가 확인한 뒤 주문, 결제, 구독 기간, 이용권을 원자적으로 확정한다.
- `start_subscription_payment_issue_retention`: 7일 유예 종료 뒤 구독 만료, 이용권 만료·30일 보관, 메뉴판 보관을 원자적으로 반영한다.

## 3. 적용 직후 검증

1절의 객체 조회와 상태 집계를 다시 실행한다. 기존 상태별 건수가 migration 전과 같아야 한다. migration 적용만으로 고객 구독·이용권·메뉴판 상태가 바뀌면 안 된다.

추가로 함수 실행 권한을 확인한다.

```sql
select
  has_function_privilege(
    'anon',
    'public.finalize_paid_subscription_renewal(uuid,text,integer,timestamptz,timestamptz,text,jsonb)',
    'execute'
  ) as anon_finalize,
  has_function_privilege(
    'authenticated',
    'public.finalize_paid_subscription_renewal(uuid,text,integer,timestamptz,timestamptz,text,jsonb)',
    'execute'
  ) as authenticated_finalize,
  has_function_privilege(
    'service_role',
    'public.finalize_paid_subscription_renewal(uuid,text,integer,timestamptz,timestamptz,text,jsonb)',
    'execute'
  ) as service_role_finalize,
  has_function_privilege(
    'anon',
    'public.start_subscription_payment_issue_retention(uuid,timestamptz,timestamptz)',
    'execute'
  ) as anon_retention,
  has_function_privilege(
    'authenticated',
    'public.start_subscription_payment_issue_retention(uuid,timestamptz,timestamptz)',
    'execute'
  ) as authenticated_retention,
  has_function_privilege(
    'service_role',
    'public.start_subscription_payment_issue_retention(uuid,timestamptz,timestamptz)',
    'execute'
  ) as service_role_retention;
```

기대값은 `anon_* = false`, `authenticated_* = false`, `service_role_* = true`다. Supabase Security Advisor도 다시 확인한다. 새 오류가 있으면 코드 배포로 넘어가지 않는다.

## 4. 코드 배포와 무과금 dry-run

1. migration 검증 뒤 승인된 애플리케이션 PR을 병합·배포한다.
2. `ENABLE_SUBSCRIPTION_CRON_EXECUTE`는 계속 `false` 또는 미설정으로 둔다.
3. Production 배포 revision과 Ready 상태를 확인한다.
4. 예약 GET 또는 인증된 POST `{ "execute": false, "dryRun": true }` 결과를 확인한다. 비밀값은 문서나 로그에 복사하지 않는다.
5. 응답에서 `execute=false`, `lifecycleErrors=0`을 확인하고 `dueCount`, `failed`, `paymentIssueRetentionStarted`, `lifecycleAnomalies`를 기록한다. dry-run은 실제 청구·취소·보관 전환을 수행하지 않아야 한다.
6. `lifecycleAnomalies`가 0이 아니면 항목을 읽기 전용으로 분류하고, 자동 실행을 켜기 전에 처리 방침을 정한다.
7. 내 메뉴판에서 정상 이용 중, 결제 확인 필요, 복구 가능 상태와 편집/미리보기 접근을 확인한다. 고객 메뉴판 렌더러의 디자인은 변경하지 않는다.

## 4.1 TEST 채널 단일 대상 자동 갱신 검수

PortOne 테스트 채널은 실제 금전 이동 없이 빌링키 발급과 빌링키 결제 API를 검수할 수 있다. 다만 이는 **TEST 채널 통합 검수**이며 LIVE 카드 승인, 잔액 부족·분실 카드 같은 실제 발급사 거절, 운영 정산을 증명하지 않는다. 아티메뉴는 PortOne 구독 상품 API가 아니라 자체 Cron에서 빌링키 결제 API를 호출하므로, PortOne 구독 상품의 `charge-test`가 아니라 아래 단일 대상 경로를 사용한다.

공식 참고:

- [PortOne 테스트 연동 준비](https://developers.portone.io/opi/ko/integration/ready/readme?v=v2)
- [NHN KCP V2 빌링키 발급·결제](https://developers.portone.io/opi/ko/integration/pg/v2/kcp-v2)
- [PortOne 빌링키 결제 API](https://developers.portone.io/api/rest-v2/payment.billingKey)
- [PortOne 결제 응답과 LIVE/TEST 채널 타입](https://developers.portone.io/api/rest-v2/payment)

아래 순서를 모두 지킨다.

1. migration과 애플리케이션 코드가 먼저 배포·검증되어 있어야 한다. `ENABLE_SUBSCRIPTION_CRON_EXECUTE`는 계속 `false` 또는 미설정으로 둔다.
2. 읽기 전용 조회로 테스트 소유 계정의 메뉴판과 구독 UUID, 상태, 결제 예정일, 이용권 연결을 확인한다. 빌링키나 결제 ID는 출력하지 않는다.
3. `POST /api/cron/process-subscriptions`에 `{ "execute": false, "dryRun": true, "targetSubscriptionId": "<uuid>" }`를 보내 한 건만 `would_charge`인지 확인한다. 이 단계는 별도 QA 실행 게이트 없이 읽기 전용이다.
4. 대상, 예상 TEST 결제 금액, 갱신될 기간, 변경될 구독·주문·결제·이용권 행을 보고하고 별도의 실행 승인을 받는다.
5. 승인 뒤에만 `ENABLE_SUBSCRIPTION_RENEWAL_QA_EXECUTE=true`와 `SUBSCRIPTION_RENEWAL_QA_ALLOWED_IDS=<uuid>`를 설정하고 재배포한다. 허용 목록에는 한 번에 한 UUID만 둔다.
6. 같은 요청을 `{ "execute": true, "dryRun": false, "targetSubscriptionId": "<uuid>" }`로 한 번 호출한다. 서버는 청구 전 발급 빌링키의 설정 채널이 TEST인지 확인하고, PAID 응답도 TEST인지 확인한 뒤에만 원자 확정한다.
7. PortOne TEST 결제 한 건, 내부 주문·결제 한 건, 구독 기간과 이용권 기간, 내 메뉴판 편집 접근을 대조한다. 결제 ID나 원문 payload는 운영 기록에 남기지 않는다.
8. 즉시 `ENABLE_SUBSCRIPTION_RENEWAL_QA_EXECUTE`와 허용 목록을 제거하고 재배포한다. 전역 Cron은 계속 비활성 상태로 유지한다.

실제 TEST 실행도 Production의 QA 구독·주문·결제·이용권·메뉴 접근 기간을 변경한다. Preview가 Production DB나 PortOne 환경을 공유할 수 있으므로 Preview 주소라고 안전하다고 가정하지 않는다. 카드 실패 분기는 결제사 테스트 카드 시나리오가 공식적으로 확인된 경우에만 별도 검수하고, 고객 빌링키를 손상시키거나 임의 실패 상태를 Production에 주입하지 않는다.

## 5. 실제 자동 갱신 활성화 게이트

아래는 별도의 최종 운영 승인이 있어야만 진행한다.

1. Production 읽기 점검과 dry-run이 모두 통과했다.
2. 현재 결제 예정 대상 수, 예상 총 청구액, 취소 예정 수, 기존 결제 문제 건수를 식별정보 없이 운영자에게 보고했다.
3. 실제 카드 자동결제와 실패 처리 시작에 대한 명시적 승인을 받았다.
4. 승인 뒤에만 Production의 `ENABLE_SUBSCRIPTION_CRON_EXECUTE=true`를 설정하고 재배포한다.
5. 첫 실행 구간의 Vercel 로그에서 `lifecycleErrors=0`과 처리 건수를 확인한다. 외부 상태 불명, 금액 불일치, PAID 뒤 내부 반영 실패가 하나라도 있으면 즉시 실행 게이트를 닫고 같은 결제 ID를 기준으로 대조한다.

실제 결제 승인 여부는 PortOne 상태가 원본이다. 애플리케이션 오류만 보고 미청구로 단정하거나 새 ID로 재청구하지 않는다.

## 중단과 rollback

- **migration 적용 전:** PR을 병합하지 않고 중단한다.
- **migration 실행 오류:** 트랜잭션 rollback을 확인하고 중단한다. 일부 객체를 수동 보정하지 않는다.
- **migration 적용 후, Cron 활성화 전:** `ENABLE_SUBSCRIPTION_CRON_EXECUTE`를 닫은 채 이전 애플리케이션 revision으로 되돌릴 수 있다. 새 컬럼·constraint·함수는 즉시 삭제하지 않는다.
- **코드 배포 뒤 dry-run 오류:** 실행 게이트를 계속 닫고 이전 revision으로 rollback한다. Production schema의 additive 객체는 원인 분석 전 보존한다.
- **실행 활성화 뒤 오류:** 가장 먼저 `ENABLE_SUBSCRIPTION_CRON_EXECUTE=false`로 되돌리고 재배포한다. 자동 재시도·자동 환불·새 결제 ID 생성을 하지 않는다.
- **외부 PAID, 내부 미반영:** 기존 결제 ID의 상태·금액·구독 소유권을 다시 확인한 뒤 같은 ID로 원자 확정 RPC를 재적용한다.
- **결제 실패 오분류:** 결제사 결과와 내부 실패 종류를 대조한 뒤 수정한다. 고객 이용권이나 메뉴판 상태를 임의 SQL로 먼저 바꾸지 않는다.

장애 중에는 컬럼·constraint·index·RPC를 삭제하지 않는다. schema rollback은 고객 결제/구독 상태와 별개의 고위험 변경이므로 별도 계획과 승인이 필요하다.

## 완료 기록

운영 적용을 실제로 진행한 날에는 이 문서에 다음 항목만 추가한다.

- 적용 일시와 승인 범위
- 적용한 migration 파일명
- 전후 식별정보 없는 상태 집계
- 함수 권한과 Security Advisor 결과
- 배포 revision과 Ready 상태
- dry-run 요약
- 실행 게이트 최종 상태
- 첫 실제 실행 요약 또는 실행 보류 사유

결제 ID, 고객 식별정보, 빌링키, 비밀키, 원문 결제 payload는 기록하지 않는다.
