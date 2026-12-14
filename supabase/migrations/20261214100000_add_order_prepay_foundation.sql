-- 선결제 기반 (2026-12-14, docs/prepay-pg-decision.md).
-- 사장님이 직접 계약한 PG의 키를 매장별로 암호화해 보관하고, 결제 시도·취소·웹훅을 기록한다.
-- 이 마이그레이션만으로 선결제가 켜지지 않는다 (getAllowedCheckoutModes().prepayAvailable = false).
-- 모든 테이블은 service role만 읽고 쓴다. 비밀값은 앱에서 암호화한 문자열(v1.…)만 들어온다.
begin;

create table public.menu_payment_providers (
  id uuid primary key default gen_random_uuid(),
  menu_site_id uuid not null references public.menu_sites(id) on delete cascade,
  provider text not null check (provider in ('toss', 'portone')),
  environment text not null check (environment in ('test', 'live')),
  public_config jsonb not null check (jsonb_typeof(public_config) = 'object'),
  secret_ciphertext text not null check (secret_ciphertext ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$'),
  webhook_secret_ciphertext text check (webhook_secret_ciphertext ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$'),
  secret_last4 text not null check (char_length(secret_last4) = 4),
  webhook_token text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
    check (webhook_token ~ '^[0-9a-f]{64}$'),
  status text not null default 'unverified'
    check (status in ('unverified', 'verified', 'error', 'disabled')),
  verified_at timestamptz,
  test_payment_passed_at timestamptz,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint menu_payment_providers_site_env_key unique (menu_site_id, environment),
  constraint menu_payment_providers_site_id_key unique (menu_site_id, id),
  constraint menu_payment_providers_verified_check check (status <> 'verified' or verified_at is not null),
  constraint menu_payment_providers_test_pass_check check (environment = 'test' or test_payment_passed_at is null)
);

create function private.check_menu_payment_provider_owner() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.menu_sites where id = new.menu_site_id and user_id = new.updated_by for share;
  if not found then raise exception using errcode = '42501', message = 'PAYMENT_PROVIDER_OWNER_REQUIRED'; end if;
  new.updated_at := now();
  return new;
end; $$;
revoke all on function private.check_menu_payment_provider_owner() from public, anon, authenticated;
grant execute on function private.check_menu_payment_provider_owner() to service_role;
create trigger check_menu_payment_provider_owner before insert or update on public.menu_payment_providers
  for each row execute function private.check_menu_payment_provider_owner();

create table public.menu_order_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  menu_site_id uuid not null,
  provider_config_id uuid not null,
  provider_order_id text not null unique check (provider_order_id ~ '^[A-Za-z0-9_=-]{6,64}$'),
  provider_payment_key text check (provider_payment_key is null or char_length(provider_payment_key) between 1 and 200),
  menu_table_id uuid not null,
  table_visit_session_id uuid not null,
  client_request_id text not null check (char_length(client_request_id) between 1 and 100),
  cart_snapshot jsonb not null check (jsonb_typeof(cart_snapshot) = 'array' and jsonb_array_length(cart_snapshot) between 1 and 20),
  amount integer not null check (amount > 0),
  currency text not null default 'KRW' check (currency = 'KRW'),
  status text not null default 'ready'
    check (status in ('ready', 'paid', 'failed', 'expired', 'cancelled', 'needs_review')),
  order_id uuid,
  failure_code text check (failure_code is null or char_length(failure_code) between 1 and 100),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint menu_order_payment_attempts_provider_fk
    foreign key (menu_site_id, provider_config_id)
    references public.menu_payment_providers(menu_site_id, id) on delete restrict,
  constraint menu_order_payment_attempts_table_fk
    foreign key (menu_site_id, menu_table_id)
    references public.menu_tables(menu_site_id, id) on delete restrict,
  constraint menu_order_payment_attempts_session_fk
    foreign key (menu_site_id, menu_table_id, table_visit_session_id)
    references public.table_visit_sessions(menu_site_id, menu_table_id, id) on delete restrict,
  constraint menu_order_payment_attempts_order_fk
    foreign key (menu_site_id, order_id)
    references public.menu_customer_orders(menu_site_id, id) on delete restrict,
  constraint menu_order_payment_attempts_site_id_key unique (menu_site_id, id),
  constraint menu_order_payment_attempts_request_key unique (table_visit_session_id, client_request_id),
  constraint menu_order_payment_attempts_order_key unique (order_id),
  constraint menu_order_payment_attempts_paid_check check (
    (status = 'paid') = (paid_at is not null)
    and (status <> 'paid' or provider_payment_key is not null)
    and (order_id is null or status in ('paid', 'cancelled', 'needs_review'))
  )
);
create index menu_order_payment_attempts_open_idx
  on public.menu_order_payment_attempts(expires_at) where status = 'ready';
create index menu_order_payment_attempts_site_created_idx
  on public.menu_order_payment_attempts(menu_site_id, created_at desc);

create table public.menu_order_payment_cancellations (
  id uuid primary key default gen_random_uuid(),
  menu_site_id uuid not null,
  attempt_id uuid not null,
  amount integer not null check (amount > 0),
  reason text not null check (reason = btrim(reason) and char_length(reason) between 1 and 200),
  idempotency_key text not null unique check (char_length(idempotency_key) between 16 and 300),
  provider_cancel_id text check (provider_cancel_id is null or char_length(provider_cancel_id) between 1 and 200),
  status text not null default 'requested' check (status in ('requested', 'succeeded', 'failed', 'needs_review')),
  requested_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  constraint menu_order_payment_cancellations_attempt_fk
    foreign key (menu_site_id, attempt_id)
    references public.menu_order_payment_attempts(menu_site_id, id) on delete restrict,
  constraint menu_order_payment_cancellations_settled_check
    check ((status in ('succeeded', 'failed')) = (settled_at is not null))
);
create index menu_order_payment_cancellations_attempt_idx
  on public.menu_order_payment_cancellations(attempt_id);

-- 취소 합계가 결제 금액을 넘지 않게 결제 시도 단위로 잠그고 검사한다 (실패한 취소는 합계에서 뺀다).
create function private.check_menu_order_payment_cancel_total() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_amount integer;
  v_total integer;
begin
  select amount into v_amount from public.menu_order_payment_attempts
    where id = new.attempt_id and menu_site_id = new.menu_site_id and status in ('paid', 'cancelled', 'needs_review')
    for update;
  if not found then raise exception using errcode = '23514', message = 'PAYMENT_NOT_CANCELLABLE'; end if;
  select coalesce(sum(amount), 0) into v_total from public.menu_order_payment_cancellations
    where attempt_id = new.attempt_id and status <> 'failed' and id <> new.id;
  if new.status <> 'failed' and v_total + new.amount > v_amount then
    raise exception using errcode = '23514', message = 'PAYMENT_CANCEL_EXCEEDS_AMOUNT';
  end if;
  return new;
end; $$;
revoke all on function private.check_menu_order_payment_cancel_total() from public, anon, authenticated;
grant execute on function private.check_menu_order_payment_cancel_total() to service_role;
create trigger check_menu_order_payment_cancel_total before insert or update of amount, status
  on public.menu_order_payment_cancellations
  for each row execute function private.check_menu_order_payment_cancel_total();

create table public.menu_payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_config_id uuid not null references public.menu_payment_providers(id) on delete cascade,
  dedupe_key text not null check (char_length(dedupe_key) between 1 and 300),
  signature_valid boolean not null,
  body_sha256 text not null check (body_sha256 ~ '^[0-9a-f]{64}$'),
  processed_at timestamptz,
  result text check (result is null or char_length(result) between 1 and 100),
  received_at timestamptz not null default now(),
  constraint menu_payment_webhook_events_dedupe_key unique (provider_config_id, dedupe_key)
);
create index menu_payment_webhook_events_received_idx on public.menu_payment_webhook_events(received_at);

