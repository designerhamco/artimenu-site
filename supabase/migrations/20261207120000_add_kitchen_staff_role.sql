-- 주방 직원 역할과 조리 단계 변경 권한 (2026-12-07).
-- Adds the kitchen_staff member role and the kitchen.manage permission. Existing
-- memberships, invitations and overrides are not changed: manager/order_staff keep
-- kitchen work through their code presets, and no row is rewritten.
-- Apply this migration before deploying the matching application code.
begin;
set local lock_timeout = '5s';

-- 1. Allow the new role on members, invitations and the audit log.
alter table public.menu_site_members
  drop constraint menu_site_members_role_check,
  add constraint menu_site_members_role_check
    check (role in ('manager', 'editor', 'order_staff', 'kitchen_staff', 'viewer'));

alter table public.menu_site_invitations
  drop constraint menu_site_invitations_role_check,
  add constraint menu_site_invitations_role_check
    check (role in ('manager', 'editor', 'order_staff', 'kitchen_staff', 'viewer'));

alter table public.menu_site_audit_logs
  drop constraint menu_site_audit_logs_actor_role_check,
  add constraint menu_site_audit_logs_actor_role_check
    check (
      actor_role is null
      or actor_role in ('owner', 'manager', 'editor', 'order_staff', 'kitchen_staff', 'viewer', 'system')
    );

-- 2. Accept kitchen.manage in per-member permission overrides. The constraint
-- keeps calling this function, so replacing it is enough; existing rows only
-- contain names that stay valid.
create or replace function private.is_valid_menu_site_permission_overrides(candidate jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  item jsonb;
  permission_name text;
begin
  if candidate is null or pg_catalog.jsonb_typeof(candidate) <> 'object' then
    return false;
  end if;

  if not (candidate ? 'allow')
    or not (candidate ? 'deny')
    or candidate - 'allow' - 'deny' <> '{}'::jsonb
    or pg_catalog.jsonb_typeof(candidate -> 'allow') <> 'array'
    or pg_catalog.jsonb_typeof(candidate -> 'deny') <> 'array'
  then
    return false;
  end if;

  for item in
    select value from pg_catalog.jsonb_array_elements(candidate -> 'allow')
    union all
    select value from pg_catalog.jsonb_array_elements(candidate -> 'deny')
  loop
    if pg_catalog.jsonb_typeof(item) <> 'string' then
      return false;
    end if;

    permission_name := item #>> '{}';
    if permission_name not in (
      'menu.edit',
      'menu.publish',
      'ai.use',
      'qr.manage',
      'table.manage',
      'order.read',
      'order.manage',
      'kitchen.manage',
      'order.cancel_unpaid',
      'payment.manual',
      'call.manage',
      'pickup.manage',
      'sales.read'
    ) then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

revoke all on function private.is_valid_menu_site_permission_overrides(jsonb)
  from public, anon, authenticated;

-- 3. Kitchen staff read orders by preset, so they receive the live order refresh.
-- Same body as 20261124092510 except the role list.
create or replace function private.broadcast_artimenu_order_refresh()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  recipient uuid;
  payload jsonb := pg_catalog.jsonb_build_object('menuSiteId', new.menu_site_id);
begin
  if tg_op = 'UPDATE' then
    if tg_table_name = 'menu_customer_orders' then
      if old.status is not distinct from new.status and old.payment_status is not distinct from new.payment_status
        and old.service_table_id is not distinct from new.service_table_id
        and old.settlement_group_id is not distinct from new.settlement_group_id then
        return new;
      end if;
      if old.status is distinct from new.status then
        payload := payload || pg_catalog.jsonb_build_object('orderUpdate', pg_catalog.jsonb_build_object(
          'orderId', new.id, 'status', new.status, 'updatedAt', new.updated_at
        ));
      end if;
    else
      if old.cooking_completed_at is not distinct from new.cooking_completed_at then return new; end if;
      payload := payload || pg_catalog.jsonb_build_object('itemProgress', true);
    end if;
  end if;

  for recipient in
    select site.user_id from public.menu_sites site where site.id = new.menu_site_id
    union
    select member.user_id from public.menu_site_members member
    where member.menu_site_id = new.menu_site_id and member.status = 'active' and member.revoked_at is null
      and (member.role in ('manager', 'order_staff', 'kitchen_staff')
        or coalesce(member.permission_overrides -> 'allow' ? 'order.read', false))
      and not coalesce(member.permission_overrides -> 'deny' ? 'order.read', false)
  loop
    begin
      perform realtime.send(
        payload, 'orders-changed', 'artimenu-orders:' || recipient::text, true
      );
    exception when others then
      -- Ordering remains available during an outage of the notification service.
      raise log 'ArtiMenu order refresh signal unavailable (SQLSTATE %)', sqlstate;
    end;
  end loop;
  return new;
end;
$$;

notify pgrst, 'reload schema';
commit;
