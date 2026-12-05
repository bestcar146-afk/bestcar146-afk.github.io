-- Additive, backward-compatible auction records. No source inventory, bid, account
-- or original winner record is deleted by this migration.
begin;

alter table public.vehicles
  add column if not exists auction_starts_at timestamptz,
  add column if not exists registration_number text,
  add column if not exists vin text,
  add column if not exists photo_url text;
alter table public.saved_vehicles add column if not exists removed_at timestamptz;

-- A remove event hides a bid from the customer's dashboard. A later explicit
-- resubmission can show the bid again; the event remains available to admins.
create table public.auction_bid_removals (
  id uuid primary key default gen_random_uuid(),
  bid_id uuid not null references public.bids(id),
  maximum_bid_usd numeric not null check(maximum_bid_usd>0),
  bid_status text not null check(bid_status in ('active','withdrawn')),
  bid_updated_at timestamptz not null,
  removed_at timestamptz not null default statement_timestamp()
);
create index auction_bid_removals_bid_date on public.auction_bid_removals(bid_id,removed_at desc);
alter table public.auction_bid_removals enable row level security;
revoke all on public.auction_bid_removals from public,anon,authenticated;
grant select on public.auction_bid_removals to authenticated;
grant insert(bid_id) on public.auction_bid_removals to authenticated;
create policy bid_removals_read on public.auction_bid_removals for select to authenticated
  using (exists (select 1 from public.bids b where b.id=bid_id and b.user_id=(select auth.uid()))
    or exists (select 1 from public.auction_admins a where a.user_id=(select auth.uid())));
create policy bid_removals_insert on public.auction_bid_removals for insert to authenticated
  with check (
    exists (select 1 from public.bids b join public.vehicles v on v.id=b.vehicle_id
      where b.id=bid_id and b.user_id=(select auth.uid())
        and (b.status='withdrawn' or v.status<>'open' or v.bidding_closes_at<=statement_timestamp()))
    and not exists (select 1 from public.auction_wins w where w.bid_id=auction_bid_removals.bid_id)
  );

create function auction_private.capture_bid_removal() returns trigger
language plpgsql set search_path='' as $$
begin
  select b.maximum_bid_usd,b.status,b.updated_at into new.maximum_bid_usd,new.bid_status,new.bid_updated_at
    from public.bids b where b.id=new.bid_id and b.user_id=auth.uid();
  if new.maximum_bid_usd is null then
    raise exception 'Bid unavailable' using errcode='42501';
  end if;
  new.removed_at=statement_timestamp();
  return new;
end;
$$;
revoke all on function auction_private.capture_bid_removal() from public,anon,authenticated;
create trigger capture_bid_removal before insert on public.auction_bid_removals for each row execute function auction_private.capture_bid_removal();

-- Admin-only archive history; restoring changes only that archive event.
create table public.auction_vehicle_archives (
  id uuid primary key default gen_random_uuid(),
  vehicle_id text not null references public.vehicles(id),
  archived_at timestamptz not null default statement_timestamp(),
  archived_by uuid not null default auth.uid(),
  restored_at timestamptz,
  restored_by uuid,
  vehicle_snapshot jsonb not null default '{}'::jsonb
    check(jsonb_typeof(vehicle_snapshot)='object' and octet_length(vehicle_snapshot::text)<=100000),
  check((restored_at is null)=(restored_by is null))
);
create unique index auction_vehicle_archives_active on public.auction_vehicle_archives(vehicle_id) where restored_at is null;
create index auction_vehicle_archives_vehicle_date on public.auction_vehicle_archives(vehicle_id,archived_at desc);
alter table public.auction_vehicle_archives enable row level security;
revoke all on public.auction_vehicle_archives from public,anon,authenticated;
grant select on public.auction_vehicle_archives to authenticated;
grant insert(vehicle_id,vehicle_snapshot),update(restored_at) on public.auction_vehicle_archives to authenticated;
create policy vehicle_archives_read on public.auction_vehicle_archives for select to authenticated
  using (exists (select 1 from public.auction_admins a where a.user_id=(select auth.uid())));
