-- 내 메뉴판 카드 썸네일 (2026-12-07): 저장한 메뉴판을 서버가 찍어 둔 화면 사진.
-- thumbnail: { version, capturedAt, files: { tablet?, phone?, screens? } } — Storage menu-images 의 menu-thumbnails/{menu_site_id}/ 경로만 담는다.
-- content_changed_at: 편집 저장 때 기록. thumbnail.capturedAt 보다 뒤면 다시 찍는다.
-- thumbnail_capture_started_at: 동시에 두 번 찍지 않게 잡는 짧은 잠금.
alter table public.menu_sites
  add column if not exists thumbnail jsonb,
  add column if not exists content_changed_at timestamptz,
  add column if not exists thumbnail_capture_started_at timestamptz;

alter table public.menu_sites
  drop constraint if exists menu_sites_thumbnail_is_object;
alter table public.menu_sites
  add constraint menu_sites_thumbnail_is_object
  check (thumbnail is null or jsonb_typeof(thumbnail) = 'object');
