create table public.app_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.app_states enable row level security;

create policy "app_states_select_own"
on public.app_states for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "app_states_insert_own"
on public.app_states for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "app_states_update_own"
on public.app_states for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "app_states_delete_own"
on public.app_states for delete
to authenticated
using ((select auth.uid()) = user_id);

revoke all on public.app_states from anon;
grant select, insert, update, delete on public.app_states to authenticated;
