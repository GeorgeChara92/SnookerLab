-- A league's organiser can set their own points: so many for a win, a draw and a loss, and so many
-- for every frame won (e.g. 2 a win and 1 a frame). 'custom' scoring reads them from these columns;
-- 'match' (3-1-0) and 'frames' (a point a frame) need none of them.
--
-- Safe to run more than once.
begin;

alter table public.tournaments
  add column if not exists points_win smallint,
  add column if not exists points_draw smallint,
  add column if not exists points_loss smallint,
  add column if not exists points_frame smallint;

alter table public.tournaments drop constraint if exists tournaments_scoring_check;
alter table public.tournaments
  add constraint tournaments_scoring_check check (scoring in ('match', 'frames', 'custom'));

alter table public.tournaments drop constraint if exists tournaments_points_check;
alter table public.tournaments
  add constraint tournaments_points_check check (
    (points_win is null or points_win between 0 and 20)
    and (points_draw is null or points_draw between 0 and 20)
    and (points_loss is null or points_loss between 0 and 20)
    and (points_frame is null or points_frame between 0 and 20)
  );

commit;
