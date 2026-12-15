-- 1:1 문의 사진 첨부 (2026-12-14).
-- 사진은 비공개 버킷 inquiry-attachments 의 {user_id}/{uuid}.webp 에 서버(service role)만 올리고,
-- 화면에는 서버가 만든 1시간짜리 서명 주소로만 보여 준다. 그래서 버킷에는 클라이언트용 정책을 두지 않는다.
-- inquiries.attachments: [{ path, name, size, width, height }] 최대 3개.

alter table public.inquiries
  add column if not exists attachments jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.inquiries'::regclass
      and conname = 'inquiries_attachments_check'
  ) then
    alter table public.inquiries
      add constraint inquiries_attachments_check
      check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 3);
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inquiry-attachments', 'inquiry-attachments', false, 3145728, array['image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
