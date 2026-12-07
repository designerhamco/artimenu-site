-- 직원 별명 6자 (2026-12-07): nicknames sit in narrow 처리자 columns and kitchen
-- tickets, so the limit goes from 20 to 6 characters ("주방 김준호"). The new
-- constraints are validated against existing rows; no row is rewritten.
begin;
set local lock_timeout = '5s';

alter table public.menu_site_members
  drop constraint menu_site_members_display_name_check,
  add constraint menu_site_members_display_name_check
    check (display_name is null or (display_name = btrim(display_name) and char_length(display_name) between 1 and 6));

alter table public.menu_site_invitations
  drop constraint menu_site_invitations_display_name_check,
  add constraint menu_site_invitations_display_name_check
    check (display_name is null or (display_name = btrim(display_name) and char_length(display_name) between 1 and 6));

notify pgrst, 'reload schema';
commit;
