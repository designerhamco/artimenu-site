-- 구매 신청 보관과 대표자 확인 (2027-01-01).
-- 서류로 대표자를 확인하는 동안 신청 내용과 메뉴판 주소를 맡아 둔다. 모두 서버(service role)만 읽고 쓴다.
-- 서류 파일은 비공개 버킷 business-documents 에 두고, 화면에는 짧은 서명 주소로만 보여 준다.

-- 1) 사업자 정보: 대표자를 어떻게 확인했는지
alter table public.business_profiles
  add column if not exists representative_check_method text,
  add column if not exists representative_checked_at timestamptz;

alter table public.business_profiles
  add constraint business_profiles_representative_check_check check (
    (representative_check_method is null and representative_checked_at is null)
    or (representative_check_method in ('phone', 'document') and representative_checked_at is not null)
  );

-- 사업자번호나 대표자가 바뀌면 앞서 한 대표자 확인은 쓰지 않는다.
create or replace function private.reset_representative_check()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.business_registration_number is distinct from old.business_registration_number
      or new.representative_name is distinct from old.representative_name)
     and new.representative_checked_at is not distinct from old.representative_checked_at then
    new.representative_check_method := null;
    new.representative_checked_at := null;
  end if;
  return new;
end;
$$;
revoke all on function private.reset_representative_check() from public, anon, authenticated;

create trigger reset_representative_check
before update on public.business_profiles
for each row execute function private.reset_representative_check();

-- 2) 무료 체험을 쓴 사업자번호
alter table public.business_subscriptions
  add column if not exists trial_business_number text
  constraint business_subscriptions_trial_business_number_check
    check (trial_business_number is null or trial_business_number ~ '^[0-9]{10}$');

update public.business_subscriptions s
set trial_business_number = p.business_registration_number
from public.business_profiles p
where p.id = s.business_profile_id
  and s.trial_started_at is not null
  and s.trial_business_number is null;

create index if not exists business_subscriptions_trial_business_number_idx
  on public.business_subscriptions (trial_business_number)
  where trial_business_number is not null;

-- 3) 구매 신청
create table public.business_purchase_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_profile_id uuid not null references public.business_profiles(id) on delete cascade,
  business_registration_number text not null check (business_registration_number ~ '^[0-9]{10}$'),
  representative_name text not null check (char_length(representative_name) between 1 and 30),
  status text not null default 'reviewing'
    check (status in ('reviewing', 'rejected', 'approved', 'completed', 'cancelled', 'expired')),
  slug text not null check (char_length(slug) between 3 and 100),
  order_payload jsonb not null
    check (jsonb_typeof(order_payload) = 'object' and pg_column_size(order_payload) <= 32768),
  consent_snapshot jsonb,
  applicant_relation text not null
    check (applicant_relation in ('employee', 'family', 'co_representative', 'corporate_staff', 'self')),
  applicant_name text check (char_length(applicant_name) between 1 and 30),
  applicant_birth_date date,
  documents jsonb not null default '[]'::jsonb
    check (jsonb_typeof(documents) = 'array' and jsonb_array_length(documents) <= 3),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  reject_reason text check (char_length(reject_reason) between 1 and 200),
  approved_until timestamptz,
  reminder_sent_at timestamptz,
  menu_site_id uuid references public.menu_sites(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_purchase_applications_rejected_check check (status <> 'rejected' or reject_reason is not null),
  constraint business_purchase_applications_approved_check check (status <> 'approved' or approved_until is not null)
);

-- 한 사람에 열린 신청은 하나, 맡아 둔 주소도 하나
create unique index business_purchase_applications_open_user_key
  on public.business_purchase_applications (user_id)
  where status in ('reviewing', 'rejected', 'approved');
create unique index business_purchase_applications_open_slug_key
  on public.business_purchase_applications (slug)
  where status in ('reviewing', 'rejected', 'approved');
create index business_purchase_applications_status_idx
  on public.business_purchase_applications (status, submitted_at);
create index business_purchase_applications_profile_idx
  on public.business_purchase_applications (business_profile_id);

alter table public.business_purchase_applications enable row level security;
revoke all on public.business_purchase_applications from public, anon, authenticated, service_role;
grant select, insert, update on public.business_purchase_applications to service_role;

-- 4) 승인 · 반려: 신청과 사업자 정보를 한 번에 바꾼다
create or replace function public.review_business_purchase_application(
  p_application_id uuid,
  p_reviewer_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns public.business_purchase_applications
language plpgsql
security invoker
set search_path = ''
as $$
declare
  a public.business_purchase_applications;
begin
  if p_approve is null then
    raise exception 'APPLICATION_DECISION_REQUIRED';
  end if;
  if not exists (select 1 from public.admin_users where user_id = p_reviewer_id) then
    raise exception 'APPLICATION_ADMIN_REQUIRED';
  end if;

  select * into a from public.business_purchase_applications where id = p_application_id for update;
  if not found then
    raise exception 'APPLICATION_NOT_FOUND';
  end if;
  if a.status <> 'reviewing' then
    raise exception 'APPLICATION_NOT_REVIEWING';
  end if;

  if p_approve then
    update public.business_profiles
    set representative_check_method = 'document', representative_checked_at = now()
    where id = a.business_profile_id
      and user_id = a.user_id
      and business_registration_number = a.business_registration_number
      and representative_name = a.representative_name;
    if not found then
      raise exception 'APPLICATION_BUSINESS_CHANGED';
    end if;
  elsif nullif(btrim(p_reason), '') is null then
    raise exception 'APPLICATION_REASON_REQUIRED';
  end if;

  update public.business_purchase_applications
  set status = case when p_approve then 'approved' else 'rejected' end,
      reject_reason = case when p_approve then null else btrim(p_reason) end,
      approved_until = case when p_approve then now() + interval '30 days' else null end,
      reviewed_at = now(),
      reviewed_by = p_reviewer_id,
      updated_at = now()
  where id = a.id
  returning * into a;
  return a;
end;
$$;
revoke all on function public.review_business_purchase_application(uuid, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.review_business_purchase_application(uuid, uuid, boolean, text) to service_role;

-- 5) 서류 파일: 비공개, 10MB, 사진과 PDF
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-documents', 'business-documents', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
