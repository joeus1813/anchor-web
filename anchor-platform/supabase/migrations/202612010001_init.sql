-- ANCHOR first-party pilot schema. Execute in a new Supabase project.
-- Sensitive ownership/location information is private to authenticated owners.
create extension if not exists pgcrypto;

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  type text not null default 'Electric scooter' check (type in ('Electric scooter','Bicycle','E-bike','Other')),
  make text not null default '' check (char_length(make) <= 80),
  model text not null default '' check (char_length(model) <= 80),
  serial_number text not null default '' check (char_length(serial_number) <= 100),
  color text not null default '' check (char_length(color) <= 60),
  registration_status text not null default 'Not verified' check (registration_status in ('Not verified','Not registered','Registered (self-reported)')),
  findmy_enabled boolean not null default false,
  findmy_link text not null default '' check (char_length(findmy_link) <= 700),
  armed boolean not null default false,
  stolen boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(id,user_id)
);
create index if not exists devices_user_id_idx on public.devices(user_id);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  event_type text not null check (event_type in ('armed','disarmed','motion','manual','test','heartbeat')),
  title text not null check (char_length(title) between 1 and 120),
  details text not null default '' check (char_length(details) <= 1000),
  source text not null check (source in ('manual','demo','hardware','system')),
  created_at timestamptz not null default now(),
  constraint events_device_owner_fk foreign key(device_id,user_id) references public.devices(id,user_id) on delete cascade
);
create index if not exists events_owner_time_idx on public.events(user_id,created_at desc);
create index if not exists events_device_time_idx on public.events(device_id,created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  incident_at timestamptz not null,
  location_note text not null default '' check(char_length(location_note)<=250),
  description text not null default '' check(char_length(description)<=3000),
  findmy_link text not null default '' check(char_length(findmy_link)<=700),
  status text not null default 'draft' check (status in ('draft','archived')),
  created_at timestamptz not null default now(),
  constraint reports_device_owner_fk foreign key(device_id,user_id) references public.devices(id,user_id) on delete cascade
);
create index if not exists reports_user_idx on public.reports(user_id,created_at desc);

create table if not exists public.pilot_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  scenario text not null check (scenario in ('website','security','findmy','hardware','general')),
  comments text not null default '' check (char_length(comments)<=2000),
  created_at timestamptz not null default now()
);
create index if not exists pilot_feedback_user_idx on public.pilot_feedback(user_id,created_at desc);

-- NO RLS access for these two operational tables: service role only.
create table if not exists public.device_credentials (
  device_id uuid primary key references public.devices(id) on delete cascade,
  token_sha256 text not null check (char_length(token_sha256)=64),
  created_at timestamptz not null default now()
);
create table if not exists public.push_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_test_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at=now();return new;end $$;
drop trigger if exists devices_updated_at on public.devices;
create trigger devices_updated_at before update on public.devices for each row execute function public.set_updated_at();

alter table public.devices enable row level security;
alter table public.events enable row level security;
alter table public.reports enable row level security;
alter table public.pilot_feedback enable row level security;
alter table public.device_credentials enable row level security;
alter table public.push_rate_limits enable row level security;

-- Separate operations avoid unnecessarily permissive UPDATE or DELETE rules.
create policy "owner reads devices" on public.devices for select to authenticated using ((select auth.uid())=user_id);
create policy "owner adds devices" on public.devices for insert to authenticated with check ((select auth.uid())=user_id);
create policy "owner edits devices" on public.devices for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "owner removes devices" on public.devices for delete to authenticated using ((select auth.uid())=user_id);

create policy "owner reads events" on public.events for select to authenticated using ((select auth.uid())=user_id);
-- A user may record a manual or simulated event, but CANNOT forge a verified hardware event.
create policy "owner adds nonhardware events" on public.events for insert to authenticated
with check ((select auth.uid())=user_id and source in ('manual','demo') and exists
 (select 1 from public.devices d where d.id=device_id and d.user_id=(select auth.uid())));

create policy "owner reads reports" on public.reports for select to authenticated using ((select auth.uid())=user_id);
create policy "owner adds reports" on public.reports for insert to authenticated
with check ((select auth.uid())=user_id and exists
 (select 1 from public.devices d where d.id=device_id and d.user_id=(select auth.uid())));
create policy "owner edits reports" on public.reports for update to authenticated using ((select auth.uid())=user_id)
with check ((select auth.uid())=user_id and exists
 (select 1 from public.devices d where d.id=device_id and d.user_id=(select auth.uid())));

create policy "owner reads feedback" on public.pilot_feedback for select to authenticated using ((select auth.uid())=user_id);
create policy "owner writes feedback" on public.pilot_feedback for insert to authenticated with check ((select auth.uid())=user_id);

revoke all on public.device_credentials from anon, authenticated;
revoke all on public.push_rate_limits from anon, authenticated;
revoke all on public.devices,public.events,public.reports,public.pilot_feedback from anon;
grant select,insert,update,delete on public.devices to authenticated;
grant select,insert on public.events to authenticated;
grant select,insert,update on public.reports to authenticated;
grant select,insert on public.pilot_feedback to authenticated;

-- Enables live updates of new security records. Browser subscription still respects RLS.
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='events') then
   alter publication supabase_realtime add table public.events;
 end if;
end $$;
