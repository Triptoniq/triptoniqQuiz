-- TripToniq quiz database. Paste into Supabase -> SQL Editor -> Run. Safe to run again.
-- FIRST create your admin login: Authentication -> Users -> Add user (tick Auto Confirm).
do $$ begin
  if not exists (select 1 from auth.users) then
    raise exception 'Create your admin user first: Authentication -> Users -> Add user. Then run this again.';
  end if;
end $$;

create extension if not exists pg_net; -- lets the database call the Traveller's form

create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);

create table if not exists public.customers (
  id text primary key,
  name text not null,
  mobile text not null,
  email text,
  timeline text,
  "marketingConsent" boolean,
  score int, correct int, incorrect int, skipped int,
  "voucherCategory" text,
  "voucherCode" text not null unique,
  "voucherValue" text,
  "voucherTerms" text,
  "expiresAt" timestamptz,
  "playedAt" timestamptz default now()
);

create table if not exists public.settings (id int primary key check (id = 1), config jsonb not null);

insert into public.settings as cur values (1, replace('{
  "domestic": {
    "prefix": "TQD", "value": "₹5,000 OFF", "value4": "₹2,500 OFF", "validUntil": "2027-04-30",
    "terms": "• Valid on domestic holiday packages above ₹30,000. Not exchangeable for cash.{TNC}",
    "terms4": "• Valid on domestic holiday packages above ₹25,000. Not exchangeable for cash.{TNC}"
  },
  "international": {
    "prefix": "TQI", "value": "₹10,000 OFF", "value4": "₹4,000 OFF", "validUntil": "2027-04-30",
    "terms": "• Valid on international holiday packages above ₹75,000. Not exchangeable for cash.{TNC}",
    "terms4": "• Valid on international holiday packages above ₹75,000. Not exchangeable for cash.{TNC}"
  },
  "whatsappEnabled": false,
  "whatsappCountryCode": "91"
}', '{TNC}', '\n• One coupon can be redeemed per travel land package/ TripToniq’s group trip, irrespective of the number of travellers.\n• Valid till 6 months (30.04.2027)\n• Cannot be combined with any other ongoing offer or discount.\n• Each coupon can be used only once by the coupon holder.\n• Once redeemed, the coupon cannot be refunded or reinstated under any circumstances.')::jsonb)
-- Databases from before "validUntil" get the new date and terms once; values and prefixes are kept.
on conflict (id) do update set config = cur.config || jsonb_build_object(
  'domestic', (excluded.config->'domestic') || ((cur.config->'domestic') - 'terms' - 'terms4'),
  'international', (excluded.config->'international') || ((cur.config->'international') - 'terms' - 'terms4'))
where not (cur.config->'domestic') ? 'validUntil';

-- The first account in the project is the admin. Later sign-ups get no access.
insert into public.admins
select id from auth.users where not exists (select 1 from public.admins) order by created_at limit 1;

-- Players can read nothing; only admins can see customers and settings.
alter table public.admins enable row level security;
alter table public.customers enable row level security;
alter table public.settings enable row level security;
revoke all on public.admins, public.customers, public.settings from anon, authenticated;
grant select on public.admins to authenticated;
grant select, insert on public.customers to authenticated;
grant select, update on public.settings to authenticated;

drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "admins only" on public.customers;
create policy "admins only" on public.customers to authenticated
  using (exists (select 1 from public.admins)) with check (exists (select 1 from public.admins));
drop policy if exists "admins only" on public.settings;
create policy "admins only" on public.settings to authenticated
  using (exists (select 1 from public.admins)) with check (exists (select 1 from public.admins));

-- The only thing players can do: claim one voucher per game and per mobile number.
-- ponytail: the quiz runs in the browser, so the score is trusted. Mark answers here if people cheat.
create or replace function public.claim_voucher(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := (select config from public.settings where id = 1);
  cat text := p->>'preference';
  s jsonb := cfg->cat;
  right_answers int := (p->>'correct')::int;
  c public.customers;
  code text;
  bytes bytea;
begin
  if (cat in ('domestic', 'international')
      and length(p->>'id') between 32 and 64
      and length(trim(p->>'name')) between 2 and 80
      and p->>'mobile' ~ '^\+?\d{10,15}$'
      and length(coalesce(p->>'email', '')) <= 120
      and length(p->>'timeline') <= 40
      and right_answers in (4, 5)
      and (p->>'score')::int between 0 and 100
      and (p->>'skipped')::int between 0 and 2) is not true then
    raise exception 'Please check your details and try again.';
  end if;

  perform pg_advisory_xact_lock(7411); -- one claim at a time, so double taps can't both win

  -- Same game retried after a dropped connection: hand back the same voucher.
  select * into c from public.customers where id = p->>'id';
  if not found then
    if exists (select 1 from public.customers
               where regexp_replace(mobile, '^\+?91(?=\d{10}$)', '') = regexp_replace(p->>'mobile', '^\+?91(?=\d{10}$)', '')) then
      raise exception 'This mobile number has already claimed a voucher. Please ask our team for help.';
    end if;

    loop -- no 0/O/1/I so codes are easy to read out
      bytes := uuid_send(gen_random_uuid());
      code := (s->>'prefix') || (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(bytes, i) % 32 + 1, 1), '')
                                        from generate_series(0, 5) i);
      exit when not exists (select 1 from public.customers where "voucherCode" = code);
    end loop;

    insert into public.customers values (
      p->>'id', trim(p->>'name'), p->>'mobile', trim(p->>'email'), p->>'timeline', coalesce((p->>'consent')::boolean, false),
      (p->>'score')::int, right_answers, 5 - right_answers, (p->>'skipped')::int,
      cat, code,
      case right_answers when 5 then s->>'value' else s->>'value4' end,
      case right_answers when 5 then s->>'terms' else s->>'terms4' end,
      ((s->>'validUntil')::date + time '23:59') at time zone 'Asia/Kolkata', now()
    ) returning * into c;

    -- Also send it to the Traveller's form (google/Quiz.gs). Skipped until quiz_form_url is set; never blocks the voucher.
    begin
      perform net.http_post(url := v.decrypted_secret, body := to_jsonb(c), timeout_milliseconds := 30000)
      from vault.decrypted_secrets v where v.name = 'quiz_form_url';
    exception when others then raise warning 'Traveller form: %', sqlerrm;
    end;
  end if;

  return to_jsonb(c) || jsonb_build_object(
    'whatsappEnabled', cfg->'whatsappEnabled', 'whatsappCountryCode', cfg->'whatsappCountryCode');
end $$;
revoke execute on function public.claim_voucher(jsonb) from public;
grant execute on function public.claim_voucher(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
