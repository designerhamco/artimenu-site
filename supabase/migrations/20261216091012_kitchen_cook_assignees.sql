-- 주방 조리 담당 배정 (canvas OpsKitchenE 02 · 02-2 · 03, OpsKitchenE2 07; decisions 2026-12-14/16).
-- Applied to production 2026-12-16 (user: "적용하고 병합"); recorded as version 20261216091012.
--
-- 1) menu_kitchen_assignment_rules: who makes what by default. One row per category (커피 · 음료 → 박서연) and,
--    optionally, one row per menu that differs from its category (카페라떼만 → 이도윤). No row = 담당 없음.
-- 2) menu_customer_order_items gets the assignee it was given. It is stamped once, the first time the kitchen
--    reads the line (kitchen_assigned_at), from the rules at that moment; changing the rules later never touches
--    lines already stamped ("이미 들어온 주문은 그대로"). A person changing it on the ticket overwrites it
--    (kitchen_assignee_manual = true).
-- 3) menu_kitchen_item_splits: 나눠서 배정. A line of quantity ≥ 2 may be shown in the kitchen as A · B · …
--    parts, each with its own quantity, assignee and flag. The order line itself (receipt, history, amount) is
--    unchanged; the line counts as done only when every part is done.
-- Assignees are auth users: the owner or an active member of the menu. The service checks this; a person who
-- later loses access simply shows as 담당 없음. Everything is service-role only, like the other kitchen data.
-- Turning the feature on/off and "깃발 다 누르면 묻기" live in menu_sites.settings (no column needed).

begin;
set local lock_timeout = '5s';

create table public.menu_kitchen_assignment_rules (
  id uuid primary key default gen_random_uuid(),
  menu_site_id uuid not null references public.menu_sites(id) on delete cascade,
  menu_category_id uuid references public.menu_categories(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete cascade,
  assignee_user_id uuid not null references auth.users(id) on delete cascade,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint menu_kitchen_assignment_rules_target_check
    check ((menu_category_id is null) <> (menu_item_id is null))
);
create unique index menu_kitchen_assignment_rules_category_key
  on public.menu_kitchen_assignment_rules (menu_site_id, menu_category_id) where menu_category_id is not null;
create unique index menu_kitchen_assignment_rules_item_key
  on public.menu_kitchen_assignment_rules (menu_site_id, menu_item_id) where menu_item_id is not null;

alter table public.menu_customer_order_items
  add column kitchen_assignee_user_id uuid references auth.users(id) on delete set null,
  add column kitchen_assigned_at timestamptz,
  add column kitchen_assignee_manual boolean not null default false;

create table public.menu_kitchen_item_splits (
  id uuid primary key default gen_random_uuid(),
  menu_site_id uuid not null,
  order_item_id uuid not null,
  label text not null check (label in ('A', 'B', 'C', 'D')),
  quantity integer not null check (quantity between 1 and 19),
  assignee_user_id uuid references auth.users(id) on delete set null,
  cooking_completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint menu_kitchen_item_splits_item_fk
    foreign key (menu_site_id, order_item_id)
    references public.menu_customer_order_items(menu_site_id, id) on delete cascade,
  constraint menu_kitchen_item_splits_label_key unique (order_item_id, label)
);
create index menu_kitchen_item_splits_item_idx on public.menu_kitchen_item_splits (menu_site_id, order_item_id);

alter table public.menu_kitchen_assignment_rules enable row level security;
alter table public.menu_kitchen_item_splits enable row level security;
revoke all on public.menu_kitchen_assignment_rules, public.menu_kitchen_item_splits from anon, authenticated;
grant select, insert, update, delete on public.menu_kitchen_assignment_rules, public.menu_kitchen_item_splits to service_role;
grant update (kitchen_assignee_user_id, kitchen_assigned_at, kitchen_assignee_manual)
  on public.menu_customer_order_items to service_role;

commit;
