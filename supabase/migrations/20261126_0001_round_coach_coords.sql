-- Coach locations are public, and the GPS fix behind them is wherever the coach was standing when
-- they tapped "Use my location" - often their home. Keep two decimal places (about a kilometre):
-- plenty for "12 km away" and sorting by distance, too coarse to find a front door.
--
-- The app rounds before saving (roundCoachCoords), but this also covers older app versions, the
-- approve-coach-application function and anything typed into the dashboard.
-- These triggers only touch the coordinates; the profiles freeze triggers are left as they are.
begin;

create or replace function public.trg_round_coach_coords() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_table_name = 'profiles' then
    if new.coach_lat is not null then new.coach_lat := round(new.coach_lat::numeric, 2)::double precision; end if;
    if new.coach_lng is not null then new.coach_lng := round(new.coach_lng::numeric, 2)::double precision; end if;
  else
    if new.lat is not null then new.lat := round(new.lat::numeric, 2)::double precision; end if;
    if new.lng is not null then new.lng := round(new.lng::numeric, 2)::double precision; end if;
  end if;
  return new;
end;
$$;

drop trigger if exists round_coach_coords on public.profiles;
create trigger round_coach_coords
  before insert or update of coach_lat, coach_lng on public.profiles
  for each row execute function public.trg_round_coach_coords();

drop trigger if exists round_coach_coords on public.coach_applications;
create trigger round_coach_coords
  before insert or update of lat, lng on public.coach_applications
  for each row execute function public.trg_round_coach_coords();

-- Existing rows. Touching only rows that are not already rounded.
update public.profiles
   set coach_lat = coach_lat, coach_lng = coach_lng
 where (coach_lat is not null and coach_lat <> round(coach_lat::numeric, 2)::double precision)
    or (coach_lng is not null and coach_lng <> round(coach_lng::numeric, 2)::double precision);

update public.coach_applications
   set lat = lat, lng = lng
 where (lat is not null and lat <> round(lat::numeric, 2)::double precision)
    or (lng is not null and lng <> round(lng::numeric, 2)::double precision);

commit;
