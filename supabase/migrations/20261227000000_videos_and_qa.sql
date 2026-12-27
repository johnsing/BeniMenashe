-- N-MENASHE — Videos and Q&A schema
--
-- Apply in the Supabase SQL Editor or with `supabase db push`.
--
-- Access model:
--   * Visitors (anon and authenticated) can read videos, questions and answers.
--   * Visitors can add videos, ask questions and post answers.
--   * Votes, view counts and answer counts are changed only through the
--     functions below, so clients cannot forge counters or read voter keys.
--   * Updating and deleting rows is reserved for the service role (or future
--     admin policies). RLS is enabled on every table.
--
-- The schema is a clean slate for the current app. If the older admin-dashboard
-- versions of `videos` or `qa_questions` exist, they are dropped first.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Remove legacy incompatible tables from earlier database iterations
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.videos') is not null
    and not exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'videos'
        and column_name = 'youtube_id'
    )
  then
    drop table public.videos cascade;
  end if;

  if to_regclass('public.qa_questions') is not null
    and not exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'qa_questions'
        and column_name = 'body'
    )
  then
    drop table public.qa_questions cascade;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Videos
-- ---------------------------------------------------------------------------

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null,
  title text not null,
  speaker text not null default '',
  description text not null default '',
  tags text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint videos_youtube_id_key unique (youtube_id),
  constraint videos_youtube_id_format
    check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  constraint videos_title_length
    check (char_length(btrim(title)) between 1 and 120),
  constraint videos_speaker_length
    check (char_length(btrim(speaker)) <= 80),
  constraint videos_description_length
    check (char_length(btrim(description)) <= 800),
  constraint videos_tags_max
    check (coalesce(cardinality(tags), 0) <= 4)
);

create index if not exists videos_created_at_idx
  on public.videos (created_at desc);

create index if not exists videos_tags_idx
  on public.videos using gin (tags);

drop trigger if exists videos_set_updated_at on public.videos;

create trigger videos_set_updated_at
  before update on public.videos
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Q&A questions
-- ---------------------------------------------------------------------------

create table if not exists public.qa_questions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  author text not null default 'Anonymous',
  tags text[] not null default '{}'::text[],
  answer_count integer not null default 0,
  vote_count integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qa_questions_title_length
    check (char_length(btrim(title)) between 8 and 140),
  constraint qa_questions_body_length
    check (char_length(btrim(body)) between 20 and 4000),
  constraint qa_questions_author_length
    check (char_length(btrim(author)) between 1 and 60),
  constraint qa_questions_tags_max
    check (coalesce(cardinality(tags), 0) <= 4),
  constraint qa_questions_answer_count_nonnegative
    check (answer_count >= 0),
  constraint qa_questions_vote_count_nonnegative
    check (vote_count >= 0),
  constraint qa_questions_view_count_nonnegative
    check (view_count >= 0)
);

create index if not exists qa_questions_created_at_idx
  on public.qa_questions (created_at desc);

create index if not exists qa_questions_vote_count_idx
  on public.qa_questions (vote_count desc, created_at desc);

create index if not exists qa_questions_unanswered_idx
  on public.qa_questions (created_at desc)
  where answer_count = 0;

create index if not exists qa_questions_tags_idx
  on public.qa_questions using gin (tags);

drop trigger if exists qa_questions_set_updated_at on public.qa_questions;

create trigger qa_questions_set_updated_at
  before update on public.qa_questions
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Q&A answers
-- ---------------------------------------------------------------------------

create table if not exists public.qa_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null
    references public.qa_questions (id) on delete cascade,
  author text not null default 'Anonymous',
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qa_answers_author_length
    check (char_length(btrim(author)) between 1 and 60),
  constraint qa_answers_body_length
    check (char_length(btrim(body)) between 2 and 4000)
);

create index if not exists qa_answers_question_created_idx
  on public.qa_answers (question_id, created_at asc);

drop trigger if exists qa_answers_set_updated_at on public.qa_answers;

create trigger qa_answers_set_updated_at
  before update on public.qa_answers
  for each row
  execute function public.set_updated_at();

create or replace function public.sync_qa_answer_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.qa_questions
      set answer_count = answer_count + 1
      where id = new.question_id;
    return new;
  end if;

  if tg_op = 'DELETE' then
    update public.qa_questions
      set answer_count = greatest(answer_count - 1, 0)
      where id = old.question_id;
    return old;
  end if;

  if tg_op = 'UPDATE' and new.question_id is distinct from old.question_id then
    update public.qa_questions
      set answer_count = greatest(answer_count - 1, 0)
      where id = old.question_id;

    update public.qa_questions
      set answer_count = answer_count + 1
      where id = new.question_id;
  end if;

  return new;
end;
$$;

drop trigger if exists qa_answers_sync_count on public.qa_answers;

create trigger qa_answers_sync_count
  after insert or delete or update of question_id on public.qa_answers
  for each row
  execute function public.sync_qa_answer_count();

-- ---------------------------------------------------------------------------
-- Q&A votes (one row per voter key per question)
-- ---------------------------------------------------------------------------

create table if not exists public.qa_votes (
  question_id uuid not null
    references public.qa_questions (id) on delete cascade,
  voter_key text not null,
  created_at timestamptz not null default now(),
  primary key (question_id, voter_key),
  constraint qa_votes_voter_key_length
    check (char_length(btrim(voter_key)) between 8 and 100)
);

