-- Moonii: user-initiated account and data deletion (B8).
-- Additive only: creates one function and one RLS policy. It does not
-- change or remove existing data. Run once in the Supabase SQL editor (or
-- via `supabase db push`) BEFORE enabling the in-app "Delete my account"
-- button in production. Requires owner approval.
--
-- Why a SECURITY DEFINER function: deleting a row in auth.users needs
-- elevated rights that must never ship to the client (no service-role key
-- in the app). The function only ever deletes the caller's own user
-- (auth.uid()), and user_onboarding rows go with it via ON DELETE CASCADE.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from public.user_onboarding where user_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
revoke all on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

-- Allow a signed-in user to delete only their own profile row directly.
grant delete on table public.user_onboarding to authenticated;
drop policy if exists "Users can delete their own onboarding" on public.user_onboarding;
create policy "Users can delete their own onboarding"
  on public.user_onboarding
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Verification (run as the user via the API, not as postgres):
--   select public.delete_my_account();  -- then sign-in must fail and
--   select count(*) from public.user_onboarding where user_id = '<uid>'; -- 0