create policy vehicle_archives_insert on public.auction_vehicle_archives for insert to authenticated
  with check (
    archived_by=(select auth.uid()) and restored_at is null and restored_by is null
    and exists (select 1 from public.auction_admins a where a.user_id=(select auth.uid()))
    and not exists(select 1 from public.bids b join public.vehicles v on v.id=b.vehicle_id
      where b.vehicle_id=auction_vehicle_archives.vehicle_id and b.status='active'
        and v.status='open' and v.bidding_closes_at>statement_timestamp())
  );
create policy vehicle_archives_restore on public.auction_vehicle_archives for update to authenticated
  using (restored_at is null and exists (select 1 from public.auction_admins a where a.user_id=(select auth.uid())))
  with check (restored_at is not null and restored_by=(select auth.uid()) and
    exists (select 1 from public.auction_admins a where a.user_id=(select auth.uid())));
create function auction_private.mark_archive_restored() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.restored_at is not null or new.restored_at is null then
    raise exception 'Archive is already restored or restoration was not requested' using errcode='23514';
  end if;
  new.restored_at=statement_timestamp();
  new.restored_by=auth.uid();
  return new;
end;
$$;
revoke all on function auction_private.mark_archive_restored() from public,anon,authenticated;
create trigger mark_archive_restored before update on public.auction_vehicle_archives
  for each row execute function auction_private.mark_archive_restored();

-- Keep saved snapshots and previously archived photo objects when customers
-- remove a saved item. Owners may explicitly save again; admins can inspect
-- removed snapshots only, not a customer's unremoved private saved list.
create policy saved_vehicles_removed_admin_read on public.saved_vehicles for select to authenticated
  using (removed_at is not null and exists(select 1 from public.auction_admins a where a.user_id=(select auth.uid())));
create function auction_private.mark_saved_removed() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then new.removed_at=null;
  elsif new.removed_at is not null and old.removed_at is null then
    new.removed_at=statement_timestamp();
  elsif new.removed_at is not null and old.removed_at is not null then
    new.removed_at=old.removed_at;
  end if;
  return new;
end;
$$;
revoke all on function auction_private.mark_saved_removed() from public,anon,authenticated;
create trigger mark_saved_removed before insert or update on public.saved_vehicles
  for each row execute function auction_private.mark_saved_removed();
-- The redesigned interface uses only reversible soft removal. Prevent direct
-- deletion of saved snapshots and dangerous table-level privileges.
revoke delete,truncate,references,trigger on public.saved_vehicles from anon,authenticated;
revoke all on public.saved_vehicles from anon;

-- Current wins remain backward compatible with the original read/insert/delete
-- projection. Every explicit selection or revocation is retained separately.
alter table public.auction_wins
  add column if not exists winning_bid_usd numeric,
  add column if not exists selected_client_name text,
  add column if not exists selected_by uuid;
update public.auction_wins w
  set winning_bid_usd=b.maximum_bid_usd, selected_client_name=nullif(p.full_name,'')
  from public.bids b left join public.profiles p on p.user_id=b.user_id
  where b.id=w.bid_id and w.winning_bid_usd is null;

create table public.auction_winner_history (
  id uuid primary key default gen_random_uuid(),
  vehicle_id text not null references public.vehicles(id),
  bid_id uuid not null references public.bids(id),
  winning_bid_usd numeric not null check(winning_bid_usd>0),
  selected_client_name text,
  action text not null check(action in ('selected','revoked')),
  event_at timestamptz not null default statement_timestamp(),
  administrator_id uuid
);
create index auction_winner_history_vehicle_date on public.auction_winner_history(vehicle_id,event_at desc);
alter table public.auction_winner_history enable row level security;
revoke all on public.auction_winner_history from public,anon,authenticated;
grant select on public.auction_winner_history to authenticated;
create policy winner_history_admin_read on public.auction_winner_history for select to authenticated
  using(exists(select 1 from public.auction_admins a where a.user_id=(select auth.uid())));
insert into public.auction_winner_history(vehicle_id,bid_id,winning_bid_usd,selected_client_name,action,event_at,administrator_id)
select vehicle_id,bid_id,winning_bid_usd,selected_client_name,'selected',confirmed_at,selected_by from public.auction_wins;