alter table public.menu_customer_orders
  add column payment_attempt_id uuid unique;
alter table public.menu_customer_orders
  add constraint menu_customer_orders_payment_attempt_fk
    foreign key (menu_site_id, payment_attempt_id)
    references public.menu_order_payment_attempts(menu_site_id, id) on delete restrict;
-- 새 PG 결제 주문은 반드시 결제 시도와 연결된다. 기존 행은 건드리지 않는다.
alter table public.menu_customer_orders
  add constraint menu_customer_orders_pg_attempt_check
    check (payment_method is distinct from 'pg' or payment_attempt_id is not null) not valid;

alter table public.menu_payment_providers enable row level security;
alter table public.menu_order_payment_attempts enable row level security;
alter table public.menu_order_payment_cancellations enable row level security;
alter table public.menu_payment_webhook_events enable row level security;
revoke all on public.menu_payment_providers, public.menu_order_payment_attempts,
  public.menu_order_payment_cancellations, public.menu_payment_webhook_events
  from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.menu_payment_providers to service_role;
grant select, insert, update on public.menu_order_payment_attempts to service_role;
grant select, insert, update on public.menu_order_payment_cancellations to service_role;
grant select, insert, update, delete on public.menu_payment_webhook_events to service_role;

comment on table public.menu_payment_providers is
  'Store-owned PG connection per menu and environment. Secrets are app-encrypted (v1 AES-256-GCM); service role only.';
comment on table public.menu_order_payment_attempts is
  'Prepay attempts: amount and cart fixed before the PG window; the order is created only after server verification.';

commit;
