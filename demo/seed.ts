// Made-up people and places for the test copy. Nothing here is real.
export const SCENARIOS = [
  ['zero', '0 of 3 paid'],
  ['locked', '1 of 3 paid'],
  ['two', '2 of 3 paid'],
  ['ready', '3 of 3 paid, not started yet'],
  ['early', '3 paid before Boxing Day'],
  ['active', 'Opened 5 days ago'],
  ['left14', '14 days left'],
  ['left3', '3 days left'],
  ['ended', '60 days ended'],
  ['none', 'Blocked email (hidden)'],
  ['admin', 'Admin'],
] as const

export const base = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create table admins (id uuid primary key default gen_random_uuid(), user_id uuid unique, full_name text, email text);
create table influencers (id uuid primary key, user_id uuid, full_name text, email text, ref_code text, commission_rate numeric default 15,
  is_active boolean default true, created_at timestamptz default now() - interval '20 days', bank_name text, account_number text, account_name text);
create table referral_links (id uuid primary key default gen_random_uuid(), influencer_id uuid, ref_code text, target_url text default 'https://www.moontechlife.com/scholarship', click_count int, is_active boolean default true, created_at timestamptz default now());
create table conversions (id uuid primary key default gen_random_uuid(), influencer_id uuid, ref_code text, student_name text, student_email text, registered_at timestamptz default now(), payment_status text, same_as_partner boolean not null default false);
create table payments (id uuid primary key default gen_random_uuid(), conversion_id uuid, influencer_id uuid, amount numeric default 17500, commission_earned numeric default 2625, payment_date timestamptz default now(), payment_method text, transaction_ref text, status text default 'confirmed');
create table payouts (id uuid primary key default gen_random_uuid(), influencer_id uuid, amount numeric, payout_date timestamptz default now(), method text, reference text, status text, note text);
create table app_settings (key text primary key, value text, updated_at timestamptz default now());
create table referral_code_aliases (old_code text, ref_code text);
create table past_clicks (influencer_id uuid, program text, clicks int);
create table past_conversions (id uuid, influencer_id uuid, program text, student_name text, registered_at timestamptz, payment_status text);
create table past_payments (id uuid, influencer_id uuid, program text, commission_earned numeric, amount numeric, status text);
create table past_payouts (id uuid, influencer_id uuid, program text, amount numeric, status text);
create function is_admin() returns boolean language sql stable security definer set search_path to 'public' as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;
create function me_id() returns uuid language sql stable security definer set search_path to 'public' as $$ select id from influencers where user_id = auth.uid() $$;
do $$ declare t text; begin
  foreach t in array array['referral_links','conversions','payments','payouts','past_clicks','past_conversions','past_payments','past_payouts'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy own on %I for select using (influencer_id = me_id() or is_admin())', t);
  end loop; end $$;
alter table influencers enable row level security; create policy own on influencers for select using (user_id = auth.uid() or is_admin());
alter table admins enable row level security; create policy own on admins for select using (user_id = auth.uid());
grant select on all tables in schema public to authenticated;
insert into app_settings values ('course_fee','17500'), ('course_name','100 Days Tech Challenge');
`

const U = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
export const USER = U(1)
export const ADMIN = U(9)
const ME = U(101)

const ALL = `{product-design,web-development,data-analysis,cybersecurity,digital-marketing,ai-automation,video-editing}`
type E = [
  kind: string,
  name: string,
  tracks: string,
  level: string,
  elig: string,
  pay: string | null,
  route: string | null,
  confirmed: boolean,
  needs: string,
  slug: string,
  state: string,
  preview?: boolean,
]
const entries: E[] = [
  ['place', 'Test Freelance Platform', ALL, 'beginner', 'worldwide', 'Set per job', 'Pays into a Nigerian bank account', true, 'A complete profile, two samples and a short proposal for each job.', 'platform', 'ok', true],
  ['place', 'Test Design Agency', '{product-design}', 'beginner', 'africa', null, 'Ask which payment service they use', false, 'A portfolio link with two projects and a short introduction.', 'design', 'ok', true],
  ['job', 'Junior Product Designer, Test Fintech', '{product-design}', 'beginner', 'nigeria', '₦250,000 a month', 'Nigerian bank transfer', true, 'One finished mobile app project and a CV.', 'fintech', 'ok'],
  ['place', 'Test Developer Network', '{web-development}', 'experienced', 'africa', null, null, false, 'Three years of work, including personal projects, and a skills test.', 'devs', 'ok', true],
  ['place', 'Test Data Contests', '{data-analysis,ai-automation}', 'beginner', 'worldwide', 'Prizes from $100', 'Bank transfer', true, 'An account and a submitted solution. You are paid only if you place.', 'data', 'ok'],
  ['job', 'Short-Form Video Editor, Test Media', '{video-editing}', 'beginner', 'worldwide', '$25 a video', null, false, 'Three short edits made from existing footage.', 'video', 'ok'],
  ['place', 'Test Bug Reports Programme', '{cybersecurity}', 'experienced', 'worldwide', 'Set per report', 'Bank transfer in dollars', true, 'A signed tax form and a valid security report.', 'bugs', 'ok'],
  ['place', 'Test Marketing Collective', '{digital-marketing}', 'beginner', 'nigeria', '₦120,000 to ₦180,000 a month', 'Nigerian bank transfer', true, 'One campaign you ran, even for yourself, with the results.', 'marketing', 'ok'],
  ['place', 'Test Automation Marketplace', '{ai-automation}', 'experienced', 'worldwide', 'You set the price', null, false, 'Three approved templates before you can sell.', 'automation', 'unchecked'],
  ['job', 'Data Assistant, Test Logistics', '{data-analysis}', 'beginner', 'nigeria', null, 'Nigerian bank transfer', true, 'A cleaned spreadsheet and a one-page summary.', 'dead-link', 'unchecked'],
]

const paidAt = (day: number, early: boolean) => `2026-12-${(early ? 20 : 26) + (day % 3)}T${early ? '10' : '0' + day}:00:00Z`

/** With `real`, the checked list is loaded through the same import the weekly run uses. */
export function seed(s: string, real?: { name: string; kind: string }[]) {
  const paid = { zero: 0, none: 2, locked: 1, two: 2 }[s] ?? 3
  const opened: Record<string, number> = { active: 5, left14: 46.5, left3: 57.5, ended: 61 }
  const q = (v: unknown) => (v === null ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
  let sql = `
insert into admins (user_id, full_name, email) values ('${ADMIN}', 'Test Admin', 'admin@test.example');
insert into influencers (id, user_id, full_name, email, ref_code, bank_name, account_number, account_name) values
 ('${ME}', '${USER}', 'Ada Test', 'ada@test.example', 'ADA-TEST', 'Test Bank', '0000001234', 'Ada Test'),
 ('${U(102)}', '${U(2)}', 'Ben Sample', 'ben@test.example', 'BEN-TEST', null, null, null),
 ('${U(103)}', '${U(3)}', 'Chi Example', 'chi@test.example', 'CHI-TEST', null, null, null);
insert into referral_links (influencer_id, ref_code, click_count) values ('${ME}', 'ADA-TEST', 42), ('${U(102)}', 'BEN-TEST', 9), ('${U(103)}', 'CHI-TEST', 3);
insert into conversions (influencer_id, ref_code, student_name, payment_status, registered_at) values ('${ME}', 'ADA-TEST', 'Waiting Person', 'pending', '2026-12-26T08:00Z');
`
  for (let i = 0; i < paid; i++) {
    const c = U(200 + i)
    sql += `insert into conversions (id, influencer_id, ref_code, student_name, payment_status, registered_at) values ('${c}', '${ME}', 'ADA-TEST', 'Test Person ${i + 1}', 'paid', '${paidAt(i, s === 'early')}');
insert into payments (conversion_id, influencer_id, payment_date) values ('${c}', '${ME}', '${paidAt(i, s === 'early')}');`
  }
  if (real) sql += `select zth_import('${JSON.stringify(real).replace(/'/g, "''")}'::jsonb);`
  else for (const [kind, name, tracks, level, elig, pay, route, ok, needs, slug, state, prev] of entries)
    sql += `insert into zth_entries (kind, name, tracks, level, region, experience, eligibility, proof, proof_url, no_conflict, pay, payout_route, payout_confirmed, requirements, apply_url, last_checked_on, is_preview, status, link_state, link_checked_at, link_ok_at) values
 (${[kind, name, tracks, level, elig === 'nigeria' ? 'nigeria' : 'international', level === 'beginner' ? 'No years asked' : '2 years', elig].map(q).join()}, 'Made-up example: the page says people in ${elig === 'nigeria' ? 'Nigeria' : elig === 'africa' ? 'Africa' : 'any country'} can apply.', 'https://example.com/${slug}/who-can-apply', true, ${q(pay)}, ${q(route)}, ${ok}, ${q(needs)}, 'https://example.com/${slug}', least(zth_today(), '2026-12-26'::date), ${!!prev}, 'waiting', '${state}', ${state === 'ok' ? 'now(), now()' : 'null, null'});`
  if (!real) sql += `insert into zth_entries (kind, name, tracks, apply_url, status) values ('place', 'Test Studio with no proof yet', '{product-design}', 'https://example.com/held', 'held');`
  if (opened[s]) sql += `insert into zth_members (influencer_id, first_opened_at) values ('${ME}', now() - interval '${opened[s]} days');`
  if (opened[s]) sql += `insert into zth_testers (email) values ('ada@test.example');`
  if (s === 'none') sql += `insert into zth_blocked_emails (email) values ('ada@test.example');`
  const [one, two] = real ? [real[0].name, real[7].name].map((n) => n.replace(/'/g, "''")) : ['Test Freelance Platform', 'Test Design Agency']
  if (opened[s])
    sql += `insert into zth_tracker (influencer_id, entry_id, entry_name, entry_url, status, applied_on, follow_up_on, note)
 select '${ME}', id, name, apply_url, 'applied', zth_today() - 7, zth_today(), 'Sent my portfolio link.' from zth_entries where name = '${two}';
insert into zth_tracker (influencer_id, entry_id, entry_name, entry_url) select '${ME}', id, name, apply_url from zth_entries where name = '${one}';`
  if (s === 'admin' && !real)
    sql += `insert into zth_reports (entry_id, influencer_id, reason, detail) select id, '${ME}', 'not_nigeria', 'They told me Nigeria is not on their list.' from zth_entries where name = 'Test Bug Reports Programme';`
  return sql
}
