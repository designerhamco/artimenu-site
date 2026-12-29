begin;
set local lock_timeout = '5s';

-- 배치도 저장 오류 수정 (2026-12-29): 20261218090000 put `new.point_kind` in the first condition of the guard that
-- menu_floor_plans and menu_tables share. plpgsql resolves every field of an expression before it runs, so on
-- menu_floor_plans (no point_kind column) each insert/update failed with
-- `record "new" has no field "point_kind"` and no room or layout could be saved. The field is now read only inside
-- the menu_tables branch. Nothing else changes.
create or replace function private.guard_floor_layout_write()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_table_name = 'menu_tables' then
    -- The counter point is not part of the layout: creating it never waits for 주문 받기 to be switched off.
    if new.point_kind = 'counter' then
      return new;
    end if;
  end if;
  if tg_table_name = 'menu_floor_plans' or tg_op = 'INSERT' then
    perform private.assert_floor_reception_paused(new.menu_site_id);
  elsif old.label is distinct from new.label
    or (old.status is distinct from new.status and ('archived' in (old.status, new.status))) then
    -- Order/call switches, reconnection and ordinary status updates do not change the layout.
    perform private.assert_floor_reception_paused(new.menu_site_id);
    if new.status = 'archived' and old.status <> 'archived' and (
      exists (
        select 1 from public.menu_customer_orders o where o.menu_site_id = new.menu_site_id
          and (o.menu_table_id = new.id or o.service_table_id = new.id)
          and o.status <> 'cancelled' and (o.status <> 'served' or o.payment_status = 'unpaid')
      ) or exists (
        select 1 from public.menu_order_settlement_groups g where g.menu_site_id = new.menu_site_id
          and g.closed_at is null and new.id = any(g.table_ids)
      )
    ) then
      raise exception using errcode = 'P0001', message = 'FLOOR_POINT_HAS_OPEN_ORDERS';
    end if;
  end if;
  return new;
end;
$$;

commit;
