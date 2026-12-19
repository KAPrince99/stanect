-- Stanect first-run: one Petra per owner, plus Vapi attach claim columns.
-- Run this in the Supabase SQL editor. There is no migration runner in the repo.
--
-- 1) Check for duplicate Petras. Index creation fails if any remain.
--    Resolve by keeping the oldest row per owner_id, then re-point or delete extras.
--
-- select owner_id, companion_name, count(*)
-- from public.companions
-- where companion_name = 'Petra'
-- group by owner_id, companion_name
-- having count(*) > 1;
--
-- companion_name is case-sensitive here, matching the app lookup for 'Petra'.

create unique index if not exists companions_owner_petra_uidx
  on public.companions (owner_id)
  where companion_name = 'Petra';

alter table public.companions
  add column if not exists assistant_attach_status text
  not null default 'pending';

alter table public.companions
  add column if not exists assistant_attach_claimed_at timestamptz;

alter table public.companions
  drop constraint if exists companions_assistant_attach_status_check;

alter table public.companions
  add constraint companions_assistant_attach_status_check
  check (assistant_attach_status in ('pending', 'attaching', 'ready', 'failed'));

-- Existing companions that already have a voice assistant are ready.
update public.companions
set assistant_attach_status = 'ready'
where assistant_id is not null
  and assistant_attach_status <> 'ready';
