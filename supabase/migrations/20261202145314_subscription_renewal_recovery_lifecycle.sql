begin;

alter table public.business_subscriptions
  add column if not exists renewal_failure_started_at timestamptz,
  add column if not exists renewal_grace_ends_at timestamptz,
  add column if not exists renewal_next_retry_at timestamptz,
  add column if not exists renewal_last_attempt_at timestamptz,
  add column if not exists renewal_attempt_count integer not null default 0,
  add column if not exists renewal_failure_kind text,
  add column if not exists renewal_last_error_code text;

alter table public.business_subscriptions
  drop constraint if exists business_subscriptions_renewal_attempt_count_check,
  add constraint business_subscriptions_renewal_attempt_count_check
    check (renewal_attempt_count between 0 and 3),
  drop constraint if exists business_subscriptions_renewal_failure_kind_check,
  add constraint business_subscriptions_renewal_failure_kind_check
    check (
      renewal_failure_kind is null
      or renewal_failure_kind in ('soft_decline', 'hard_decline', 'technical_unknown', 'persistence')
    );

alter table public.business_subscriptions
  drop constraint if exists business_subscriptions_status_check,
  add constraint business_subscriptions_status_check
    check (status in ('pending', 'active', 'failed', 'canceled', 'past_due', 'payment_failed', 'needs_action', 'expired'));

drop index if exists public.business_subscriptions_active_menu_site_idx;
create unique index business_subscriptions_active_menu_site_idx
  on public.business_subscriptions(menu_site_id)
  where status in ('pending', 'active', 'past_due', 'payment_failed', 'needs_action');

create index if not exists business_subscriptions_renewal_retry_due_idx
  on public.business_subscriptions(renewal_next_retry_at)
  where status = 'past_due' and renewal_next_retry_at is not null;

comment on column public.business_subscriptions.renewal_failure_started_at is
  'First confirmed or review-required failure for the current billing period.';
comment on column public.business_subscriptions.renewal_grace_ends_at is
  'Service remains available until this exact timestamp while renewal is unresolved.';
comment on column public.business_subscriptions.renewal_next_retry_at is
  'Next automatic soft-decline retry. Null means no blind retry is allowed.';
comment on column public.business_subscriptions.renewal_attempt_count is
  'Completed charge attempts for the current billing period, capped at three.';
comment on column public.business_subscriptions.renewal_failure_kind is
  'soft_decline, hard_decline, technical_unknown, or paid-payment persistence review.';

