-- Keep K Car weekly pre-bids inside BEST CAR STAR for admin review.
-- This function never contacts K Car or submits an auction-house bid.
create or replace function public.place_live_prebid(
  p_user_id uuid,
  p_vehicle_id text,
  p_auction_house text,
  p_title text,
  p_starting_bid_usd numeric,
  p_bidding_closes_at timestamptz,
  p_auction_starts_at timestamptz,
  p_photo_url text,
  p_maximum_bid_usd numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_vehicle public.vehicles%rowtype;
  v_bid public.bids%rowtype;
begin
  if p_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if not exists (
    select 1 from public.bidding_access a
    where a.user_id = p_user_id and a.enabled = true
  ) then
    raise exception using errcode = '42501', message = 'Active bidding access is required.';
  end if;
  if p_vehicle_id is null or p_vehicle_id !~ '^(PA[A-Z0-9-]{6,40}|AUTOBELL-[A-Z0-9-]{4,60}|KCAR-W-[A-Z0-9-]{10,80})$' then
    raise exception using errcode = '22023', message = 'The vehicle listing ID is invalid.';
  end if;
  if p_auction_house not in ('Kolon Auto Auction', 'Autobell Smart Auction', 'K Car Auction') then
    raise exception using errcode = '22023', message = 'This auction house is not supported for online pre-bids.';
  end if;
  if p_title is null or length(btrim(p_title)) = 0 or length(p_title) > 300 then
    raise exception using errcode = '22023', message = 'The vehicle title is invalid.';
  end if;
  if p_starting_bid_usd is null or p_starting_bid_usd <= 0
     or p_maximum_bid_usd is null or p_maximum_bid_usd < p_starting_bid_usd
     or p_maximum_bid_usd <= 0
     or p_maximum_bid_usd * 100 <> round(p_maximum_bid_usd * 100) then
    raise exception using errcode = '22023', message = 'The maximum bid is below the current starting amount or is invalid.';
  end if;
  if p_bidding_closes_at is null or p_bidding_closes_at <= statement_timestamp() then
    raise exception using errcode = '23514', message = 'Bidding has closed for this vehicle.';
  end if;
  if p_photo_url is not null and p_photo_url !~ '^https://(image\.kolonautointernational\.com|www\.autobellglobal\.com)/'
     and p_photo_url !~ '^https://www\.kcarauction\.com/auction/IMAGE_UPLOAD/CAR/' then
    raise exception using errcode = '22023', message = 'The vehicle image URL is invalid.';
  end if;

  if exists (
    select 1 from public.auction_vehicle_archives a
    where a.vehicle_id = p_vehicle_id and a.restored_at is null
  ) or exists (
    select 1 from public.auction_vehicle_results r
    where r.vehicle_id = p_vehicle_id and r.winner_confirmed = true
  ) or exists (
    select 1 from public.auction_wins w where w.vehicle_id = p_vehicle_id
  ) then
    raise exception using errcode = '23514', message = 'This vehicle is archived or has a confirmed winner.';
  end if;

  select * into v_vehicle from public.vehicles where id = p_vehicle_id for update;
  if found then
    if v_vehicle.auction_house <> p_auction_house then
      raise exception using errcode = '23514', message = 'This listing cannot accept a pre-bid.';
    end if;
    if v_vehicle.status <> 'open' or v_vehicle.bidding_closes_at <= statement_timestamp() then
      raise exception using errcode = '23514', message = 'Bidding has closed for this vehicle.';
    end if;
  end if;

  insert into public.vehicles (
    id, auction_house, title, starting_bid_usd, bidding_closes_at, status,
    is_demo, auction_starts_at, photo_url
  ) values (
    p_vehicle_id, p_auction_house, btrim(p_title), p_starting_bid_usd,
    p_bidding_closes_at, 'open', true, p_auction_starts_at, p_photo_url
  )
  on conflict (id) do update set
    title = excluded.title,
    starting_bid_usd = excluded.starting_bid_usd,
    bidding_closes_at = excluded.bidding_closes_at,
    auction_starts_at = coalesce(excluded.auction_starts_at, public.vehicles.auction_starts_at),
    photo_url = coalesce(excluded.photo_url, public.vehicles.photo_url);

  insert into public.bids (user_id, vehicle_id, maximum_bid_usd, status)
  values (p_user_id, p_vehicle_id, p_maximum_bid_usd, 'active')
  on conflict (user_id, vehicle_id) do update set
    maximum_bid_usd = excluded.maximum_bid_usd,
    status = 'active',
    updated_at = statement_timestamp()
  returning * into v_bid;

  return jsonb_build_object(
    'id', v_bid.id,
    'vehicle_id', v_bid.vehicle_id,
    'maximum_bid_usd', v_bid.maximum_bid_usd,
    'status', v_bid.status,
    'updated_at', v_bid.updated_at
  );
end;
$function$;

revoke all on function public.place_live_prebid(uuid, text, text, text, numeric, timestamptz, timestamptz, text, numeric) from public, anon, authenticated;
grant execute on function public.place_live_prebid(uuid, text, text, text, numeric, timestamptz, timestamptz, text, numeric) to service_role;
