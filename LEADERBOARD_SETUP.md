# Switching on the online leaderboard

The game already has everything for a worldwide leaderboard: unique driver names, a daily challenge board and a top racers board. It needs a free database to store everyone's scores. This uses **Supabase** (free plan).

## 1. Create the project (about 5 minutes)

1. Go to supabase.com and sign in with GitHub.
2. Click **New project**. Name it `endless-horizon`, set any database password (save it somewhere) and pick the region closest to you. Then click **Create**.
3. When it's ready, open **SQL Editor → New query**, paste everything in the box below and click **Run**.

```sql
-- Drivers: one row per driver name. Names are unique (case-insensitive).
create table if not exists players (
  id uuid primary key,
  name text not null check (char_length(name) between 3 and 16 and name ~ '^[A-Za-z0-9_ ]+$'),
  created_at timestamptz not null default now()
);
create unique index if not exists players_name_unique on players (lower(name));

-- Scores: every finished run.
create table if not exists scores (
  id bigint generated always as identity primary key,
  player_id uuid not null references players(id),
  mode text not null check (mode in ('daily','endless')),
  day text check (day is null or day ~ '^\d{4}-\d{2}-\d{2}$'),
  score integer not null check (score between 0 and 5000000),
  km real not null check (km between 0 and 500),
  car text check (char_length(car) <= 24),
  diff text check (char_length(diff) <= 12),
  cleared boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists scores_daily on scores (mode, day);

-- Anyone may read, join and submit. Nobody may edit or delete through the API.
alter table players enable row level security;
alter table scores enable row level security;
create policy "read players" on players for select using (true);
create policy "join" on players for insert with check (true);
create policy "read scores" on scores for select using (true);
create policy "submit" on scores for insert with check (true);

-- Best run per driver per day (daily challenge board).
create or replace view daily_best as
  select distinct on (s.player_id, s.day) s.day, p.name, s.km, s.score, s.car, s.cleared
  from scores s join players p on p.id = s.player_id
  where s.mode = 'daily'
  order by s.player_id, s.day, s.km desc, s.score desc;

-- Best endless-mode run per driver (top racers board).
create or replace view endless_best as
  select distinct on (s.player_id) p.name, s.score, s.km, s.car, s.diff
  from scores s join players p on p.id = s.player_id
  where s.mode = 'endless'
  order by s.player_id, s.score desc;

grant select on daily_best, endless_best to anon;

-- Newer Supabase projects do not grant table access automatically.
grant select, insert on public.players to anon;
grant select, insert on public.scores to anon;
grant usage on all sequences in schema public to anon;
```

4. Go to **Project Settings → API** (or **Connect**) and copy two values:
   - **Project URL**, which looks like `https://abcdefgh.supabase.co`
   - the **publishable** key (`sb_publishable_...`), or on older projects the **anon / public** key (`eyJ...`). Both work

   The anon key is designed to be public, because it ships inside every web game that uses Supabase. **Never** share the `service_role` key.

## 2. Connect the game

In `src/game.html`, find this line:

```js
const LB={url:'',key:''};   // already filled in for this project
```

Put your two values in, then run `./build.sh` and push. (Or just send the two values to Claude and it will do it.)

## Notes

- Scores are submitted when a run ends. The daily board ranks by distance, then score.
- Changing your name creates a new driver. Old scores stay under the old name.
- Because the game runs in the browser, a determined player could submit a fake score. The database rejects impossible values, and you can delete bad rows in Supabase's **Table Editor**.