-- A customer may learn that their auction has a confirmed result, without
-- gaining access to another customer's identity, maximum bid or win record.
create table public.auction_vehicle_results (
  vehicle_id text primary key references public.vehicles(id),
  winner_confirmed boolean not null,
  updated_at timestamptz not null default statement_timestamp()
);
alter table public.auction_vehicle_results enable row level security;
revoke all on public.auction_vehicle_results from public,anon,authenticated;
grant select on public.auction_vehicle_results to authenticated;
create policy vehicle_results_read on public.auction_vehicle_results for select to authenticated
  using(exists(select 1 from public.bids b where b.vehicle_id=auction_vehicle_results.vehicle_id and b.user_id=(select auth.uid()))
    or exists(select 1 from public.auction_admins a where a.user_id=(select auth.uid())));
insert into public.auction_vehicle_results(vehicle_id,winner_confirmed,updated_at)
select vehicle_id,true,confirmed_at from public.auction_wins;

-- Private trigger functions are not callable from the Data API. Their only
-- privileged writes are the immutable audit and non-confidential outcome.
create function auction_private.capture_winner_snapshot() returns trigger
language plpgsql set search_path='' as $$
begin
  if auth.uid() is not null and not exists(select 1 from public.auction_admins a where a.user_id=auth.uid()) then
    raise exception 'Administrator access required' using errcode='42501';
  end if;
  select b.maximum_bid_usd,nullif(p.full_name,'') into new.winning_bid_usd,new.selected_client_name
    from public.bids b left join public.profiles p on p.user_id=b.user_id
    where b.id=new.bid_id and b.vehicle_id=new.vehicle_id;
  if new.winning_bid_usd is null then raise exception 'Bid does not match vehicle' using errcode='23514'; end if;
  new.confirmed_at=statement_timestamp();
  new.selected_by=auth.uid();
  return new;
end;
$$;
revoke all on function auction_private.capture_winner_snapshot() from public,anon,authenticated;
create trigger capture_winner_snapshot before insert on public.auction_wins
  for each row execute function auction_private.capture_winner_snapshot();

create function auction_private.record_winner_event() returns trigger
language plpgsql security definer set search_path='' as $$
declare w public.auction_wins%rowtype; event_action text;
begin
  if auth.uid() is not null and not exists(select 1 from public.auction_admins a where a.user_id=auth.uid()) then
    raise exception 'Administrator access required' using errcode='42501';
  end if;
  if tg_op='DELETE' then w=old; event_action='revoked';
  else w=new; event_action='selected'; end if;
  insert into public.auction_winner_history(vehicle_id,bid_id,winning_bid_usd,selected_client_name,action,event_at,administrator_id)
    values(w.vehicle_id,w.bid_id,w.winning_bid_usd,w.selected_client_name,event_action,clock_timestamp(),auth.uid());
  insert into public.auction_vehicle_results(vehicle_id,winner_confirmed)
    values(w.vehicle_id,tg_op='INSERT')
    on conflict(vehicle_id) do update set winner_confirmed=excluded.winner_confirmed,updated_at=statement_timestamp();
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function auction_private.record_winner_event() from public,anon,authenticated;
create trigger record_winner_event after insert or delete on public.auction_wins
  for each row execute function auction_private.record_winner_event();

-- Atomic admin choice. The old row is only the current-win projection, and
-- cannot disappear if the new selection fails. The audit retains every choice.
create function public.set_auction_winner(p_vehicle_id text,p_bid_id uuid default null)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.auction_admins a where a.user_id=auth.uid()) then
    raise exception 'Administrator access required' using errcode='42501';
  end if;
  if p_bid_id is not null and not exists(
    select 1 from public.bids b join public.vehicles v on v.id=b.vehicle_id
    where b.id=p_bid_id and b.vehicle_id=p_vehicle_id and b.status='active'
      and (v.status='closed' or (v.status='open' and v.bidding_closes_at<=statement_timestamp()))
  ) then raise exception 'Select an active bid for a closed auction' using errcode='23514'; end if;
  if p_bid_id is not null and exists(select 1 from public.auction_wins w where w.vehicle_id=p_vehicle_id and w.bid_id=p_bid_id) then return; end if;
  delete from public.auction_wins where vehicle_id=p_vehicle_id;
  if p_bid_id is not null then insert into public.auction_wins(vehicle_id,bid_id) values(p_vehicle_id,p_bid_id); end if;
end;
$$;
revoke all on function public.set_auction_winner(text,uuid) from public,anon;
grant execute on function public.set_auction_winner(text,uuid) to authenticated;
commit;
