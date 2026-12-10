-- 6단계 (2026-12-10): 약관·개인정보 처리방침·광고 수신 동의 기록.
-- 누가 어느 버전에 언제 동의(또는 철회)했는지 남긴다. 분쟁 대응을 위해 탈퇴 뒤에도 남기므로
-- auth.users에 외래 키를 걸지 않는다. 쓰기는 서버(service role)만, 본인은 자기 기록을 읽을 수 있다.
create table public.account_consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  consent_type text not null check (consent_type in ('terms', 'privacy', 'marketing')),
  version text not null check (char_length(version) between 1 and 40),
  agreed boolean not null,
  context text not null check (context in ('sign_up', 'reconsent', 'marketing_settings')),
  agreed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index account_consent_records_user_idx
  on public.account_consent_records (user_id, consent_type, created_at desc);

alter table public.account_consent_records enable row level security;

create policy "Users read their own consent records"
  on public.account_consent_records for select to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update, delete on public.account_consent_records from anon, authenticated;
