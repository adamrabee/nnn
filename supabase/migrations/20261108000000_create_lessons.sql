-- Optional cloud library for Droos (ROOS). Recreates the original schema exactly.
-- Apply with the Supabase SQL editor or `supabase db push`, then set
-- VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in Vercel and redeploy.

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  subject text not null default '',
  grade text not null default '',
  lesson_text text not null check (char_length(lesson_text) <= 40000),
  bundle jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.lessons is 'Lessons prepared by teachers with their generated games. Contains no student data.';

create index lessons_owner_id_idx on public.lessons (owner_id);
create index lessons_updated_at_idx on public.lessons (updated_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger lessons_set_updated_at
before update on public.lessons
for each row execute function public.set_updated_at();

alter table public.lessons enable row level security;

create policy "Lessons are readable by everyone"
  on public.lessons for select to anon, authenticated using (true);

create policy "Teachers insert their own lessons"
  on public.lessons for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "Teachers update their own lessons"
  on public.lessons for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create policy "Teachers delete their own lessons"
  on public.lessons for delete to authenticated using ((select auth.uid()) = owner_id);
