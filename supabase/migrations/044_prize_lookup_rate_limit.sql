create table if not exists public.prize_lookup_rate_limits (
  key_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 1 check (request_count > 0),
  primary key (key_hash, window_started_at)
);

alter table public.prize_lookup_rate_limits enable row level security;

create or replace function public.consume_prize_lookup_rate_limit(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_window_start timestamptz;
  v_request_count integer;
begin
  if p_key_hash is null or length(trim(p_key_hash)) = 0 then
    raise exception 'Rate-limit key is required.';
  end if;

  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Rate-limit values must be positive.';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds)
      * p_window_seconds
  );

  insert into public.prize_lookup_rate_limits (
    key_hash,
    window_started_at,
    request_count
  )
  values (p_key_hash, v_window_start, 1)
  on conflict (key_hash, window_started_at) do update
  set request_count = public.prize_lookup_rate_limits.request_count + 1
  returning request_count into v_request_count;

  delete from public.prize_lookup_rate_limits
  where window_started_at < now() - interval '1 day';

  return v_request_count <= p_limit;
end;
$$;

revoke all on table public.prize_lookup_rate_limits from anon, authenticated;
revoke all on function public.consume_prize_lookup_rate_limit(text, integer, integer)
  from public, anon, authenticated;

grant all on table public.prize_lookup_rate_limits to service_role;
grant execute on function public.consume_prize_lookup_rate_limit(text, integer, integer)
  to service_role;
