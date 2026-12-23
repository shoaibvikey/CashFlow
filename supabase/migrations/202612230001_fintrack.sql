-- FinTrack data belongs to the signed-in user.
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  color text not null default '#7561df' check (color ~ '^#[0-9a-fA-F]{6}$'),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);
create unique index if not exists categories_active_name_idx
  on public.categories (user_id, lower(trim(name))) where not archived;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  date date not null,
  note text not null default '' check (char_length(note) <= 240),
  created_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.categories(user_id, id)
);
create index if not exists expenses_user_date_idx on public.expenses(user_id, date desc);
create index if not exists expenses_category_idx on public.expenses(user_id, category_id);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0),
  installments integer not null check (installments > 0),
  start_date date not null,
  created_at timestamptz not null default now()
);
create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  salary numeric(14,2) not null default 0 check (salary >= 0),
  daily_limit numeric(14,2) not null default 0 check (daily_limit >= 0),
  currency text not null default 'INR' check (currency in ('INR','USD','EUR','GBP','AED'))
);

alter table public.categories enable row level security;
alter table public.expenses enable row level security;
alter table public.bills enable row level security;
alter table public.loans enable row level security;
alter table public.settings enable row level security;

-- Explicit grants keep these tables private to authenticated users.
revoke all on public.categories, public.expenses, public.bills, public.loans, public.settings from anon;
grant select, insert, update, delete on public.categories, public.expenses, public.bills, public.loans, public.settings to authenticated;

do $$
declare t text;
begin
  foreach t in array array['categories','expenses','bills','loans','settings'] loop
    execute format('drop policy if exists owner_access on public.%I', t);
    execute format('create policy owner_access on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

create index if not exists bills_user_idx on public.bills(user_id);
create index if not exists loans_user_idx on public.loans(user_id);
