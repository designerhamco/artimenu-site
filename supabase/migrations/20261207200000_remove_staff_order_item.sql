-- 주문에서 메뉴 하나 빼기 (store-operations renewal C).
-- Staff may remove one line from an order that is still before cooking, unpaid and
-- not combined; the order total is recomputed from the remaining lines. The last
-- line cannot be removed (cancel the order instead). The application checks staff
-- authorization (order.cancel_unpaid) before calling this service-only RPC.
begin;
set local lock_timeout = '5s';

create function public.remove_staff_order_item(
  p_menu_site_id uuid,
  p_order_id uuid,
  p_order_item_id uuid,
  p_actor_user_id uuid
)
returns table(order_id uuid, total_amount integer, line_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.menu_customer_orders%rowtype;
  v_lines integer;
  v_total bigint;
begin
  if p_menu_site_id is null or p_order_id is null or p_order_item_id is null or p_actor_user_id is null then
    raise exception using errcode = '22023', message = 'ORDER_ITEM_REMOVE_INVALID';
  end if;

  select * into v_order
  from public.menu_customer_orders o
  where o.menu_site_id = p_menu_site_id and o.id = p_order_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'ORDER_NOT_FOUND';
  end if;
  if v_order.status not in ('received', 'accepted')
    or v_order.payment_status <> 'unpaid'
    or v_order.settlement_group_id is not null then
    raise exception using errcode = '22023', message = 'ORDER_ITEM_REMOVE_LOCKED';
  end if;

  select pg_catalog.count(*) into v_lines
  from public.menu_customer_order_items i
  where i.menu_site_id = p_menu_site_id and i.order_id = p_order_id;
  if v_lines <= 1 then
    raise exception using errcode = '22023', message = 'ORDER_ITEM_REMOVE_LAST';
  end if;

  delete from public.menu_customer_order_items i
  where i.menu_site_id = p_menu_site_id and i.order_id = p_order_id and i.id = p_order_item_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'ORDER_ITEM_NOT_FOUND';
  end if;

  select coalesce(pg_catalog.sum(i.line_total_snapshot), 0) into v_total
  from public.menu_customer_order_items i
  where i.menu_site_id = p_menu_site_id and i.order_id = p_order_id;

  update public.menu_customer_orders o
  set subtotal_amount = v_total::integer, total_amount = v_total::integer, status_updated_by = p_actor_user_id
  where o.menu_site_id = p_menu_site_id and o.id = p_order_id;

  return query select p_order_id, v_total::integer, v_lines - 1;
end;
$$;

revoke all on function public.remove_staff_order_item(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.remove_staff_order_item(uuid, uuid, uuid, uuid) to service_role;

notify pgrst, 'reload schema';
commit;
