-- A coach can be kept out of Find a Coach and the suggested coaches, while keeping coach mode: for
-- an account testing coach mode, or a coach who only takes their existing clients. Every coach is
-- listed unless this is turned off (from the SQL editor for now).
--
-- Safe to run more than once.
alter table public.profiles add column if not exists coach_listed boolean not null default true;
