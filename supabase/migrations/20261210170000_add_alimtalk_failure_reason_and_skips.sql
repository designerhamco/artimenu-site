-- 오늘 보낸 알림톡 (매장 운영 시안 C, OpsSubC2 08-2 · OpsSubC3 12-2): 실패 사유와 "못 보냄 · 잔액 부족" 기록.
-- 1) 발송 기록에 실패 사유 칸(정해진 값만). 2) 잔액이 없어 시작도 못 한 건을 남기는 작은 표(지갑·발송 트리거와 무관).
begin;

alter table public.menu_order_alimtalk_attempts
  add column failure_reason text;

alter table public.menu_order_alimtalk_attempts
  add constraint menu_order_alimtalk_failure_reason_check check (
    failure_reason is null
    or (status = 'failed' and failure_reason in ('prepare', 'changed', 'channel', 'rejected', 'no_response', 'provider'))
  );

create table public.menu_order_alimtalk_skips (
  id uuid primary key default gen_random_uuid(),
  menu_site_id uuid not null,
  order_id uuid not null,
  reason text not null check (reason in ('balance')),
  created_at timestamptz not null default now(),
  constraint menu_order_alimtalk_skips_order_fkey foreign key (menu_site_id, order_id)
    references public.menu_customer_orders(menu_site_id, id) on delete cascade,
  unique (order_id, reason)
);

create index menu_order_alimtalk_skips_site_created
  on public.menu_order_alimtalk_skips (menu_site_id, created_at desc);

alter table public.menu_order_alimtalk_skips enable row level security;
revoke all on public.menu_order_alimtalk_skips from public, anon, authenticated, service_role;
grant select, insert on public.menu_order_alimtalk_skips to service_role;

notify pgrst, 'reload schema';
commit;
