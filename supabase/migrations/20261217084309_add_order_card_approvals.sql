-- 2026-12-17: 카드 승인번호 저장. 아티메뉴 앱이 결제 앱(VAN)으로 받은 카드 승인을 주문에 남겨,
-- 다른 기기에서 '환불 후 취소'할 때도 결제 앱으로 승인을 취소할 수 있게 한다 (docs/android-app.md).
-- 한 승인이 여러 주문을 함께 결제했으면 같은 승인번호가 주문마다 남고, card_approval_amount는 승인 전체 금액이다.
-- 쓰기·읽기는 서버(service role)만: 표 권한(select, insert, update to service_role)이 새 칸에도 그대로 적용된다.
alter table public.menu_customer_orders
  add column card_approval_no text
    check (card_approval_no is null or card_approval_no ~ '^[A-Za-z0-9]{1,20}$'),
  add column card_approval_date date,
  add column card_approval_amount integer
    check (card_approval_amount is null or card_approval_amount > 0),
  add constraint menu_customer_orders_card_approval_shape check (
    (card_approval_no is null and card_approval_date is null and card_approval_amount is null)
    or (card_approval_no is not null and payment_method = 'manual_card')
  );
