-- Leagues become their own thing, and a result typed in by hand can carry a high break.
--
-- Every column here is new and either has a default or may be empty, so apps already on the App
-- Store (which neither send nor read them) carry on exactly as before: their leagues read as
-- "3 points a win, best of", their matches have no high break.
begin;

-- ------------------------------------------------------------------ leagues
alter table public.tournaments
  -- How the table awards points: 'match' is 3 a win / 1 a draw; 'frames' is a point per frame won.
  add column if not exists scoring text not null default 'match',
  -- 'best_of' stops once someone has won; 'fixed' plays every frame, so a match can be drawn.
  add column if not exists match_length text not null default 'best_of',
  -- "Winter 2026": a league can be run again as a new season.
  add column if not exists season text,
  -- Match week 1 starts on start_date, and each week after it days_between days later.
  add column if not exists start_date date,
  add column if not exists days_between integer,
  -- Players who are app friends: { "Typed name": "their user id" }.
  add column if not exists participant_ids jsonb not null default '{}'::jsonb;

alter table public.tournaments drop constraint if exists tournaments_scoring_check;
alter table public.tournaments
  add constraint tournaments_scoring_check check (scoring in ('match', 'frames'));
alter table public.tournaments drop constraint if exists tournaments_match_length_check;
alter table public.tournaments
  add constraint tournaments_match_length_check check (match_length in ('best_of', 'fixed'));
alter table public.tournaments drop constraint if exists tournaments_days_between_check;
alter table public.tournaments
  add constraint tournaments_days_between_check check (days_between is null or days_between between 1 and 60);
alter table public.tournaments drop constraint if exists tournaments_season_length_check;
alter table public.tournaments
  add constraint tournaments_season_length_check check (season is null or char_length(season) <= 60);

-- Each player's highest break in a fixture, for the league's breaks list.
alter table public.tournament_fixtures
  add column if not exists high_break_a integer,
  add column if not exists high_break_b integer;

alter table public.tournament_fixtures drop constraint if exists tournament_fixtures_high_break_check;
alter table public.tournament_fixtures
  add constraint tournament_fixtures_high_break_check check (
    (high_break_a is null or high_break_a between 0 and 167)
    and (high_break_b is null or high_break_b between 0 and 167)
  );

-- ------------------------------------------------------------------ results entered by hand
-- The player's own highest break in a match whose frames were not scored live.
alter table public.matches
  add column if not exists highest_break integer;

alter table public.matches drop constraint if exists matches_highest_break_check;
alter table public.matches
  add constraint matches_highest_break_check check (highest_break is null or highest_break between 0 and 167);

commit;
