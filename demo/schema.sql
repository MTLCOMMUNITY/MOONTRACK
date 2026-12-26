-- Zero to Hired, stage 1.
-- Adds new tables and functions only. No existing table, policy, trigger or function is changed.
-- Members never read the list table directly: they go through functions that check their access.

create table public.zth_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('place', 'job')),
  name text not null check (length(trim(name)) between 2 and 160),
  tracks text[] not null default '{}' check (tracks <@ array[
    'product-design', 'web-development', 'data-analysis', 'cybersecurity',
    'digital-marketing', 'ai-automation', 'video-editing']),
  level text check (level in ('beginner', 'experienced')),
  eligibility text check (eligibility in ('nigeria', 'africa', 'worldwide')),
  proof text,
  proof_url text check (proof_url is null or proof_url ~* '^https?://'),
  no_conflict boolean not null default false,
  pay text,
  payout_route text,
  payout_confirmed boolean not null default false,
  requirements text,
  apply_url text not null check (apply_url ~* '^https?://'),
  closes_on date,
  last_checked_on date,
  is_preview boolean not null default false,
  status text not null default 'held' check (status in ('held', 'waiting', 'published', 'hidden')),
  hidden_reason text check (hidden_reason in ('admin', 'dead_link', 'closed', 'unsafe', 'reported', 'stale')),
  link_state text not null default 'unchecked' check (link_state in ('unchecked', 'ok', 'by_hand', 'dead')),
  link_note text,
  link_fails int not null default 0,
  link_checked_at timestamptz,
  link_ok_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index zth_entries_kind_url on public.zth_entries (kind, lower(apply_url), lower(name));
create index zth_entries_status on public.zth_entries (status);

create table public.zth_members (
  influencer_id uuid primary key references public.influencers (id) on delete cascade,
  first_opened_at timestamptz,
  dismissed text[] not null default '{}'
);

-- Zero to Hired is open to every partner except these emails.
create table public.zth_blocked_emails (
  email text primary key check (email = lower(trim(email)) and email like '%_@_%'),
  created_at timestamptz not null default now()
);

create table public.zth_frozen (
  influencer_id uuid primary key references public.influencers (id) on delete cascade,
  frozen_at timestamptz not null default now(),
  entries jsonb not null
);

