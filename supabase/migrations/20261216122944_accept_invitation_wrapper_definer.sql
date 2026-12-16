-- 직원 초대 수락이 모든 계정에서 403(42501)으로 막히던 문제 (2026-12-16).
-- public.accept_menu_site_invitation 은 security invoker SQL 함수라 호출한 authenticated 역할이
-- private 스키마 USAGE 권한을 가져야 하는데, 운영 DB에서 그 권한이 빠져 있어 'permission denied for schema private'로
-- 실패했다(마지막 성공 2026-08-07). private 스키마를 다시 여는 대신 이 공개 함수만 definer 로 바꾼다.
-- 안쪽 private 함수가 auth.uid()·이메일 확인·초대 이메일·사장·만료·상태를 그대로 검사한다.
create or replace function public.accept_menu_site_invitation(p_token_hash text)
returns table (
  accepted_menu_site_id uuid,
  membership_id uuid,
  member_role text,
  accepted_invite_batch_id uuid
)
language sql
security definer
set search_path = pg_catalog, public, private, auth, pg_temp
as $$
  select * from private.accept_menu_site_invitation(p_token_hash);
$$;

revoke all on function public.accept_menu_site_invitation(text) from public, anon;
grant execute on function public.accept_menu_site_invitation(text) to authenticated;
