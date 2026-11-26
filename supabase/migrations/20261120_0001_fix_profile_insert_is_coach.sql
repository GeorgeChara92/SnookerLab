-- New players could not create a community profile ("Check your connection and try again").
--
-- 20261106_0002_admin_player_tools rewrote trg_freeze_is_coach to add the admin bypass, but dropped
-- the INSERT branch that 20261016_0001 had added. On an insert there is no old row, so
-- `new.is_coach := old.is_coach` set is_coach to null and the not-null constraint rejected every
-- new profiles row (error 23502). Anyone who signed up after 2026-11-06 was affected.
--
-- This puts the INSERT branch back and keeps the admin bypass for updates.
begin;

create or replace function public.trg_freeze_is_coach()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    -- A new profile is never a coach: coach status is only granted by an admin approving an application.
    if auth.role() = 'authenticated' then
      new.is_coach := false;
    end if;
    return new;
  end if;
  if auth.role() = 'authenticated' and coalesce(current_setting('snookered.admin_action', true), '') <> 'on' then
    new.is_coach := old.is_coach;
  end if;
  return new;
end;
$$;

commit;
