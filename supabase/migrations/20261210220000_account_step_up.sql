-- 보안 3단계 (2026-12-10): 중요한 작업 전 본인 확인.
-- 이메일 6자리 코드 또는 인증 앱(TOTP) 확인을 로그인 세션(session_id)마다 기록한다.
-- 확인 후 10분 동안 회원 탈퇴 · 구독 환불 · 알림톡 잔액 환불 · 직원 역할/권한/접근 회수 · 직원 초대 ·
-- 2단계 인증 켜기/끄기를 허용한다. 서버(service role)만 읽고 쓴다.

create table if not exists public.account_step_up_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  method text not null check (method in ('email', 'totp')),
  code_hash text,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  verified_at timestamptz
);

create index if not exists account_step_up_challenges_lookup_idx
  on public.account_step_up_challenges (user_id, session_id, created_at desc);

alter table public.account_step_up_challenges enable row level security;
revoke all on table public.account_step_up_challenges from public, anon, authenticated;
grant select, insert, update, delete on table public.account_step_up_challenges to service_role;

-- 가장 최근 이메일 코드 하나만 확인한다. 5번 틀리면 잠기고 새 코드를 받아야 한다.
create or replace function public.verify_account_step_up(
  p_user_id uuid,
  p_session_id uuid,
  p_code_hash text
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.account_step_up_challenges%rowtype;
begin
  select * into r
    from public.account_step_up_challenges
   where user_id = p_user_id
     and session_id = p_session_id
     and method = 'email'
     and verified_at is null
   order by created_at desc
   limit 1
   for update;

  if not found then return 'missing'; end if;
  if r.expires_at <= now() then return 'expired'; end if;
  if r.attempts >= 5 then return 'locked'; end if;

  if r.code_hash = p_code_hash then
    update public.account_step_up_challenges
       set verified_at = now(), attempts = r.attempts + 1
     where id = r.id;
    return 'verified';
  end if;

  update public.account_step_up_challenges
     set attempts = r.attempts + 1
   where id = r.id;
  return 'wrong:' || (4 - r.attempts)::text;
end;
$$;

revoke all on function public.verify_account_step_up(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.verify_account_step_up(uuid, uuid, text) to service_role;
