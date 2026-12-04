-- Widget saves run on the server with the service role after the app has
-- checked menu ownership or staff permission (requireMenuSiteWriteAccess).
-- The role could only read and delete public.menu_widgets, so creating or
-- editing a widget failed with "permission denied for table menu_widgets",
-- and every 메뉴판 구성 save on a menu that already has a widget failed too.
--
-- This migration changes no data and no RLS policy. It lets the server role
-- insert and update widget rows, like it already can for menu_items,
-- menu_categories and menu_pages.
--
-- Rollback candidate:
-- revoke insert, update on table public.menu_widgets from service_role;

grant insert, update on table public.menu_widgets to service_role;
