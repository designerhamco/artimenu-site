-- 매장 운영 리뉴얼 C 4-3단계 (2026-12-07): 자동 픽업 완료.
-- A called number (ready) is completed by itself N minutes after the last call (store setting, default 10).
-- Nobody presses a button then, so such a row has completed_at without completed_by and is marked auto_completed.

alter table public.menu_pickup_queue_entries
  add column auto_completed boolean not null default false;

alter table public.menu_pickup_queue_entries
  drop constraint menu_pickup_queue_completed_state_check;

alter table public.menu_pickup_queue_entries
  add constraint menu_pickup_queue_completed_state_check check (
    (completed_at is null and completed_by is null and not auto_completed)
    or (completed_at is not null and completed_by is not null and not auto_completed)
    or (completed_at is not null and completed_by is null and auto_completed and status = 'completed')
  );
