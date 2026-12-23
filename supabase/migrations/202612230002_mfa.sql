-- Require an elevated session for users who have enrolled an authenticator.
create or replace function public.fintrack_mfa_satisfied()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()->>'aal') = 'aal2', false)
    or not exists (
      select 1 from auth.mfa_factors
      where user_id = (select auth.uid()) and status = 'verified'
    );
$$;
revoke all on function public.fintrack_mfa_satisfied() from public, anon;
grant execute on function public.fintrack_mfa_satisfied() to authenticated;
do $$
declare t text;
begin
  foreach t in array array['categories','expenses','bills','loans','settings'] loop
    execute format('drop policy if exists mfa_required on public.%I', t);
    execute format('create policy mfa_required on public.%I as restrictive for all to authenticated using ((select public.fintrack_mfa_satisfied())) with check ((select public.fintrack_mfa_satisfied()))', t);
  end loop;
end $$;
