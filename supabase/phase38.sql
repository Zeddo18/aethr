-- Phase 38 — separate, persistent quota for the opt-in Progress Coach.
-- Apply after Phase 37 on the approved AETHR staging project only.
-- Policy: at most 6 Progress Coach replies per authenticated user per UTC hour.
-- Only four-week aggregates are sent; no raw diary or workout rows are sent.

begin;

alter table aethr_private.ai_request_quota
  drop constraint if exists ai_request_quota_request_kind_check;

alter table aethr_private.ai_request_quota
  add constraint ai_request_quota_request_kind_check
  check (request_kind in ('parse', 'transcribe', 'coach', 'workout_coach', 'run_coach', 'recovery_coach', 'progress_coach'));

create or replace function public.consume_ai_quota(p_kind text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_limit integer;
  v_count integer;
  v_window timestamptz := date_trunc('hour', now());
begin
  if v_user is null then
    return false;
  end if;

  case p_kind
    when 'parse' then v_limit := 12;
    when 'transcribe' then v_limit := 4;
    when 'coach' then v_limit := 8;
    when 'workout_coach' then v_limit := 6;
    when 'run_coach' then v_limit := 6;
    when 'recovery_coach' then v_limit := 6;
    when 'progress_coach' then v_limit := 6;
    else return false;
  end case;

  delete from aethr_private.ai_request_quota
    where user_id = v_user and window_start < v_window - interval '48 hours';

  insert into aethr_private.ai_request_quota
    (user_id, request_kind, window_start, request_count)
  values (v_user, p_kind, v_window, 1)
  on conflict (user_id, request_kind, window_start) do update
    set request_count = aethr_private.ai_request_quota.request_count + 1
    where aethr_private.ai_request_quota.request_count < v_limit
  returning request_count into v_count;

  return v_count is not null;
end;
$$;

revoke all on function public.consume_ai_quota(text) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(text) to authenticated;

commit;
