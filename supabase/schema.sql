create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default 'สมาชิก',
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username is null or username ~ '^[a-zA-Z0-9_]{3,24}$')
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 8)),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  total_amount numeric(12,2) not null check (total_amount > 0),
  billing_day smallint not null check (billing_day between 1 and 31),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  billing_month date not null,
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'pending', 'paid', 'rejected')),
  proof_path text,
  transferred_at date,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (subscription_id, user_id, billing_month)
);

create index if not exists group_members_user_idx on public.group_members(user_id);
create index if not exists subscriptions_group_idx on public.subscriptions(group_id);
create index if not exists payments_group_month_idx on public.payments(group_id, billing_month);

create or replace function public.is_group_member(target_group uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.group_members where group_id = target_group and user_id = auth.uid()) $$;

create or replace function public.is_group_leader(target_group uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.group_members where group_id = target_group and user_id = auth.uid() and role = 'leader') $$;

create or replace function public.create_group(group_name text)
returns public.groups language plpgsql security definer set search_path = public
as $$
declare created public.groups;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  insert into public.groups(name, created_by) values (trim(group_name), auth.uid()) returning * into created;
  insert into public.group_members(group_id, user_id, role) values (created.id, auth.uid(), 'leader');
  return created;
end $$;

create or replace function public.join_group(code text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select id into target from public.groups where invite_code = upper(trim(code));
  if target is null then raise exception 'Invalid group code'; end if;
  insert into public.group_members(group_id, user_id, role) values (target, auth.uid(), 'member') on conflict do nothing;
  return target;
end $$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

create policy "Users see profiles in their groups" on public.profiles for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from public.group_members member_link
    join public.group_members my_link on my_link.group_id = member_link.group_id
    where member_link.user_id = profiles.id and my_link.user_id = auth.uid()
  )
);
create policy "Users can create own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users can update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Members can read groups" on public.groups for select to authenticated using (public.is_group_member(id));
create policy "Leaders can update groups" on public.groups for update to authenticated using (public.is_group_leader(id)) with check (public.is_group_leader(id));
create policy "Members can read memberships" on public.group_members for select to authenticated using (public.is_group_member(group_id));
create policy "Leaders manage memberships" on public.group_members for delete to authenticated using (public.is_group_leader(group_id) and role <> 'leader');
create policy "Members can read subscriptions" on public.subscriptions for select to authenticated using (public.is_group_member(group_id));
create policy "Members can add subscriptions" on public.subscriptions for insert to authenticated with check (public.is_group_member(group_id) and created_by = auth.uid());
create policy "Leaders manage subscriptions" on public.subscriptions for update to authenticated using (public.is_group_leader(group_id)) with check (public.is_group_leader(group_id));
create policy "Leaders delete subscriptions" on public.subscriptions for delete to authenticated using (public.is_group_leader(group_id));
create policy "Members can read group payments" on public.payments for select to authenticated using (public.is_group_member(group_id));
create policy "Users submit own payment proof" on public.payments for insert to authenticated with check (public.is_group_member(group_id) and user_id = auth.uid() and status = 'pending');
create policy "Users can remove own pending proof" on public.payments for delete to authenticated using (user_id = auth.uid() and status in ('pending','rejected'));
create policy "Leaders review payments" on public.payments for update to authenticated using (public.is_group_leader(group_id)) with check (public.is_group_leader(group_id));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

create policy "Group members can view proof files" on storage.objects for select to authenticated
using (bucket_id = 'payment-proofs' and public.is_group_member(((storage.foldername(name))[1])::uuid));
create policy "Members upload own proof files" on storage.objects for insert to authenticated
with check (bucket_id = 'payment-proofs' and public.is_group_member(((storage.foldername(name))[1])::uuid) and (storage.foldername(name))[2] = auth.uid()::text);
create policy "Users can replace own proof files" on storage.objects for update to authenticated
using (bucket_id = 'payment-proofs' and (storage.foldername(name))[2] = auth.uid()::text)
with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[2] = auth.uid()::text);

-- Explicit Data API grants: authenticated users still pass through the RLS policies above.
grant select, insert, update on public.profiles to authenticated;
grant select, update on public.groups to authenticated;
grant select, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.subscriptions to authenticated;
grant select, insert, update, delete on public.payments to authenticated;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_leader(uuid) to authenticated;
