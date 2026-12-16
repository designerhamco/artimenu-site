-- 직원 메뉴판 추가·권한 변경이 403으로 막히던 문제 (2026-12-16, user: "261203test를 주방직원으로 … 안돼").
-- menu_site_members 의 CHECK 제약이 private.is_valid_menu_site_permission_overrides(jsonb) 를 부르는데,
-- 운영 DB에서 service_role 의 EXECUTE 권한이 빠져 있어 서버(service role)의 insert/update 가 permission denied(42501)로 실패했다.
-- 이 함수는 값만 검사하는 순수 함수라 service_role 에 실행 권한을 다시 준다.
grant execute on function private.is_valid_menu_site_permission_overrides(jsonb) to service_role;
