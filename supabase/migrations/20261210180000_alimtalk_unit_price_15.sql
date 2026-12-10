-- 알림톡 성공 1건 단가 12원 → 15원 (2026-12-07 요금 확정, 부가세 포함).
-- 충전(topup_enabled)·차감(metering_enabled)은 아직 꺼져 있어 잔액·예약에는 영향이 없다.
update public.alimtalk_billing_policy
set unit_price = 15
where id is true;
