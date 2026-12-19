-- =====================================================================
-- CODEX — Supabase schema
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Safe to run once on a fresh project.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- members & roles ----------
create table if not exists public.members (
  user_id uuid primary key references auth.users on delete cascade,
  email text,
  role text not null default 'reader' check (role in ('owner','editor','reader')),
  groups text[] not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id = auth.uid() and role in ('owner','editor'));
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id = auth.uid() and role = 'owner');
$$;

create or replace function public.my_groups() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce((select groups from members where user_id = auth.uid()), '{}');
$$;

-- visibility: 'public' = anyone, 'group' = listed groups (+ editors), 'secret' = editors only
create or replace function public.can_see(vis text, g text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select vis = 'public' or public.is_editor() or (vis = 'group' and coalesce(g,'{}') && public.my_groups());
$$;

-- first signed-in person to call this becomes the owner
create or replace function public.claim_owner() returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'signed_out'; end if;
  if exists (select 1 from members where role = 'owner') then
    return case when public.is_owner() then 'owner' else 'taken' end;
  end if;
  insert into members (user_id, email, role) values (auth.uid(), auth.jwt() ->> 'email', 'owner')
  on conflict (user_id) do update set role = 'owner';
  return 'owner';
end $$;

-- owner adds someone who has already created an account on the site
create or replace function public.add_member(p_email text, p_role text, p_groups text[]) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_owner() then raise exception 'Only the owner can add members'; end if;
  if p_role not in ('editor','reader') then raise exception 'Role must be editor or reader'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return 'no_account'; end if;
  insert into members (user_id, email, role, groups) values (uid, lower(trim(p_email)), p_role, coalesce(p_groups,'{}'))
  on conflict (user_id) do update set role = excluded.role, groups = excluded.groups
  where members.role <> 'owner';
  return 'ok';
end $$;

alter table public.members enable row level security;
create policy members_read on public.members for select using (user_id = auth.uid() or public.is_editor());
create policy members_update on public.members for update using (public.is_owner() and role <> 'owner');
create policy members_delete on public.members for delete using (public.is_owner() and role <> 'owner');

-- ---------- content ----------
create table if not exists public.worlds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  blurb text,
  color text,
  calendar jsonb not null default '{}',
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds on delete cascade,
  kind text not null default 'other',
  title text not null,
  summary text,
  body text,
  fields jsonb not null default '{}',
  tags text[] not null default '{}',
  category text,
  parent_id uuid references public.entries on delete set null,
  img text,
  rev int,
  status text not null default 'done' check (status in ('done','draft','stub')),
  todo_note text,
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds on delete cascade,
  title text not null,
  ch int,
  seq int,
  date jsonb,               -- {"y":312,"m":4,"d":9} in the world's calendar
  when_text text,
  kind text,
  importance int not null default 2,
  body text,
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rels (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds on delete cascade,
  a uuid not null references public.entries on delete cascade,
  b uuid not null references public.entries on delete cascade,
  kind text not null default 'ally',
  label text,
  from_ch int,
  to_ch int,
  notes text,
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.arcs (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds on delete cascade,
  entry_id uuid not null references public.entries on delete cascade,
  ch int,
  title text not null,
  note text,
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maps (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds on delete cascade,
  title text not null,
  img text,
  parent_id uuid references public.maps on delete set null,
  layers text[] not null default '{}',
  rev int,
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.worlds on delete cascade,
  map_id uuid not null references public.maps on delete cascade,
  x real not null,
  y real not null,
  label text,
  entry_id uuid references public.entries on delete set null,
  submap_id uuid references public.maps on delete set null,
  layer text,
  visibility text not null default 'public' check (visibility in ('public','group','secret')),
  groups text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- world must be visible too
create or replace function public.world_visible(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from worlds where id = w and public.can_see(visibility, groups));
$$;

do $$
declare t text;
begin
  foreach t in array array['entries','events','rels','arcs','maps','pins'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select using (public.can_see(visibility, groups) and public.world_visible(world_id))', t||'_read', t);
    execute format('create policy %I on public.%I for insert with check (public.is_editor())', t||'_ins', t);
    execute format('create policy %I on public.%I for update using (public.is_editor())', t||'_upd', t);
    execute format('create policy %I on public.%I for delete using (public.is_editor())', t||'_del', t);
  end loop;
end $$;

alter table public.worlds enable row level security;
create policy worlds_read on public.worlds for select using (public.can_see(visibility, groups));
create policy worlds_ins on public.worlds for insert with check (public.is_editor());
create policy worlds_upd on public.worlds for update using (public.is_editor());
create policy worlds_del on public.worlds for delete using (public.is_owner());

-- ---------- image storage ----------
insert into storage.buckets (id, name, public) values ('codex', 'codex', true)
on conflict (id) do nothing;

create policy codex_img_read on storage.objects for select using (bucket_id = 'codex');
create policy codex_img_ins on storage.objects for insert to authenticated with check (bucket_id = 'codex' and public.is_editor());
create policy codex_img_upd on storage.objects for update to authenticated using (bucket_id = 'codex' and public.is_editor());
create policy codex_img_del on storage.objects for delete to authenticated using (bucket_id = 'codex' and public.is_editor());

-- ---------- API access (row-level security above still decides every row) ----------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;
