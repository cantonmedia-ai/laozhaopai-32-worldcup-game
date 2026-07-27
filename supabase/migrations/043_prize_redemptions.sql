create table if not exists public.prize_redemptions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null unique references public.players(id) on delete cascade,
  prize_key text not null check (
    prize_key in (
      'grand_prize',
      'second_prize',
      'third_prize',
      'fourth_prize',
      'fifth_prize',
      'sixth_prize',
      'participant_reward'
    )
  ),
  expires_at timestamptz not null default '2026-09-30T15:59:59Z',
  redeemed_at timestamptz,
  redeemed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prize_redemptions_prize_key_idx
  on public.prize_redemptions(prize_key);

create index if not exists prize_redemptions_redeemed_at_idx
  on public.prize_redemptions(redeemed_at);

drop trigger if exists prize_redemptions_set_updated_at on public.prize_redemptions;
create trigger prize_redemptions_set_updated_at
before update on public.prize_redemptions
for each row execute function public.set_updated_at();

alter table public.prize_redemptions enable row level security;

create or replace function public.seed_prize_redemptions()
returns table(total_count bigint, winner_count bigint, participant_count bigint)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.prize_redemptions redemption
  using public.players player
  where redemption.player_id = player.id
    and player.is_disqualified = true;

  insert into public.prize_redemptions (
    player_id,
    prize_key,
    expires_at
  )
  select
    player.id,
    case
      when winner.rank between 1 and 2 then 'grand_prize'
      when winner.rank between 3 and 5 then 'second_prize'
      when winner.rank between 6 and 55 then 'third_prize'
      when winner.rank between 56 and 105 then 'fourth_prize'
      when winner.rank between 106 and 135 then 'fifth_prize'
      when winner.rank between 136 and 153 then 'sixth_prize'
      else 'participant_reward'
    end,
    '2026-09-30T15:59:59Z'::timestamptz
  from public.players player
  left join public.winners winner
    on winner.player_id = player.id
   and winner.is_winner = true
  where player.is_disqualified = false
  on conflict (player_id) do update
  set
    prize_key = excluded.prize_key,
    expires_at = excluded.expires_at,
    updated_at = now()
  where public.prize_redemptions.redeemed_at is null;

  return query
  select
    count(*)::bigint,
    count(*) filter (where prize_key <> 'participant_reward')::bigint,
    count(*) filter (where prize_key = 'participant_reward')::bigint
  from public.prize_redemptions;
end;
$$;

create or replace function public.redeem_prize(
  p_redemption_id uuid,
  p_redeemed_by text
)
returns table(outcome text, redeemed_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_redeemed_at timestamptz;
  v_existing_redeemed_at timestamptz;
  v_expires_at timestamptz;
begin
  update public.prize_redemptions redemption
  set
    redeemed_at = now(),
    redeemed_by = coalesce(nullif(trim(p_redeemed_by), ''), 'shared-admin'),
    updated_at = now()
  where redemption.id = p_redemption_id
    and redemption.redeemed_at is null
    and redemption.expires_at >= now()
  returning redemption.redeemed_at into v_redeemed_at;

  if v_redeemed_at is not null then
    return query select 'redeemed'::text, v_redeemed_at;
    return;
  end if;

  select redemption.redeemed_at, redemption.expires_at
  into v_existing_redeemed_at, v_expires_at
  from public.prize_redemptions redemption
  where redemption.id = p_redemption_id;

  if not found then
    return query select 'not_found'::text, null::timestamptz;
  elsif v_existing_redeemed_at is not null then
    return query select 'already_redeemed'::text, v_existing_redeemed_at;
  elsif v_expires_at < now() then
    return query select 'expired'::text, null::timestamptz;
  else
    return query select 'not_found'::text, null::timestamptz;
  end if;
end;
$$;

revoke all on table public.prize_redemptions from anon, authenticated;
revoke all on function public.seed_prize_redemptions() from public, anon, authenticated;
revoke all on function public.redeem_prize(uuid, text) from public, anon, authenticated;

grant all on table public.prize_redemptions to service_role;
grant execute on function public.seed_prize_redemptions() to service_role;
grant execute on function public.redeem_prize(uuid, text) to service_role;

select public.seed_prize_redemptions();
