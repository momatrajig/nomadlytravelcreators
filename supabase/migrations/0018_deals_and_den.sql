-- 0018: deal engine tables (build sheet sections 3, 6b, 6d) and The Den.
-- Trip collections live in lib/growth/collections.ts; the collections table from 0003 is creator storefront bands.
-- Every table has row level security on; the server writes with the service role.

alter table hotels add column if not exists google_rating numeric, add column if not exists google_reviews int, add column if not exists star_class numeric;
alter table destinations add column if not exists vibe_tags text[], add column if not exists climate_by_month jsonb, add column if not exists season_by_month jsonb, add column if not exists utc_offset numeric;

create table if not exists events (id bigserial primary key, storefront text, device_id text, user_id uuid, kind text check (kind in ('search','open','book')), city_id text, ebc_id text, check_in date, nights int, adults int, created_at timestamptz default now());
create table if not exists recent_searches (id bigserial primary key, user_id uuid, kind text, city_id text, ebc_id text, check_in date, nights int, adults int, last_price numeric, last_price_at timestamptz, searched_at timestamptz default now());
create table if not exists reader_profile (user_id uuid primary key, tier text, band_low numeric, band_high numeric, trip_type text, trip_type_source text, followed_experts text[] default '{}', last_expert_visit jsonb, events_count int default 0, updated_at timestamptz default now());

create table if not exists trends_raw (country text, keyword text, day date, value numeric, primary key (country, keyword, day));
create table if not exists city_trends (country text, city_id text, m1 numeric, m2 numeric, m3 numeric, w1 numeric, score numeric, computed_at timestamptz default now());
create table if not exists price_history (ebc_id text, night date, adults int, our_price numeric, recorded_on date, primary key (ebc_id, night, adults, recorded_on));

create table if not exists deal_scores (ebc_id text, check_in date, nights int, adults int, cost numeric, ota_price numeric, ota_source text, ota_age_hours numeric, beat_price numeric, flash_price numeric, save_pct numeric, b_score numeric, demand numeric, margin_pts numeric, terms_pts numeric, deal_score numeric, fox_match numeric, computed_at timestamptz default now());
create table if not exists deal_feed (storefront text, country text, tier text, row_key text, position int, ebc_id text, check_in date, nights int, public_price numeric, member_price numeric, badge text, reason_line text, built_at timestamptz default now());
create table if not exists flash_deals (id bigserial primary key, ebc_id text, check_in date, nights int, flash_price numeric, kind text check (kind in ('flash','deal_of_week')), starts_at timestamptz, ends_at timestamptz, status text);
create table if not exists flash_ledger (booking_id text primary key, flash_id bigint, given_up numeric, week date);
create table if not exists parity_list (ebc_id text, chain text, reason text, added_at timestamptz default now());

create table if not exists occasions (id bigserial primary key, kind text check (kind in ('holiday','moving_holiday','event','theme','season')), name text, country text, city_id text, venue_lat numeric, venue_lng numeric, starts_on date, ends_on date, expected boolean default false, dream_on date, plan_on date, book_on date, closes_on date, source text);

create table if not exists landmarks (id bigserial primary key, city_id text, name text, place_id text, lat numeric, lng numeric, rating numeric, review_count int, review_count_prev int, score numeric, trending boolean default false, refreshed_on date);
create table if not exists areas (id bigserial primary key, city_id text, name text, outline jsonb, suits_line text);
create table if not exists hotel_poi (ebc_id text, poi_kind text, poi_name text, landmark_id bigint, area_id bigint, metres int, walk_minutes int);
create table if not exists review_summary (ebc_id text primary key, guest_score numeric, review_count int, sentiment jsonb, score_solo numeric, score_couple numeric, score_family numeric, score_group numeric, counts_by_type jsonb, quote text, quote_name text, quote_date date, refreshed_on date);

create table if not exists perks (id bigserial primary key, airport text, city_id text, kind text check (kind in ('ride','esim')), retail_price numeric, cost numeric, partner text, elsewhere_checked boolean default false);
create table if not exists perk_matches (ebc_id text, check_in date, nights int, adults int, ota_price numeric, perks_retail numeric, perk_price numeric, saving numeric, profit numeric, shown_at timestamptz default now());
create table if not exists creator_style (creator_id text primary key, tier text, vibes text[], trip_types text[], refreshed_on date);
create table if not exists nomi_queries (id bigserial primary key, device_id text, user_id uuid, parsed_query jsonb, results jsonb, relaxed_input text, created_at timestamptz default now());
create table if not exists city_images (id bigserial primary key, city_id text, slot text, season text, occasion_id bigint, source text check (source in ('creator','unsplash','shutterstock')), url text, download_url text, photographer text, photographer_url text, width int, height int, approved boolean default false, approved_by text, added_at timestamptz default now());
create table if not exists hotel_images (ebc_id text, url text, caption text, width int, height int, sort int, is_default boolean, season_hint text, primary key (ebc_id, url));
create table if not exists offers (id bigserial primary key, name text, scope jsonb, check_in_from date, check_in_to date, nights int, adults int, mode text check (mode in ('margin','under_ota','fixed')), value numeric, starts_at timestamptz, ends_at timestamptz, created_by text, status text);

alter table events enable row level security;
alter table recent_searches enable row level security;
alter table reader_profile enable row level security;
alter table trends_raw enable row level security;
alter table city_trends enable row level security;
alter table price_history enable row level security;
alter table deal_scores enable row level security;
alter table deal_feed enable row level security;
alter table flash_deals enable row level security;
alter table flash_ledger enable row level security;
alter table parity_list enable row level security;
alter table occasions enable row level security;
alter table landmarks enable row level security;
alter table areas enable row level security;
alter table hotel_poi enable row level security;
alter table review_summary enable row level security;
alter table perks enable row level security;
alter table perk_matches enable row level security;
alter table creator_style enable row level security;
alter table nomi_queries enable row level security;
alter table city_images enable row level security;
alter table hotel_images enable row level security;
alter table offers enable row level security;

-- The Den: free members club for guests (creators sign in separately through creators.user_id).
create table if not exists den_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  home_country text,
  joined_storefront text,            -- storefront slug where they joined, for creator credit
  joined_creator_id uuid,
  marketing_ok boolean not null default false,
  joined_at timestamptz not null default now()
);
alter table den_members enable row level security;
create policy den_own on den_members for select using (user_id = auth.uid());
create policy den_own_update on den_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy recent_own on recent_searches for select using (user_id = auth.uid());
create policy profile_own on reader_profile for select using (user_id = auth.uid());
create index if not exists flash_live on flash_deals (status, ends_at);
create index if not exists deal_feed_row on deal_feed (storefront, country, row_key, position);
