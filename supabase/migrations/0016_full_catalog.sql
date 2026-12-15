-- Whole eBooking catalog in hotel_directory, imported country by country (lib/links/catalog.ts).
alter table hotel_directory add column if not exists country_id int;
create index if not exists hotel_directory_country on hotel_directory (country_id);

create table if not exists directory_countries (
  country_id int primary key,
  name text not null,
  iso text,
  pages int not null default 0,
  pages_done int not null default 0,
  total int not null default 0,
  started_at timestamptz,
  finished_at timestamptz,
  error text
);
alter table directory_countries enable row level security;

-- size guard for the import; callable by the service role only
create or replace function directory_db_mb() returns numeric language sql security definer set search_path = public as $$
  select round(pg_database_size(current_database()) / 1048576.0, 1)
$$;
revoke all on function directory_db_mb() from public, anon, authenticated;
