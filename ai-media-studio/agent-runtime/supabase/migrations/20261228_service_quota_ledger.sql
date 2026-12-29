-- ExempliQ daily service quota ledger.
-- Apply once in Supabase SQL Editor before enabling the Worker quota guard.
create table if not exists public.service_usage_daily (
  service text not null,
  usage_date_utc date not null,
  reserved_units bigint not null default 0 check (reserved_units >= 0),
  updated_at timestamptz not null default now(),
  primary key (service, usage_date_utc)
);

alter table public.service_usage_daily enable row level security;
revoke all on public.service_usage_daily from anon, authenticated;
grant select, insert, update on public.service_usage_daily to service_role;

create or replace function public.reserve_daily_service_quota(
  p_service text,
  p_units bigint,
  p_daily_limit bigint,
  p_period text default 'day'
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_date date;
  v_period text := coalesce(p_period, 'day');
  v_used bigint;
  v_allowed boolean := false;
  v_reset timestamptz;
begin
  if p_service is null or length(trim(p_service)) = 0
     or p_units is null or p_units <= 0
     or p_daily_limit is null or p_daily_limit <= 0 then
    raise exception 'Invalid quota reservation';
  end if;

  if v_period = 'day' then
    v_date := v_today;
    v_reset := ((v_today + 1)::timestamp at time zone 'utc');
  elsif v_period = 'month' then
    v_date := date_trunc('month', v_today::timestamp)::date;
    v_reset := ((v_date + interval '1 month') at time zone 'utc');
  else
    raise exception 'Unsupported quota period';
  end if;

  insert into public.service_usage_daily(service, usage_date_utc, reserved_units)
  values (p_service, v_date, p_units)
  on conflict (service, usage_date_utc)
  do update set
    reserved_units = public.service_usage_daily.reserved_units + excluded.reserved_units,
    updated_at = now()
  where public.service_usage_daily.reserved_units + excluded.reserved_units <= p_daily_limit
  returning reserved_units into v_used;

  if found then
    v_allowed := true;
  else
    select reserved_units into v_used
    from public.service_usage_daily
    where service = p_service and usage_date_utc = v_date;
    v_used := coalesce(v_used, 0);
  end if;

  return jsonb_build_object(
    'allowed', v_allowed,
    'service', p_service,
    'used_units', v_used,
    'daily_limit', p_daily_limit,
    'resets_at', v_reset
  );
end;
$$;

drop function if exists public.reserve_daily_service_quota(text, bigint, bigint);
revoke all on function public.reserve_daily_service_quota(text, bigint, bigint, text) from public, anon, authenticated;
grant execute on function public.reserve_daily_service_quota(text, bigint, bigint, text) to service_role;
