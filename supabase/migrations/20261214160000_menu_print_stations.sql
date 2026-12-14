-- 2026-12-14: 자동 인쇄 기기 (주문이 접수되면 자동 인쇄). 자동 인쇄를 켠 기기의 매장 운영 화면이 15초마다
-- 마지막 확인 시각을 남기고, 대시보드는 그 시각이 오래되면 "주방 프린터 화면이 꺼져 있어요"를 띄운다.
-- 쓰기·읽기는 서버(service role)만. 이 프로젝트는 새 표에 권한이 자동으로 붙지 않아 직접 준다.
create table public.menu_print_stations (
  menu_site_id uuid not null references public.menu_sites(id) on delete cascade,
  device_id text not null check (device_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (menu_site_id, device_id)
);

alter table public.menu_print_stations enable row level security;

revoke all on public.menu_print_stations from anon, authenticated;
grant select, insert, update, delete on public.menu_print_stations to service_role;
