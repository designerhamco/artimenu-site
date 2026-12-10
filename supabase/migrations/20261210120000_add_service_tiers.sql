-- 이용 범위(①②③) 저장 칸. Additive only.
-- NULL은 이 칸이 생기기 전 계약이며 ③ 매장 운영으로 읽는다(기존 매장은 기능이 줄지 않음).
-- scheduled_*는 내리기 예약: 다음 결제일(scheduled_service_tier_at)에 service_tier로 옮긴다.
begin;
alter table public.business_subscriptions
  add column if not exists service_tier text,
  add column if not exists scheduled_service_tier text,
  add column if not exists scheduled_service_tier_at timestamptz;

alter table public.business_subscriptions
  add constraint business_subscriptions_service_tier_check
  check (service_tier is null or service_tier in ('menu','call','operations')) not valid;
alter table public.business_subscriptions validate constraint business_subscriptions_service_tier_check;

alter table public.business_subscriptions
  add constraint business_subscriptions_scheduled_service_tier_check
  check (
    (scheduled_service_tier is null and scheduled_service_tier_at is null)
    or (scheduled_service_tier in ('menu','call','operations') and scheduled_service_tier_at is not null)
  ) not valid;
alter table public.business_subscriptions validate constraint business_subscriptions_scheduled_service_tier_check;
commit;
