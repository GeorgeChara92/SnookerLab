-- Players can follow the leagues and tournaments they are in.
--
-- A league or tournament lists its players by name, and the ones who are on Snookered by user id
-- (participant_ids, from 20261130_0001). Those players can now read it - the table, the fixtures,
-- the frames - but only the organiser can change it. They are told when they are added, and when a
-- result of theirs goes in.
--
-- So nobody can push a league onto a stranger's phone, a player only counts as a member when the
-- organiser knows them: an accepted friend, someone in one of the organiser's coaching groups, or
-- a client who has booked them. Anyone else stays a name in the table.
--
-- Also: a coach on the Coach plan has no monthly limit on leagues and tournaments, as they run them
-- for clients - the same as routines and saved sessions (20261115_0001).
--
-- Safe to run more than once.
begin;

-- ------------------------------------------------------------------ who is in it
alter table public.tournaments add column if not exists member_ids uuid[] not null default '{}';

-- Whether `organiser` knows `player` well enough to put them in a competition.
create or replace function public.knows_player(organiser uuid, player uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester = organiser and f.addressee = player) or (f.requester = player and f.addressee = organiser))
    )
    or exists (
      select 1 from public.coach_group_members m
      join public.coach_groups g on g.id = m.group_id
      where g.coach_id = organiser and m.player_id = player
    )
    or exists (
      select 1 from public.coach_bookings b
      where b.coach_id = organiser and b.player_id = player
    );
$$;
revoke all on function public.knows_player(uuid, uuid) from public, anon, authenticated;

-- member_ids is kept from participant_ids by the database, never written by the app.
create or replace function public.trg_tournament_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The case guards the cast: Postgres does not promise to test the pattern before casting.
  new.member_ids := coalesce((
    select array_agg(distinct c.id)
    from (
      select case
               when e.value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then e.value::uuid
             end as id
      from jsonb_each_text(
        case when jsonb_typeof(new.participant_ids) = 'object' then new.participant_ids else '{}'::jsonb end
      ) as e(key, value)
    ) c
    where c.id is not null
      and c.id <> new.user_id
      and public.knows_player(new.user_id, c.id)
  ), '{}');
  return new;
end;
$$;
revoke all on function public.trg_tournament_members() from public, anon, authenticated;

drop trigger if exists tournament_members on public.tournaments;
create trigger tournament_members
  before insert or update on public.tournaments
  for each row execute function public.trg_tournament_members();

-- Leagues made before today.
update public.tournaments set participant_ids = participant_ids where participant_ids <> '{}'::jsonb;

create index if not exists idx_tournaments_members on public.tournaments using gin (member_ids);

-- ------------------------------------------------------------------ members can read it
drop policy if exists tournaments_members_read on public.tournaments;
create policy tournaments_members_read on public.tournaments
  for select using (auth.uid() = any (member_ids));

drop policy if exists tournament_fixtures_members_read on public.tournament_fixtures;
create policy tournament_fixtures_members_read on public.tournament_fixtures
  for select using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_fixtures.tournament_id and auth.uid() = any (t.member_ids)
    )
  );

drop policy if exists tournament_fixture_frames_members_read on public.tournament_fixture_frames;
create policy tournament_fixture_frames_members_read on public.tournament_fixture_frames
  for select using (
    exists (
      select 1
      from public.tournament_fixtures f
      join public.tournaments t on t.id = f.tournament_id
      where f.id = tournament_fixture_frames.fixture_id and auth.uid() = any (t.member_ids)
    )
  );

-- ------------------------------------------------------------------ telling them
-- Added to a league or tournament: once, when they first appear in it.
create or replace function public.tournaments_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  member uuid;
  kind_name text := case when new.tournament_type = 'league' then 'league' else 'tournament' end;
  title text := new.name || coalesce(' · ' || nullif(trim(new.season), ''), '');
begin
  foreach member in array new.member_ids loop
    if tg_op = 'UPDATE' and member = any (old.member_ids) then continue; end if;
    if public.is_blocked(new.user_id, member) then continue; end if;
    perform public.push_to(member, title,
      public.push_name(new.user_id) || ' added you to their ' || kind_name || '. See the fixtures and the table in Matches.',
      jsonb_build_object('kind', 'competitionAdded', 'tournamentId', new.id, 'type', new.tournament_type));
  end loop;
  return null;
exception when others then
  raise warning 'tournaments_push: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public.tournaments_push() from public, anon, authenticated;
drop trigger if exists tournaments_push on public.tournaments;
create trigger tournaments_push after insert or update of member_ids on public.tournaments
  for each row execute function public.tournaments_push();

-- A result in: the two players in it hear, when they are members.
create or replace function public.tournament_fixtures_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.tournaments;
  player_a uuid;
  player_b uuid;
  line text;
  member uuid;
begin
  if new.status <> 'completed' then return null; end if;
  if old.status = 'completed'
     and old.score_a is not distinct from new.score_a
     and old.score_b is not distinct from new.score_b then
    return null;
  end if;
  select * into t from public.tournaments where id = new.tournament_id;
  if t.id is null or coalesce(array_length(t.member_ids, 1), 0) = 0 then return null; end if;

  -- Only ids that are members can be pushed to, so compare as text rather than cast.
  select m into player_a from unnest(t.member_ids) m where m::text = (t.participant_ids ->> new.participant_a);
  select m into player_b from unnest(t.member_ids) m where m::text = (t.participant_ids ->> new.participant_b);
  line := new.participant_a || ' ' || coalesce(new.score_a, 0) || '–' || coalesce(new.score_b, 0) || ' ' || new.participant_b;

  foreach member in array array_remove(array[player_a, player_b], null) loop
    if public.is_blocked(t.user_id, member) then continue; end if;
    perform public.push_to(member, t.name || coalesce(' · ' || nullif(trim(t.season), ''), ''),
      'Result in: ' || line || '.',
      jsonb_build_object('kind', 'competitionResult', 'tournamentId', t.id, 'type', t.tournament_type));
  end loop;
  return null;
exception when others then
  raise warning 'tournament_fixtures_push: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public.tournament_fixtures_push() from public, anon, authenticated;
drop trigger if exists tournament_fixtures_push on public.tournament_fixtures;
create trigger tournament_fixtures_push after update on public.tournament_fixtures
  for each row execute function public.tournament_fixtures_push();

-- ------------------------------------------------------------------ coaches run them for clients
create or replace function public.trg_enforce_tournaments_limit()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  new.created_at := now();
  if exists (
    select 1 from auth.users
    where id = new.user_id and coalesce((raw_app_meta_data ->> 'coach_subscription_active')::boolean, false)
  ) then
    return new;
  end if;
  perform public.enforce_subscription_limit('tournaments', new.user_id, new.created_at);
  return new;
end;
$$;
revoke execute on function public.trg_enforce_tournaments_limit() from public, anon, authenticated;

commit;
