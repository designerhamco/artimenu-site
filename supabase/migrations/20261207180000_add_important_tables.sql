begin;

-- Store-operations renewal C: 중요 테이블 (2026-12-07).
-- Staff mark a table or kiosk as important from its order detail, with an optional one-line memo
-- (at most 20 characters) shown on the floor plan, the order list, kitchen tickets and call cards.
-- The mark is cleared by the server once the point has no current order left (lazy, on read).
-- Writes go through the server (service role) after the order.manage permission check.

alter table public.menu_tables
  add column important_at timestamptz,
  add column important_memo text;

alter table public.menu_tables
  add constraint menu_tables_important_memo_check
    check (
      important_memo is null
      or (
        important_at is not null
        and important_memo = btrim(important_memo)
        and char_length(important_memo) between 1 and 20
      )
    );

create index menu_tables_important_idx
  on public.menu_tables(menu_site_id)
  where important_at is not null;

comment on column public.menu_tables.important_at is
  '중요 테이블 표시 시각. null = 표시 없음. 현재 주문이 모두 끝나면 서버가 비운다.';
comment on column public.menu_tables.important_memo is
  '중요 테이블 한 줄 메모(1-20자). important_at이 있을 때만 저장한다.';

commit;