create table public.zth_tracker (
  id uuid primary key default gen_random_uuid(),
  influencer_id uuid not null references public.influencers (id) on delete cascade,
  entry_id uuid references public.zth_entries (id) on delete set null,
  entry_name text not null,
  entry_url text not null,
  status text not null default 'saved' check (status in ('saved', 'applied', 'followed_up', 'replied')),
  applied_on date,
  follow_up_on date,
  note text check (length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (influencer_id, entry_id)
);

create table public.zth_reports (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.zth_entries (id) on delete cascade,
  influencer_id uuid not null references public.influencers (id) on delete cascade,
  reason text not null check (reason in ('link', 'closed', 'not_nigeria', 'payment', 'scam', 'other')),
  detail text check (length(detail) <= 1000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index zth_reports_one_open on public.zth_reports (entry_id, influencer_id) where resolved_at is null;

create table public.zth_link_runs (
  id uuid primary key default gen_random_uuid(),
  finished_at timestamptz not null default now(),
  checked int not null default 0,
  hidden int not null default 0,
  unsure int not null default 0
);

-- One row per weekly research run, so anyone can see it is still happening.
create table public.zth_research_runs (
  id uuid primary key default gen_random_uuid(),
  finished_at timestamptz not null default now(),
  added int not null default 0,
  rechecked int not null default 0,
  removed int not null default 0
);

alter table public.zth_blocked_emails enable row level security;
alter table public.zth_research_runs enable row level security;
alter table public.zth_entries enable row level security;
alter table public.zth_members enable row level security;
alter table public.zth_frozen enable row level security;
alter table public.zth_tracker enable row level security;
alter table public.zth_reports enable row level security;
alter table public.zth_link_runs enable row level security;

revoke all on public.zth_entries, public.zth_members, public.zth_frozen, public.zth_tracker,
  public.zth_reports, public.zth_link_runs, public.zth_blocked_emails, public.zth_research_runs from anon, authenticated;
grant select, insert, update, delete on public.zth_entries to authenticated;
grant select, update on public.zth_reports to authenticated;
grant select on public.zth_link_runs, public.zth_research_runs, public.zth_blocked_emails, public.zth_tracker to authenticated;
grant all on public.zth_entries, public.zth_members, public.zth_frozen, public.zth_tracker,
  public.zth_reports, public.zth_link_runs, public.zth_blocked_emails, public.zth_research_runs to service_role;

create policy "zth admin entries" on public.zth_entries for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "zth admin reports" on public.zth_reports for select to authenticated using (public.is_admin());
create policy "zth admin resolve reports" on public.zth_reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "zth admin link runs" on public.zth_link_runs for select to authenticated using (public.is_admin());
create policy "zth admin research runs" on public.zth_research_runs for select to authenticated using (public.is_admin());
create policy "zth admin blocked" on public.zth_blocked_emails for select to authenticated using (public.is_admin());
create policy "zth own tracker" on public.zth_tracker for select to authenticated
  using (influencer_id in (select i.id from public.influencers i where i.user_id = auth.uid()));

-- ---------------------------------------------------------------- publishing rules

create function public.zth_today() returns date language sql stable set search_path to 'public'
as $$ select (now() at time zone 'Africa/Lagos')::date $$;

-- What an entry still lacks before members may see it. Empty means it passes.
create function public.zth_missing(e public.zth_entries) returns text[]
language sql stable set search_path to 'public' as $$
  select array_remove(array[
    case when cardinality(e.tracks) = 0 then 'track' end,
    case when e.level is null then 'level' end,
    case when e.kind = 'job' and e.name ~* '\m(senior|sr|lead(?! gen)|principal|head of|director|chief|staff)\M' then 'entry or mid level title' end,
    case when e.eligibility is null then 'who can apply' end,
    case when coalesce(trim(e.proof), '') = '' then 'eligibility proof' end,
    case when e.proof_url is null then 'proof page link' end,
    case when not e.no_conflict then 'no conflicting page confirmed' end,
    case when e.payout_confirmed and coalesce(trim(e.payout_route), '') = '' then 'payment route' end,
    case when coalesce(trim(e.requirements), '') = '' then 'requirements' end,
    case when e.last_checked_on is null then 'date checked' end,
    case when e.last_checked_on > public.zth_today() then 'date checked is in the future' end,
    case when e.closes_on < public.zth_today() then 'closing date has passed' end
  ], null)
$$;

create function public.zth_entry_guard() returns trigger
language plpgsql set search_path to 'public' as $$
declare v_missing text[];
begin
  new.updated_at := now();
  new.apply_url := trim(new.apply_url);
  if tg_op = 'UPDATE' and new.apply_url is distinct from old.apply_url and new.link_state <> 'by_hand' then
    new.link_state := 'unchecked'; new.link_checked_at := null; new.link_note := null; new.link_fails := 0;
    new.link_ok_at := null;
  end if;
  if new.link_state = 'by_hand' and (tg_op = 'INSERT' or old.link_state <> 'by_hand') then
    new.link_ok_at := now(); new.link_note := null; new.link_fails := 0;
  end if;
  if new.status in ('waiting', 'published') then
    v_missing := public.zth_missing(new);
    if cardinality(v_missing) > 0 then
      raise exception 'Cannot publish yet. Missing: %', array_to_string(v_missing, ', ');
    end if;
    -- An entry goes live only once its link is known to open.
    new.status := case when new.link_state in ('ok', 'by_hand') then 'published' else 'waiting' end;
    new.hidden_reason := null;
    if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  elsif new.status = 'hidden' then
    new.hidden_reason := coalesce(new.hidden_reason, 'admin');
  else
    new.hidden_reason := null;
  end if;
  return new;
end $$;
create trigger zth_entry_guard before insert or update on public.zth_entries
  for each row execute function public.zth_entry_guard();

create function public.zth_public_entry(e public.zth_entries) returns jsonb
language sql stable set search_path to 'public' as $$
  select jsonb_build_object(
    'id', e.id, 'kind', e.kind, 'name', e.name, 'tracks', e.tracks, 'level', e.level,
    'eligibility', e.eligibility, 'proof', e.proof, 'proof_url', e.proof_url, 'pay', e.pay,
    'payout_route', e.payout_route, 'payout_confirmed', e.payout_confirmed,
    'requirements', e.requirements, 'apply_url', e.apply_url, 'closes_on', e.closes_on,
    'last_checked_on', e.last_checked_on, 'link_ok_at', e.link_ok_at)
$$;

create function public.zth_live_entries() returns jsonb
language sql stable set search_path to 'public' as $$
  select coalesce(jsonb_agg(public.zth_public_entry(e) order by e.name), '[]'::jsonb)
  from public.zth_entries e
  where e.status = 'published' and (e.closes_on is null or e.closes_on >= public.zth_today())
$$;

-- ---------------------------------------------------------------- access

-- People who paid and secured a seat through this affiliate from 26 December 2026 (Lagos time).
-- Counts each person once, skips reversed payments and an affiliate signing themselves up.
create function public.zth_paid_count(p_influencer uuid) returns int
language sql stable security definer set search_path to 'public' as $$
  select count(distinct coalesce(p.conversion_id, p.id))::int
  from public.payments p left join public.conversions c on c.id = p.conversion_id
  where p.influencer_id = p_influencer
    and p.status = 'confirmed'
    and p.payment_date >= timestamptz '2026-12-26 00:00:00+01'
    and coalesce(c.same_as_partner, false) = false
$$;

create function public.zth_status_of(p_influencer uuid) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare
  m public.zth_members;
  v_paid int; v_ends timestamptz; v_state text; v_left int; v_notice text;
begin
  if not exists (select 1 from public.influencers i where i.id = p_influencer and i.is_active is not false
      and not exists (select 1 from public.zth_blocked_emails b where b.email = lower(trim(i.email)))) then
    return null;
  end if;
  select z.* into m from public.zth_members z where z.influencer_id = p_influencer;
  v_paid := public.zth_paid_count(p_influencer);
  v_ends := m.first_opened_at + interval '60 days';
  v_state := case
    when m.first_opened_at is not null and now() < v_ends then 'active'
    when m.first_opened_at is not null then 'ended'
    when v_paid >= 3 then 'ready'
    else 'locked' end;
  v_left := case when v_state = 'active' then ceil(extract(epoch from v_ends - now()) / 86400)::int end;
  v_notice := case
    when v_state = 'ready' then 'ready'
    when v_state = 'ended' then 'ended'
    when v_left <= 3 then 'left3'
    when v_left <= 14 then 'left14'
    when v_state = 'active' and v_left >= 58 then 'started' end;
  if v_notice = any (coalesce(m.dismissed, '{}')) then v_notice := null; end if;
  return jsonb_build_object('state', v_state, 'paid', v_paid, 'needed', 3,
    'opened_at', m.first_opened_at, 'ends_at', v_ends, 'days_left', v_left, 'notice', v_notice);
end $$;

create function public.zth_me() returns uuid
language sql stable security definer set search_path to 'public' as $$
  select id from public.influencers where user_id = auth.uid() limit 1
$$;

-- Null for a blocked email or a suspended partner, so the page and menu item stay invisible to them.
create function public.zth_my_status() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select public.zth_status_of(public.zth_me())
$$;

-- Starts the 60 days. Calling it again never restarts them.
create function public.zth_open() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_me(); v jsonb := public.zth_status_of(v_id);
begin
  if v is null then raise exception 'Zero to Hired is not available on this account'; end if;
  if v ->> 'state' = 'locked' then raise exception 'You need 3 paid people to open Zero to Hired'; end if;
  insert into public.zth_members (influencer_id, first_opened_at) values (v_id, now())
    on conflict (influencer_id) do update set first_opened_at = coalesce(zth_members.first_opened_at, now());
  return public.zth_status_of(v_id);
end $$;

create function public.zth_freeze(p_influencer uuid) returns void
language sql security definer set search_path to 'public' as $$
  insert into public.zth_frozen (influencer_id, entries) values (p_influencer, public.zth_live_entries())
  on conflict (influencer_id) do nothing
$$;

create function public.zth_list() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_me(); v_state text := public.zth_status_of(v_id) ->> 'state'; f public.zth_frozen;
begin
  if v_state = 'active' then
    return jsonb_build_object('frozen_at', null, 'entries', public.zth_live_entries());
  elsif v_state = 'ended' then
    perform public.zth_freeze(v_id);
    select * into f from public.zth_frozen where influencer_id = v_id;
    -- Entries later marked unsafe are removed even from a frozen list.
    return jsonb_build_object('frozen_at', f.frozen_at, 'entries', (
      select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements(f.entries) x
      where not exists (select 1 from public.zth_entries e
        where e.id = (x ->> 'id')::uuid and e.status = 'hidden' and e.hidden_reason in ('unsafe', 'reported'))));
  end if;
  raise exception 'Zero to Hired is not open on this account';
end $$;

-- Up to three real entries a partner can see before unlocking.
create function public.zth_previews() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if public.zth_my_status() is null then raise exception 'Not available'; end if;
  return (select coalesce(jsonb_agg(public.zth_public_entry(e)), '[]'::jsonb) from (
    select * from public.zth_entries where status = 'published' and is_preview
      and (closes_on is null or closes_on >= public.zth_today()) order by name limit 3) e);
end $$;

create function public.zth_dismiss(p_notice text) returns void
language sql security definer set search_path to 'public' as $$
  update public.zth_members set dismissed = array_append(dismissed, p_notice)
  where influencer_id = public.zth_me() and p_notice in ('ready', 'started', 'left14', 'left3', 'ended')
    and not p_notice = any (dismissed)
$$;

-- ---------------------------------------------------------------- tracker and reports

create function public.zth_require_opened() returns uuid
language plpgsql stable security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_me();
begin
  if coalesce(public.zth_status_of(v_id) ->> 'state', '') not in ('active', 'ended') then
    raise exception 'Zero to Hired is not open on this account';
  end if;
  return v_id;
end $$;

create function public.zth_track(p_entry uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_require_opened(); x jsonb;
begin
  select j into x from jsonb_array_elements(public.zth_list() -> 'entries') j where j ->> 'id' = p_entry::text;
  if x is null then raise exception 'This entry is no longer listed'; end if;
  insert into public.zth_tracker (influencer_id, entry_id, entry_name, entry_url)
  values (v_id, p_entry, x ->> 'name', x ->> 'apply_url')
  on conflict (influencer_id, entry_id) do nothing;
end $$;

-- "Did you apply?" Yes. Adds it to the tracker as applied, with a follow-up a week later.
create function public.zth_mark_applied(p_entry uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.zth_track(p_entry);
  update public.zth_tracker set status = 'applied', applied_on = public.zth_today(),
    follow_up_on = public.zth_today() + 7, updated_at = now()
  where influencer_id = public.zth_me() and entry_id = p_entry and status = 'saved';
end $$;

create function public.zth_track_update(p_id uuid, p_status text, p_applied_on date, p_follow_up_on date, p_note text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_require_opened();
begin
  update public.zth_tracker set status = p_status, applied_on = p_applied_on, follow_up_on = p_follow_up_on,
    note = nullif(trim(p_note), ''), updated_at = now()
  where id = p_id and influencer_id = v_id;
  if not found then raise exception 'Not found'; end if;
end $$;

create function public.zth_untrack(p_id uuid) returns void
language sql security definer set search_path to 'public' as $$
  delete from public.zth_tracker where id = p_id and influencer_id = public.zth_me()
$$;

create function public.zth_report(p_entry uuid, p_reason text, p_detail text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_require_opened();
begin
  insert into public.zth_reports (entry_id, influencer_id, reason, detail)
  values (p_entry, v_id, p_reason, nullif(trim(p_detail), ''))
  on conflict (entry_id, influencer_id) where resolved_at is null
    do update set reason = excluded.reason, detail = excluded.detail, created_at = now();
  -- A scam report hides the place at once, until the weekly run rechecks it.
  -- One person can do this to at most 3 places a day.
  if p_reason = 'scam' and (select count(*) from public.zth_reports where influencer_id = v_id
      and reason = 'scam' and created_at > now() - interval '1 day') <= 3 then
    update public.zth_entries set status = 'hidden', hidden_reason = 'reported'
      where id = p_entry and status = 'published';
  end if;
end $$;

-- ---------------------------------------------------------------- admin

create function public.zth_admin_members() returns table (
  influencer_id uuid, full_name text, email text, is_active boolean, blocked boolean, paid int, status jsonb)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query select i.id, i.full_name, i.email, i.is_active is not false,
      exists (select 1 from public.zth_blocked_emails b where b.email = lower(trim(i.email))),
      public.zth_paid_count(i.id), public.zth_status_of(i.id)
    from public.influencers i order by 6 desc, i.full_name;
end $$;

-- Works for an email that has no MoonTrack account yet, too.
create function public.zth_admin_block(p_email text, p_blocked boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_blocked then
    insert into public.zth_blocked_emails (email) values (lower(trim(p_email))) on conflict do nothing;
  else
    delete from public.zth_blocked_emails where email = lower(trim(p_email));
  end if;
end $$;

-- Adds or updates entries. Anything that fails a rule is held, with the reason.
-- The weekly run calls this directly (server only). link_confirmed means the page was opened and works.
create function public.zth_import(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  r jsonb; e public.zth_entries; old public.zth_entries; v_missing text[]; v_status text;
  out_rows jsonb := '[]'::jsonb; v_result text; v_why text;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    raise exception 'Import up to 500 entries at a time';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    v_why := null;
    if coalesce((r ->> 'approved')::boolean, false) is not true then
      out_rows := out_rows || jsonb_build_object('name', r ->> 'name', 'result', 'skipped', 'why', 'not approved');
      continue;
    end if;
    begin
      e := jsonb_populate_record(null::public.zth_entries, r - 'id' - 'status' - 'hidden_reason' - 'link_state'
        - 'link_note' - 'link_fails' - 'link_checked_at' - 'link_ok_at' - 'published_at' - 'created_at' - 'updated_at');
      e.no_conflict := coalesce(e.no_conflict, false);
      e.payout_confirmed := coalesce(e.payout_confirmed, false);
      e.tracks := coalesce(e.tracks, '{}');
      v_missing := public.zth_missing(e);
      v_status := case when cardinality(v_missing) = 0 then 'waiting' else 'held' end;
      select * into old from public.zth_entries x
        where x.kind = e.kind and lower(x.apply_url) = lower(trim(e.apply_url)) and lower(x.name) = lower(trim(e.name));
      if old.id is not null then
        update public.zth_reports set resolved_at = now() where entry_id = old.id and resolved_at is null;
      end if;
      if old.id is null then
        insert into public.zth_entries (link_state, kind, name, tracks, level, eligibility, proof, proof_url, no_conflict, pay,
          payout_route, payout_confirmed, requirements, apply_url, closes_on, last_checked_on, is_preview, status)
        values (case when coalesce((r ->> 'link_confirmed')::boolean, false) or coalesce((r ->> 'link_blocked')::boolean, false) then 'by_hand' else 'unchecked' end,
          e.kind, trim(e.name), e.tracks, e.level, e.eligibility, e.proof, e.proof_url, e.no_conflict, e.pay,
          e.payout_route, e.payout_confirmed, e.requirements, e.apply_url, e.closes_on, e.last_checked_on,
          coalesce(e.is_preview, false), v_status)
        returning status into v_status;
      else
        -- An import never brings back something an admin hid.
        if old.status = 'hidden' and old.hidden_reason in ('admin', 'unsafe') then
          v_status := 'hidden'; v_why := 'hidden by an admin, so it stays hidden';
        end if;
        update public.zth_entries x set tracks = e.tracks, level = e.level, eligibility = e.eligibility,
          proof = e.proof, proof_url = e.proof_url, no_conflict = e.no_conflict, pay = e.pay,
          payout_route = e.payout_route, payout_confirmed = e.payout_confirmed, requirements = e.requirements,
          closes_on = e.closes_on, last_checked_on = e.last_checked_on,
          is_preview = coalesce(e.is_preview, x.is_preview), status = v_status,
          link_state = case when coalesce((r ->> 'link_confirmed')::boolean, false) then 'by_hand' when old.link_state = 'dead' then 'unchecked' else x.link_state end,
          link_fails = case when old.link_state = 'dead' then 0 else x.link_fails end,
          link_checked_at = case when old.link_state = 'dead' then null else x.link_checked_at end
        where x.id = old.id returning status into v_status;
      end if;
      -- The site turns away automated visitors, so the card must not say the link was tested.
      if coalesce((r ->> 'link_blocked')::boolean, false) then
        update public.zth_entries x set link_state = 'by_hand', link_ok_at = null, link_note = 'This site blocks automated checks'
          where x.kind = e.kind and lower(x.apply_url) = lower(trim(e.apply_url)) and lower(x.name) = lower(trim(e.name));
      end if;
      v_result := case when old.id is null then 'added' else 'updated' end;
      if v_status = 'held' then v_why := 'missing: ' || array_to_string(v_missing, ', '); end if;
      out_rows := out_rows || jsonb_build_object('name', e.name, 'result', v_result, 'status', v_status, 'why', v_why);
    exception when others then
      out_rows := out_rows || jsonb_build_object('name', r ->> 'name', 'result', 'skipped', 'why', sqlerrm);
    end;
  end loop;
  return out_rows;
end $$;

-- The same import for an admin who uploads a file. Optional.
create function public.zth_admin_import(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return public.zth_import(p_rows);
end $$;

-- What the weekly run must look at, most urgent first.
create function public.zth_recheck_queue(p_limit int) returns table (why text, reports jsonb, entry jsonb)
language sql stable security definer set search_path to 'public' as $$
  select q.why, q.reports, to_jsonb(q.e) from (
    select e, rp.reports, case
      when rp.reports is not null then 'reported'
      when e.status = 'waiting' then 'link needs opening'
      when e.status = 'hidden' then 'too old, recheck or leave hidden'
      when e.kind = 'job' and e.last_checked_on <= public.zth_today() - 6 then 'job, weekly recheck'
      when e.last_checked_on <= public.zth_today() - 25 then 'place, monthly recheck'
      when e.link_note is not null then 'link looks odd' end as why
    from public.zth_entries e left join lateral (
      select jsonb_agg(jsonb_build_object('reason', r.reason, 'detail', r.detail)) as reports
      from public.zth_reports r where r.entry_id = e.id and r.resolved_at is null) rp on true
    where e.status in ('published', 'waiting') or e.hidden_reason in ('reported', 'stale')) q
  where q.why is not null
  order by array_position(array['reported', 'link needs opening', 'job, weekly recheck', 'link looks odd',
    'place, monthly recheck', 'too old, recheck or leave hidden'], q.why), (q.e).last_checked_on
  limit p_limit
$$;

-- The weekly run takes down a place that no longer passes.
create function public.zth_retire(p_id uuid, p_reason text) returns void
language sql security definer set search_path to 'public' as $$
  update public.zth_reports set resolved_at = now() where entry_id = p_id and resolved_at is null;
  update public.zth_entries set status = 'hidden', hidden_reason = p_reason where id = p_id;
$$;

-- ---------------------------------------------------------------- automatic checks (server only)

-- Links not tested in the last 3 days. Hidden and held entries are left alone.
create function public.zth_links_due(p_limit int, p_all boolean) returns table (id uuid, apply_url text)
language sql stable security definer set search_path to 'public' as $$
  select e.id, e.apply_url from public.zth_entries e
  where e.status in ('published', 'waiting')
    and (p_all or e.link_checked_at is null or e.link_checked_at < now() - interval '71 hours')
  order by e.link_checked_at nulls first limit p_limit
$$;

-- result: ok | dead (page is gone) | down (site did not answer) | blocked (site refuses automatic checks)
create function public.zth_record_link(p_id uuid, p_result text, p_note text) returns text
language plpgsql security definer set search_path to 'public' as $$
declare e public.zth_entries; v_status text;
begin
  select * into e from public.zth_entries where id = p_id and status in ('published', 'waiting') for update;
  if e.id is null then return null; end if;
  if e.closes_on < public.zth_today() then
    update public.zth_entries set status = 'hidden', hidden_reason = 'closed' where id = p_id;
    return 'hidden';
  end if;
  if p_result = 'ok' then
    update public.zth_entries set link_state = 'ok', link_note = p_note, link_fails = 0,
      link_checked_at = now(), link_ok_at = now(), status = 'published' where id = p_id returning status into v_status;
  elsif p_result = 'blocked' then
    -- Cannot tell either way: a live entry stays, a new one waits for a person to open the link.
    update public.zth_entries set link_note = p_note, link_checked_at = now() where id = p_id returning status into v_status;
  elsif p_result = 'dead' or e.link_fails >= 1 then
    update public.zth_entries set link_state = 'dead', link_note = p_note, link_fails = e.link_fails + 1,
      link_checked_at = now(), status = 'hidden', hidden_reason = 'dead_link' where id = p_id returning status into v_status;
  else
    -- First time the site did not answer: try again tomorrow before hiding it.
    update public.zth_entries set link_note = p_note, link_fails = 1,
      link_checked_at = now() - interval '50 hours' where id = p_id returning status into v_status;
  end if;
  return v_status;
end $$;

-- Daily tidy-up: hide closed jobs and freeze the list for members whose 60 days just ended.
create function public.zth_daily() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int; m record;
begin
  update public.zth_entries set status = 'hidden', hidden_reason = 'closed'
    where status in ('published', 'waiting') and closes_on < public.zth_today();
  get diagnostics n = row_count;
  -- If nobody rechecks a listing, it comes down by itself instead of going out of date.
  update public.zth_entries set status = 'hidden', hidden_reason = 'stale' where status = 'published'
    and last_checked_on < public.zth_today() - case when kind = 'job' then 14 else 60 end;
  for m in select influencer_id from public.zth_members z where first_opened_at + interval '60 days' <= now()
      and not exists (select 1 from public.zth_frozen f where f.influencer_id = z.influencer_id) loop
    perform public.zth_freeze(m.influencer_id);
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------- who may call what

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'zth\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.proname in ('zth_my_status', 'zth_open', 'zth_list', 'zth_previews', 'zth_dismiss', 'zth_track',
        'zth_track_update', 'zth_mark_applied', 'zth_untrack', 'zth_report', 'zth_admin_members', 'zth_admin_block',
        'zth_admin_import', 'zth_missing', 'zth_today') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
-- Zero to Hired: where the work is, how much experience it asks for, and honest counts for team testers.
create table if not exists public.zth_testers (
  email text primary key check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);
alter table public.zth_testers enable row level security;
revoke all on public.zth_testers from public, anon, authenticated;
grant all on public.zth_testers to service_role;

alter table public.zth_entries
  add column region text check (region in ('nigeria', 'international')),
  add column experience text check (length(experience) <= 40);

-- Real payments only. A tester's count is never padded, so it always agrees with Home.
create or replace function public.zth_paid_count(p_influencer uuid) returns int
language sql stable security definer set search_path to 'public' as $$
  select count(distinct coalesce(p.conversion_id, p.id))::int
  from public.payments p left join public.conversions c on c.id = p.conversion_id
  where p.influencer_id = p_influencer
    and p.status = 'confirmed'
    and p.payment_date >= timestamptz '2026-12-26 00:00:00+01'
    and coalesce(c.same_as_partner, false) = false
$$;

create or replace function public.zth_status_of(p_influencer uuid) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare
  m public.zth_members;
  v_paid int; v_ends timestamptz; v_state text; v_left int; v_notice text; v_test boolean;
begin
  if not exists (select 1 from public.influencers i where i.id = p_influencer and i.is_active is not false
      and not exists (select 1 from public.zth_blocked_emails b where b.email = lower(trim(i.email)))) then
    return null;
  end if;
  select z.* into m from public.zth_members z where z.influencer_id = p_influencer;
  v_paid := public.zth_paid_count(p_influencer);
  v_test := v_paid < 3 and exists (select 1 from public.influencers i
    join public.zth_testers t on t.email = lower(trim(i.email)) where i.id = p_influencer);
  v_ends := m.first_opened_at + interval '60 days';
  v_state := case
    when m.first_opened_at is not null and now() < v_ends then 'active'
    when m.first_opened_at is not null then 'ended'
    when v_paid >= 3 or v_test then 'ready'
    else 'locked' end;
  v_left := case when v_state = 'active' then ceil(extract(epoch from v_ends - now()) / 86400)::int end;
  v_notice := case
    when v_state = 'ready' then 'ready'
    when v_state = 'ended' then 'ended'
    when v_left <= 3 then 'left3'
    when v_left <= 14 then 'left14'
    when v_state = 'active' and v_left >= 58 then 'started' end;
  if v_notice = any (coalesce(m.dismissed, '{}')) then v_notice := null; end if;
  return jsonb_build_object('state', v_state, 'paid', v_paid, 'needed', 3, 'test', v_test,
    'opened_at', m.first_opened_at, 'ends_at', v_ends, 'days_left', v_left, 'notice', v_notice);
end $$;

create or replace function public.zth_public_entry(e public.zth_entries) returns jsonb
language sql stable set search_path to 'public' as $$
  select jsonb_build_object(
    'id', e.id, 'kind', e.kind, 'name', e.name, 'tracks', e.tracks, 'level', e.level,
    'region', e.region, 'experience', e.experience,
    'eligibility', e.eligibility, 'proof', e.proof, 'proof_url', e.proof_url, 'pay', e.pay,
    'payout_route', e.payout_route, 'payout_confirmed', e.payout_confirmed,
    'requirements', e.requirements, 'apply_url', e.apply_url, 'closes_on', e.closes_on,
    'last_checked_on', e.last_checked_on, 'link_ok_at', e.link_ok_at)
$$;

create or replace function public.zth_missing(e public.zth_entries) returns text[]
language sql stable set search_path to 'public' as $$
  select array_remove(array[
    case when cardinality(e.tracks) = 0 then 'track' end,
    case when e.level is null then 'level' end,
    case when e.region is null then 'Nigeria or International' end,
    case when coalesce(trim(e.experience), '') = '' then 'experience asked for' end,
    case when e.kind = 'job' and e.name ~* '\m(senior|sr|lead(?! gen)|principal|head of|director|chief|staff)\M' then 'entry or mid level title' end,
    case when e.eligibility is null then 'who can apply' end,
    case when coalesce(trim(e.proof), '') = '' then 'eligibility proof' end,
    case when e.proof_url is null then 'proof page link' end,
    case when not e.no_conflict then 'no conflicting page confirmed' end,
    case when e.payout_confirmed and coalesce(trim(e.payout_route), '') = '' then 'payment route' end,
    case when coalesce(trim(e.requirements), '') = '' then 'requirements' end,
    case when e.last_checked_on is null then 'date checked' end,
    case when e.last_checked_on > public.zth_today() then 'date checked is in the future' end,
    case when e.closes_on < public.zth_today() then 'closing date has passed' end
  ], null)
$$;

-- Teach the import about the two new columns. Everything else in it stays the same.
do $$
declare d text := pg_get_functiondef('public.zth_import(jsonb)'::regprocedure); o text := d;
begin
  d := replace(d, 'requirements, apply_url, closes_on, last_checked_on, is_preview, status)', 'requirements, apply_url, region, experience, closes_on, last_checked_on, is_preview, status)');
  d := replace(d, 'e.requirements, e.apply_url, e.closes_on,', 'e.requirements, e.apply_url, e.region, e.experience, e.closes_on,');
  d := replace(d, 'closes_on = e.closes_on, last_checked_on', 'region = e.region, experience = e.experience, closes_on = e.closes_on, last_checked_on');
  if length(d) <> length(o) + 20 + 24 + 46 then raise exception 'import not updated as expected: %', length(d) - length(o); end if;
  execute d;
end $$;
-- Zero to Hired stage two: one CV draft per person. Private: not even an admin page can read it.
create table public.zth_cvs (
  influencer_id uuid primary key references public.influencers (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.zth_cvs enable row level security;
revoke all on public.zth_cvs from public, anon, authenticated;
grant all on public.zth_cvs to service_role;

-- 'testers' until the owner approves it, then 'everyone'. One word to change, no new release.
create table public.zth_switches (name text primary key, value text not null);
alter table public.zth_switches enable row level security;
revoke all on public.zth_switches from public, anon, authenticated;
grant all on public.zth_switches to service_role;
insert into public.zth_switches values ('cv_builder', 'testers');

-- The CV builder is for people who have started Zero to Hired. It stays after the 60 days.
create function public.zth_cv_owner() returns uuid
language plpgsql stable security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_me();
begin
  if coalesce(public.zth_status_of(v_id) ->> 'state', '') not in ('active', 'ended') then return null; end if;
  if (select value from public.zth_switches where name = 'cv_builder') = 'everyone'
    or exists (select 1 from public.influencers i join public.zth_testers t on t.email = lower(trim(i.email)) where i.id = v_id)
  then return v_id; end if;
  return null;
end $$;

-- Null when this person cannot use it, so the page and its link stay invisible to them.
create function public.zth_cv_get() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select case when o.id is null then null else jsonb_build_object(
    'data', c.data, 'updated_at', c.updated_at, 'name', i.full_name, 'email', i.email) end
  from (select public.zth_cv_owner() as id) o
  left join public.zth_cvs c on c.influencer_id = o.id
  left join public.influencers i on i.id = o.id
$$;

create function public.zth_cv_save(p_data jsonb) returns timestamptz
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_cv_owner(); v_at timestamptz := now();
begin
  if v_id is null then raise exception 'The CV builder is not open on this account'; end if;
  insert into public.zth_cvs (influencer_id, data, updated_at) values (v_id, p_data, v_at)
    on conflict (influencer_id) do update set data = excluded.data, updated_at = excluded.updated_at;
  return v_at;
end $$;

create function public.zth_cv_delete() returns void
language sql security definer set search_path to 'public' as $$
  delete from public.zth_cvs where influencer_id = public.zth_me()
$$;

revoke all on function public.zth_cv_owner(), public.zth_cv_get(), public.zth_cv_save(jsonb), public.zth_cv_delete() from public, anon, authenticated;
grant execute on function public.zth_cv_owner(), public.zth_cv_get(), public.zth_cv_save(jsonb), public.zth_cv_delete() to service_role;
grant execute on function public.zth_cv_get(), public.zth_cv_save(jsonb), public.zth_cv_delete() to authenticated;
-- Zero to Hired stage three: a portfolio page people can share.
-- The draft is private. Only what they publish can be read by the public, through one function.
create table public.zth_portfolios (
  influencer_id uuid primary key references public.influencers (id) on delete cascade,
  slug text unique check (slug ~ '^[a-z0-9]{3,40}$'),
  -- The folder for their pictures. Random, so the public page never reveals an account id.
  folder uuid not null unique default gen_random_uuid(),
  draft jsonb check (draft is null or (jsonb_typeof(draft) = 'object' and pg_column_size(draft) <= 60000)),
  published jsonb check (published is null or (jsonb_typeof(published) = 'object' and pg_column_size(published) <= 60000)),
  published_at timestamptz,
  -- Set by the owner of MoonTrack if a page breaks the rules. It then cannot be seen or published again.
  taken_down boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.zth_portfolios enable row level security;
revoke all on public.zth_portfolios from public, anon, authenticated;
grant all on public.zth_portfolios to service_role;
insert into public.zth_switches values ('portfolio', 'testers') on conflict do nothing;

create function public.zth_pf_owner() returns uuid
language plpgsql stable security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_me();
begin
  if coalesce(public.zth_status_of(v_id) ->> 'state', '') not in ('active', 'ended') then return null; end if;
  if (select value from public.zth_switches where name = 'portfolio') = 'everyone'
    or exists (select 1 from public.influencers i join public.zth_testers t on t.email = lower(trim(i.email)) where i.id = v_id)
  then return v_id; end if;
  return null;
end $$;

-- For the link on the Zero to Hired page. Null when this person cannot use it.
create function public.zth_pf_line() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select case when o.id is null then null else jsonb_build_object(
    'started', p.draft is not null, 'slug', p.slug, 'live', p.published is not null and not p.taken_down) end
  from (select public.zth_pf_owner() as id) o left join public.zth_portfolios p on p.influencer_id = o.id
$$;

-- Everything the editor needs, with their CV so nothing has to be typed twice.
create function public.zth_pf_open() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_pf_owner();
begin
  if v_id is null then return null; end if;
  insert into public.zth_portfolios (influencer_id) values (v_id) on conflict do nothing;
  return (select jsonb_build_object('draft', p.draft, 'published', p.published, 'published_at', p.published_at,
      'slug', p.slug, 'folder', p.folder, 'taken_down', p.taken_down, 'name', i.full_name, 'email', i.email,
      'cv', (select c.data from public.zth_cvs c where c.influencer_id = v_id))
    from public.zth_portfolios p join public.influencers i on i.id = p.influencer_id where p.influencer_id = v_id);
end $$;

create function public.zth_pf_save(p_data jsonb) returns timestamptz
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_pf_owner();
begin
  if v_id is null then raise exception 'The portfolio builder is not open on this account'; end if;
  insert into public.zth_portfolios (influencer_id, draft) values (v_id, p_data)
    on conflict (influencer_id) do update set draft = excluded.draft, updated_at = now();
  return now();
end $$;

-- Puts the page online. The link is made once and never changes after that.
-- Email and WhatsApp are taken from the draft, and only when "show" is on, so a page can never carry them by mistake.
create function public.zth_pf_publish(p_draft jsonb, p_page jsonb, p_slug text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := public.zth_pf_owner(); v_row public.zth_portfolios; v_page jsonb; v_slug text; v_try int := 0;
begin
  if v_id is null then raise exception 'The portfolio builder is not open on this account'; end if;
  perform public.zth_pf_save(p_draft);
  select * into v_row from public.zth_portfolios where influencer_id = v_id for update;
  if v_row.taken_down then raise exception 'This page was taken down. Please contact the MTL team.'; end if;
  if jsonb_typeof(p_page) is distinct from 'object' or coalesce(trim(p_page ->> 'name'), '') = ''
    or coalesce(jsonb_typeof(p_page -> 'projects'), '') <> 'array' or jsonb_array_length(p_page -> 'projects') = 0 then
    raise exception 'Add your name and at least one project first';
  end if;
  v_page := p_page - 'email' - 'whatsapp';
  if p_draft -> 'showEmail' = 'true'::jsonb and coalesce(trim(p_draft ->> 'email'), '') <> '' then
    v_page := v_page || jsonb_build_object('email', trim(p_draft ->> 'email'));
  end if;
  if p_draft -> 'showWhatsapp' = 'true'::jsonb and coalesce(p_page ->> 'whatsapp', '') ~ '^[0-9]{10,15}$' then
    v_page := v_page || jsonb_build_object('whatsapp', p_page ->> 'whatsapp');
  end if;
  v_slug := v_row.slug;
  if v_slug is null then
    v_slug := left(regexp_replace(lower(coalesce(p_slug, '')), '[^a-z0-9]', '', 'g'), 30);
    if length(v_slug) < 3 then v_slug := 'portfolio' || floor(1000 + random() * 9000)::int; end if;
    while exists (select 1 from public.zth_portfolios where slug = v_slug) loop
      v_try := v_try + 1;
      if v_try > 40 then raise exception 'Could not make a link. Please try again.'; end if;
      v_slug := left(regexp_replace(v_slug, '[0-9]+$', ''), 30) || floor(10 + random() * (90 * v_try))::int;
    end loop;
  end if;
  update public.zth_portfolios set slug = v_slug, published = v_page, published_at = now(), updated_at = now()
    where influencer_id = v_id;
  return jsonb_build_object('slug', v_slug, 'published', v_page, 'published_at', now());
end $$;

-- Takes the page offline. The draft and the link stay theirs.
create function public.zth_pf_unpublish() returns void
language sql security definer set search_path to 'public' as $$
  update public.zth_portfolios set published = null, published_at = null, updated_at = now()
  where influencer_id = public.zth_me()
$$;

-- The only thing a visitor can call: one published page, by its link.
create function public.zth_pf_public(p_slug text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select p.published from public.zth_portfolios p join public.influencers i on i.id = p.influencer_id
  where p.slug = lower(p_slug) and p.published is not null and not p.taken_down and i.is_active is not false
$$;

-- True when a picture belongs in this person's own folder.
create function public.zth_pf_my_folder(p_path text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.zth_portfolios where influencer_id = public.zth_pf_owner() and folder::text = split_part(p_path, '/', 1))
    and p_path ~ '^[0-9a-f-]{36}/[a-z0-9]{6,40}\.jpg$'
$$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.proname like 'zth\_pf\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.proname <> 'zth_pf_owner' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
  grant execute on function public.zth_pf_public(text) to anon;
end $$;
