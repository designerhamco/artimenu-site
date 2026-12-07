-- 매장 운영 리뉴얼 C 4-2단계 (2026-12-07): 주문 번호 = 대기번호.
-- A pickup store's finished order (조리 완료) enters the queue under its own order number. Manual entries keep
-- 1..9999; order-linked entries carry the order and may use any positive order number (order_number is a
-- global bigint identity). Duplicates on the same business day stay blocked by the existing unique index.

alter table public.menu_pickup_queue_entries
  add column order_id uuid references public.menu_customer_orders(id) on delete restrict;

alter table public.menu_pickup_queue_entries
  alter column queue_number type bigint;

alter table public.menu_pickup_queue_entries
  drop constraint menu_pickup_queue_number_range,
  drop constraint menu_pickup_queue_source_check,
  drop constraint menu_pickup_queue_external_ref_check;

alter table public.menu_pickup_queue_entries
  add constraint menu_pickup_queue_source_check check (source in ('manual', 'external', 'order')),
  add constraint menu_pickup_queue_number_range check (
    queue_number >= 1 and (source = 'order' or queue_number <= 9999)
  ),
  add constraint menu_pickup_queue_external_ref_check check (
    (source = 'manual' and external_order_ref is null and order_id is null)
    or (source = 'external' and external_order_ref is not null and char_length(external_order_ref) between 1 and 160 and order_id is null)
    or (source = 'order' and external_order_ref is null and order_id is not null)
  );

-- One queue entry per order, ever (a returned order reuses nothing; its entry is cancelled).
create unique index menu_pickup_queue_order_uidx
  on public.menu_pickup_queue_entries (order_id)
  where order_id is not null;

comment on table public.menu_pickup_queue_entries is
  'Server-only pickup queue entries. Manual numbers (1..9999), reserved external refs, and since 2026-12-07 pickup-store orders under their own order number (source = order).';
