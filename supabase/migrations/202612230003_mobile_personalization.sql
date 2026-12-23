-- Personal settings and goals remain protected by the existing settings RLS policies.
alter table public.settings
  add column if not exists preferences jsonb not null default '{}'::jsonb,
  add column if not exists goals jsonb not null default '[]'::jsonb;
alter table public.bills
  add column if not exists due_day integer check (due_day between 1 and 31);
