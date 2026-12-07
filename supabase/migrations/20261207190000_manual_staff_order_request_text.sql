begin;

-- Store-operations renewal C (2026-12-07): 주문 받기 takes one whole-order 요청사항 (1-300 characters, the same rule
-- as a customer order). The checks live in private.write_postpay_order, which already validates p_request_text;
-- the old submit_manual_staff_order stays for code that has not moved yet.

create function public.submit_manual_staff_order_v2(
  p_menu_site_id uuid, p_table_id uuid, p_actor_user_id uuid, p_client_request_id uuid,
  p_lines jsonb, p_notification_phone text, p_expected_total integer, p_request_text text
) returns table(order_id uuid, order_number bigint, order_status text, payment_status text, total_amount integer, is_duplicate boolean)
language sql security invoker set search_path = '' as $$
  select * from private.write_postpay_order(
    p_menu_site_id, null, p_client_request_id, p_request_text, p_lines,
    p_table_id, p_actor_user_id, p_notification_phone, p_expected_total
  );
$$;

revoke all on function public.submit_manual_staff_order_v2(uuid, uuid, uuid, uuid, jsonb, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.submit_manual_staff_order_v2(uuid, uuid, uuid, uuid, jsonb, text, integer, text)
  to service_role;

notify pgrst, 'reload schema';
commit;
