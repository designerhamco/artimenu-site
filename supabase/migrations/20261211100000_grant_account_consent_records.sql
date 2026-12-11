-- 2026-12-11: 동의 기록 표에 빠진 권한. 이 프로젝트는 새 표에 service_role · authenticated 읽기/쓰기 권한이
-- 자동으로 붙지 않아서, 서버(service role)의 동의 저장이 권한 오류로 실패했다 (동의 화면에서 "저장하지 못했어요").
-- 쓰기는 서버만, 본인은 RLS 정책대로 자기 기록만 읽는다.
grant select, insert on public.account_consent_records to service_role;
grant select on public.account_consent_records to authenticated;
