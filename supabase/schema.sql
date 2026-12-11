create table if not exists public.board_columns (
  user_id uuid not null references auth.users (id) on delete cascade,
  column_id text not null check (column_id in ('queued', 'active', 'completed')),
  title text not null check (length(trim(title)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, column_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  details text not null default '',
  assignee text not null default 'Unassigned',
  avatar_color text not null default '#6366F1',
  priority text not null check (priority in ('Critical', 'High', 'Normal')),
  duration_minutes integer not null check (duration_minutes > 0),
  remaining_seconds integer not null check (remaining_seconds >= 0),
  completed_pomodoros integer not null default 0 check (completed_pomodoros >= 0),
  target_pomodoros integer not null check (target_pomodoros > 0),
  is_running boolean not null default false,
  timer_started_at timestamptz,
  column_id text not null check (column_id in ('queued', 'active', 'completed')),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_running or timer_started_at is not null)
);

create index if not exists tasks_user_column_position_idx
  on public.tasks (user_id, column_id, position);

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

drop trigger if exists set_board_columns_updated_at on public.board_columns;
create trigger set_board_columns_updated_at
  before update on public.board_columns
  for each row execute function public.set_updated_at();

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

alter table public.board_columns enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "Users manage their own board columns" on public.board_columns;
create policy "Users manage their own board columns"
  on public.board_columns
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage their own tasks" on public.tasks;
create policy "Users manage their own tasks"
  on public.tasks
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.board_columns to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant usage on schema public to authenticated;