-- The server calls this only after it has verified the stable PortOne payment ID,
-- PAID status and amount. Receipt rows, subscription period and entitlements commit
-- together. Replaying the same verified payment is safe.
create or replace function public.finalize_paid_subscription_renewal(
  p_subscription_id uuid,
  p_payment_id text,
  p_amount integer,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_order_name text,
  p_payment jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  subscription_row public.business_subscriptions;
  existing_order public.orders;
  existing_payment public.payments;
  order_id public.orders.id%type;
  profile_business_name text;
  profile_representative_name text;
  profile_registration_number text;
  payload jsonb;
  entitlement_count integer;
begin
  if nullif(btrim(p_payment_id), '') is null
    or p_amount <= 0
    or p_period_end <= p_period_start then
    raise exception 'INVALID_RENEWAL_FINALIZATION_INPUT';
  end if;

  select * into strict subscription_row
  from public.business_subscriptions
  where id = p_subscription_id
  for update;

  if subscription_row.portone_payment_id = p_payment_id
    and subscription_row.status = 'active'
    and subscription_row.current_period_start = p_period_start
    and subscription_row.current_period_end = p_period_end
    and subscription_row.next_billing_at = p_period_end then
    return jsonb_build_object('applied', true, 'alreadyApplied', true);
  end if;

  if subscription_row.status not in ('active', 'past_due', 'payment_failed', 'needs_action', 'failed')
    or subscription_row.cancel_at_period_end is true
    or subscription_row.currency is distinct from 'KRW'
    or coalesce(subscription_row.current_period_end, subscription_row.next_billing_at) is distinct from p_period_start then
    raise exception 'PAID_RENEWAL_MISMATCH';
  end if;

  payload := jsonb_build_object(
    'payment_type', 'subscription',
    'billing_cycle', subscription_row.billing_cycle,
    'product_key', subscription_row.product_key,
    'plan_type', subscription_row.plan_type,
    'renewal', true,
    'subscription_id', subscription_row.id,
    'portone_payment_id', p_payment_id,
    'portone_payment', coalesce(p_payment, 'null'::jsonb)
  );

  select business_name, representative_name, business_registration_number
  into profile_business_name, profile_representative_name, profile_registration_number
  from public.business_profiles
  where id = subscription_row.business_profile_id;

  select * into existing_order
  from public.orders
  where btrim(payment_id) = btrim(p_payment_id)
  for update;

  if found then
    if existing_order.user_id is distinct from subscription_row.user_id
      or existing_order.menu_site_id is distinct from subscription_row.menu_site_id
      or existing_order.product_key is distinct from subscription_row.product_key
      or existing_order.total_amount is distinct from p_amount
      or existing_order.status is distinct from 'paid' then
      raise exception 'EXISTING_RENEWAL_ORDER_MISMATCH';
    end if;
    order_id := existing_order.id;
  else
    insert into public.orders(
      user_id, menu_site_id, product_key, order_name, payment_id, raw_payload,
      status, total_amount, customer_name, buyer_name, business_name, business_number
    ) values (
      subscription_row.user_id,
      subscription_row.menu_site_id,
      subscription_row.product_key,
      p_order_name,
      p_payment_id,
      payload,
      'paid',
      p_amount,
      profile_business_name,
      profile_representative_name,
      profile_business_name,
      profile_registration_number
    ) returning id into order_id;
  end if;

  select * into existing_payment
  from public.payments
  where btrim(payment_id) = btrim(p_payment_id)
  for update;

  if found then
    if existing_payment.user_id is distinct from subscription_row.user_id
      or existing_payment.order_id is distinct from order_id
      or existing_payment.product_key is distinct from subscription_row.product_key
      or existing_payment.amount is distinct from p_amount
      or existing_payment.status is distinct from 'paid' then
      raise exception 'EXISTING_RENEWAL_PAYMENT_MISMATCH';
    end if;
  else
    insert into public.payments(
      user_id, order_id, product_key, payment_id, portone_payment_id, status, amount, raw_payload
    ) values (
      subscription_row.user_id,
      order_id,
      subscription_row.product_key,
      p_payment_id,
      p_payment_id,
      'paid',
      p_amount,
      payload
    );
  end if;

  update public.business_subscriptions
  set status = 'active',
      portone_payment_id = p_payment_id,
      last_paid_at = now(),
      next_billing_at = p_period_end,
      current_period_start = p_period_start,
      current_period_end = p_period_end,
      amount = p_amount,
      renewal_failure_started_at = null,
      renewal_grace_ends_at = null,
      renewal_next_retry_at = null,
      renewal_last_attempt_at = null,
      renewal_attempt_count = 0,
      renewal_failure_kind = null,
      renewal_last_error_code = null
  where id = subscription_row.id;

  update public.service_entitlements
  set status = 'active',
      access_expires_at = p_period_end,
      expired_at = null,
      data_retention_until = null,
      deleted_scheduled_at = null
  where subscription_id = subscription_row.id
    and user_id = subscription_row.user_id;

  get diagnostics entitlement_count = row_count;
  if entitlement_count = 0 then
    raise exception 'ENTITLEMENT_NOT_FOUND';
  end if;

  return jsonb_build_object('applied', true, 'alreadyApplied', false);
end
$$;

revoke all on function public.finalize_paid_subscription_renewal(uuid, text, integer, timestamptz, timestamptz, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.finalize_paid_subscription_renewal(uuid, text, integer, timestamptz, timestamptz, text, jsonb)
  to service_role;

comment on function public.finalize_paid_subscription_renewal(uuid, text, integer, timestamptz, timestamptz, text, jsonb) is
  'Atomically records a server-verified paid renewal and restores its service entitlements. Safe to replay with the same payment ID.';

-- Once the service grace has ended, release the old subscription's active-menu
-- uniqueness slot and start the recovery window in the same transaction. This
-- keeps the existing restore checkout able to create its new pending contract.
create or replace function public.start_subscription_payment_issue_retention(
  p_subscription_id uuid,
  p_restriction_started_at timestamptz,
  p_data_retention_until timestamptz
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  subscription_row public.business_subscriptions;
  entitlement_count integer := 0;
  archived_menu_site_count integer := 0;
begin
  if p_data_retention_until <= p_restriction_started_at
    or p_restriction_started_at > now() then
    raise exception 'INVALID_PAYMENT_ISSUE_RETENTION_INPUT';
  end if;

  select * into strict subscription_row
  from public.business_subscriptions
  where id = p_subscription_id
  for update;

  if subscription_row.status = 'expired' then
    return jsonb_build_object(
      'applied', true,
      'alreadyApplied', true,
      'entitlementCount', 0,
      'archivedMenuSiteCount', 0
    );
  end if;

  if subscription_row.status not in ('past_due', 'payment_failed', 'needs_action', 'failed')
    or (
      subscription_row.renewal_grace_ends_at is not null
      and subscription_row.renewal_grace_ends_at is distinct from p_restriction_started_at
    ) then
    raise exception 'PAYMENT_ISSUE_RETENTION_MISMATCH';
  end if;

  update public.service_entitlements
  set status = 'expired',
      expired_at = p_restriction_started_at,
      data_retention_until = p_data_retention_until,
      deleted_scheduled_at = null
  where subscription_id = subscription_row.id
    and user_id = subscription_row.user_id
    and status = 'active';

  get diagnostics entitlement_count = row_count;
  if entitlement_count = 0 then
    raise exception 'ACTIVE_ENTITLEMENT_NOT_FOUND';
  end if;

  update public.menu_sites
  set status = 'archived'
  where status in ('draft', 'published')
    and (
      id = subscription_row.menu_site_id
      or id in (
        select entitlement.menu_site_id
        from public.service_entitlements as entitlement
        where entitlement.subscription_id = subscription_row.id
          and entitlement.user_id = subscription_row.user_id
          and entitlement.menu_site_id is not null
      )
    );

  get diagnostics archived_menu_site_count = row_count;

  update public.business_subscriptions
  set status = 'expired',
      next_billing_at = null,
      renewal_next_retry_at = null,
      cancel_at_period_end = false
  where id = subscription_row.id;

  return jsonb_build_object(
    'applied', true,
    'alreadyApplied', false,
    'entitlementCount', entitlement_count,
    'archivedMenuSiteCount', archived_menu_site_count
  );
end
$$;

revoke all on function public.start_subscription_payment_issue_retention(uuid, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.start_subscription_payment_issue_retention(uuid, timestamptz, timestamptz)
  to service_role;

comment on function public.start_subscription_payment_issue_retention(uuid, timestamptz, timestamptz) is
  'Atomically expires an unresolved renewal, archives its menu sites, and starts the bounded recovery window.';

commit;
