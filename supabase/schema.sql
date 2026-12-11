-- Planner konten Gowesementara. Jalankan sekali di Supabase: SQL Editor -> New query -> Run.

-- only the e-mail addresses listed here may read or change anything
create table public.members (
  email text primary key check (email = lower(email)),
  name  text not null
);

create table public.content (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 150),
  platform     text not null check (platform in ('instagram', 'tiktok', 'youtube')),
  format       text not null check (format in ('feed', 'story', 'reels', 'video', 'carousel')),
  status       text not null default 'ide' check (status in ('ide', 'draft', 'review', 'terjadwal', 'tayang')),
  publish_date date not null,
  caption      text not null default '' check (char_length(caption) <= 5000),
  asset_url    text not null default '' check (asset_url = '' or asset_url ~* '^https?://'),
  owner_email  text references public.members (email) on update cascade on delete set null,
  updated_at   timestamptz not null default now()
);
create index content_publish_date on public.content (publish_date);

create function public.is_member() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.members where email = lower(auth.jwt() ->> 'email')) $$;

create function public.touch_updated_at() returns trigger
  language plpgsql set search_path = ''
  as $$ begin new.updated_at = now(); return new; end $$;
create trigger content_touch before update on public.content
  for each row execute function public.touch_updated_at();

alter table public.members enable row level security;
alter table public.content enable row level security;

create policy "members can see the team" on public.members
  for select to authenticated using (public.is_member());
create policy "members manage content" on public.content
  for all to authenticated using (public.is_member()) with check (public.is_member());

grant select on public.members to authenticated;
grant select, insert, update, delete on public.content to authenticated;

-- Tambahkan anggota tim (ganti contoh ini, e-mail huruf kecil):
-- insert into public.members (email, name) values ('nama@contoh.com', 'Nama');
