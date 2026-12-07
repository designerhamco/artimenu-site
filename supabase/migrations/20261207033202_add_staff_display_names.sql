-- 직원 별명 (2026-12-07): the owner names each staff person ("홀 민지").
-- Optional, at most 20 characters, stored trimmed. The invitation keeps the name
-- typed while inviting; the member row holds the name once the owner edits it,
-- and the app reads member → accepted invitation → e-mail. No existing row changes.
begin;
set local lock_timeout = '5s';

alter table public.menu_site_members
  add column if not exists display_name text,
  add constraint menu_site_members_display_name_check
    check (display_name is null or (display_name = btrim(display_name) and char_length(display_name) between 1 and 20));

alter table public.menu_site_invitations
  add column if not exists display_name text,
  add constraint menu_site_invitations_display_name_check
    check (display_name is null or (display_name = btrim(display_name) and char_length(display_name) between 1 and 20));

comment on column public.menu_site_members.display_name is
  'Owner-given staff nickname shown on staff lists and avatars; null falls back to the accepted invitation, then e-mail.';
comment on column public.menu_site_invitations.display_name is
  'Owner-given staff nickname typed while inviting.';

notify pgrst, 'reload schema';
commit;
