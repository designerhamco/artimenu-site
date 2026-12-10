-- 대기번호 · 번호 직접 등록의 메모 (매장 운영 시안 C, OpsSubC4 14-2).
-- 직접 등록한 번호에만 붙는 짧은 메모(예: 배달앱). 직원 화면에만 보이고 손님 대기판에는 나오지 않는다.
begin;

alter table public.menu_pickup_queue_entries
  add column memo text;

alter table public.menu_pickup_queue_entries
  add constraint menu_pickup_queue_memo_check check (
    memo is null or (source = 'manual' and char_length(memo) between 1 and 20 and memo !~ '[[:cntrl:]]')
  );

commit;