create index if not exists qa_votes_voter_key_idx
  on public.qa_votes (voter_key);

create or replace function public.sync_qa_vote_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.qa_questions
      set vote_count = vote_count + 1
      where id = new.question_id;
    return new;
  end if;

  if tg_op = 'DELETE' then
    update public.qa_questions
      set vote_count = greatest(vote_count - 1, 0)
      where id = old.question_id;
    return old;
  end if;

  return null;
end;
$$;

drop trigger if exists qa_votes_sync_count on public.qa_votes;

create trigger qa_votes_sync_count
  after insert or delete on public.qa_votes
  for each row
  execute function public.sync_qa_vote_count();

-- Toggle a visitor's upvote. Returns true when voted, false when unvoted,
-- and null when the question does not exist.
create or replace function public.toggle_qa_vote(
  p_question_id uuid,
  p_voter_key text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_voter_key text := btrim(coalesce(p_voter_key, ''));
begin
  if char_length(v_voter_key) not between 8 and 100 then
    raise exception 'Voter key must be between 8 and 100 characters'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.qa_questions
    where id = p_question_id
  ) then
    return null;
  end if;

  delete from public.qa_votes
  where question_id = p_question_id
    and voter_key = v_voter_key;

  if found then
    return false;
  end if;

  begin
    insert into public.qa_votes (question_id, voter_key)
    values (p_question_id, v_voter_key);
  exception
    when unique_violation then
      return true;
  end;

  return true;
end;
$$;

-- Return the question ids this browser/voter key has upvoted.
create or replace function public.qa_my_votes(p_voter_key text)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select question_id
  from public.qa_votes
  where char_length(btrim(coalesce(p_voter_key, ''))) between 8 and 100
    and voter_key = btrim(p_voter_key);
$$;

-- Increment a question's view counter and return the new total.
create or replace function public.record_qa_view(p_question_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_views integer;
begin
  update public.qa_questions
    set view_count = view_count + 1
    where id = p_question_id
    returning view_count into v_views;

  return v_views;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.videos enable row level security;
alter table public.qa_questions enable row level security;
alter table public.qa_answers enable row level security;
alter table public.qa_votes enable row level security;

-- Drop any previous policies on these tables so this file can be re-run safely.
do $$
declare
  policy_record record;
begin
  for policy_record in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('videos', 'qa_questions', 'qa_answers', 'qa_votes')
  loop
    execute format(
      'drop policy %I on public.%I',
      policy_record.policyname,
      policy_record.tablename
    );
  end loop;
end
$$;

create policy "Videos are publicly readable"
  on public.videos
  for select
  to anon, authenticated
  using (true);

create policy "Anyone can add videos"
  on public.videos
  for insert
  to anon, authenticated
  with check (true);

create policy "Questions are publicly readable"
  on public.qa_questions
  for select
  to anon, authenticated
  using (true);

create policy "Anyone can ask questions"
  on public.qa_questions
  for insert
  to anon, authenticated
  with check (true);

create policy "Answers are publicly readable"
  on public.qa_answers
  for select
  to anon, authenticated
  using (true);

create policy "Anyone can post answers"
  on public.qa_answers
  for insert
  to anon, authenticated
  with check (true);

-- No direct policies for qa_votes: voters use toggle_qa_vote() / qa_my_votes().
-- No public update or delete policies: counters are maintained by the
-- security-definer functions and triggers above; service_role can manage rows.

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on table public.videos from anon, authenticated;
revoke all on table public.qa_questions from anon, authenticated;
revoke all on table public.qa_answers from anon, authenticated;
revoke all on table public.qa_votes from anon, authenticated;

-- Only content columns can be inserted by clients; counters, ids and
-- timestamps keep their defaults.
grant select on table public.videos to anon, authenticated;
grant insert (youtube_id, title, speaker, description, tags)
  on table public.videos to anon, authenticated;

grant select on table public.qa_questions to anon, authenticated;
grant insert (title, body, author, tags)
  on table public.qa_questions to anon, authenticated;

grant select on table public.qa_answers to anon, authenticated;
grant insert (question_id, author, body)
  on table public.qa_answers to anon, authenticated;

grant all on table
  public.videos,
  public.qa_questions,
  public.qa_answers,
  public.qa_votes
  to service_role;

revoke all on function public.set_updated_at() from public;
revoke all on function public.sync_qa_answer_count() from public;
revoke all on function public.sync_qa_vote_count() from public;

revoke all on function public.toggle_qa_vote(uuid, text) from public;
grant execute on function public.toggle_qa_vote(uuid, text)
  to anon, authenticated, service_role;

revoke all on function public.qa_my_votes(text) from public;
grant execute on function public.qa_my_votes(text)
  to anon, authenticated, service_role;

revoke all on function public.record_qa_view(uuid) from public;
grant execute on function public.record_qa_view(uuid)
  to anon, authenticated, service_role;

revoke all on function public.set_updated_at() from anon, authenticated, service_role;
revoke all on function public.sync_qa_answer_count() from anon, authenticated, service_role;
revoke all on function public.sync_qa_vote_count() from anon, authenticated, service_role;

notify pgrst, 'reload schema';
