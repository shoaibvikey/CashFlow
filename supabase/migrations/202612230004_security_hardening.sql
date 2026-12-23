-- Limit API roles to the columns CashFlow actually writes.
-- Restrictive policies also protect against accidentally added permissive policies.
do $$
declare t text;
begin
  foreach t in array array['categories','expenses','bills','loans','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select on table public.%I to authenticated', t);
    execute format('drop policy if exists owner_required on public.%I', t);
    execute format('create policy owner_required on public.%I as restrictive for all to authenticated using ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>''is_anonymous''), ''false'') = ''false'') with check ((select auth.uid()) = user_id and coalesce((select auth.jwt()->>''is_anonymous''), ''false'') = ''false'')', t);
    execute format('drop policy if exists owner_access on public.%I', t);
    execute format('create policy owner_access on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists mfa_required on public.%I', t);
    execute format('create policy mfa_required on public.%I as restrictive for all to authenticated using ((select public.fintrack_mfa_satisfied())) with check ((select public.fintrack_mfa_satisfied()))', t);
  end loop;
end $$;

revoke all on function public.fintrack_mfa_satisfied() from public, anon;
grant execute on function public.fintrack_mfa_satisfied() to authenticated;
grant insert (user_id, name, color, archived), update (name, color, archived), delete on public.categories to authenticated;
grant insert (user_id, category_id, amount, date, note), update (category_id, amount, date, note), delete on public.expenses to authenticated;
grant insert (user_id, name, amount, due_day), update (name, amount, due_day), delete on public.bills to authenticated;
grant insert (user_id, name, amount, installments, start_date), update (name, amount, installments, start_date), delete on public.loans to authenticated;
-- PostgREST upsert includes user_id in the update on conflict.
grant insert (user_id, salary, daily_limit, currency, preferences, goals),
  update (user_id, salary, daily_limit, currency, preferences, goals) on public.settings to authenticated;

-- NOT VALID preserves existing records while enforcing checks on new writes.
alter table public.settings
  add constraint settings_preferences_shape check (
    jsonb_typeof(preferences) = 'object' and octet_length(preferences::text) <= 16384
  ) not valid,
  add constraint settings_goals_shape check (
    case when jsonb_typeof(goals) = 'array'
      then jsonb_array_length(goals) <= 100 and octet_length(goals::text) <= 65536
      else false end
  ) not valid;
alter table public.expenses add constraint expenses_finite_amount check (amount <> 'NaN'::numeric) not valid;
alter table public.bills add constraint bills_finite_amount check (amount <> 'NaN'::numeric) not valid;
alter table public.loans
  add constraint loans_finite_amount check (amount <> 'NaN'::numeric) not valid,
  add constraint loans_installment_limit check (installments <= 1200) not valid;
alter table public.settings add constraint settings_finite_amounts
  check (salary <> 'NaN'::numeric and daily_limit <> 'NaN'::numeric) not valid;
