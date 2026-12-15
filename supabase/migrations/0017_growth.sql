-- Growth plug in (lib/growth): pay later, silent rebooking, hotel facts, return credit, price alerts.
alter table bookings
  add column if not exists supplier_deadline timestamptz,
  add column if not exists guest_deadline timestamptz,
  add column if not exists rebooks int not null default 0,
  add column if not exists pay_later boolean not null default false;

create table if not exists pay_later (
  booking_id uuid primary key references bookings(id) on delete cascade,
  supplier_deadline timestamptz not null,
  stripe_customer text not null,
  stripe_payment_method text not null,
  attempts int not null default 0,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid', 'canceled')),
  last_error text,
  updated_at timestamptz not null default now()
);
create index if not exists pay_later_unpaid on pay_later (supplier_deadline) where status = 'unpaid';

create table if not exists rebook_log (
  id bigserial primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  old_reservation bigint, new_reservation bigint,
  old_net numeric not null, new_net numeric not null, gain numeric not null,
  refund_to_guest numeric not null default 0,
  status text not null check (status in ('done', 'new_failed', 'old_cancel_failed', 'skipped')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists hotel_facts (
  ebc_id int primary key,
  facts jsonb not null default '{}',
  pet_policy jsonb,
  sources jsonb,
  refreshed_at timestamptz not null default now()
);

create table if not exists credit_ledger (
  id bigserial primary key,
  user_id uuid not null,
  booking_id uuid references bookings(id) on delete set null,
  amount numeric not null,
  kind text not null check (kind in ('earn', 'spend', 'expire')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_user on credit_ledger (user_id);

create table if not exists price_watches (
  id bigserial primary key,
  user_id uuid not null,
  ebc_id int not null, check_in date not null, check_out date not null, adults int not null,
  target numeric, last_notified_price numeric not null, last_notified_at timestamptz,
  channel text not null check (channel in ('email', 'whatsapp')),
  consent_at timestamptz not null,
  creator_id uuid,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists price_watches_active on price_watches (check_in) where active;

alter table pay_later enable row level security;
alter table rebook_log enable row level security;
alter table hotel_facts enable row level security;
alter table credit_ledger enable row level security;
alter table price_watches enable row level security;
create policy credit_own_read on credit_ledger for select using (user_id = auth.uid());
create policy watches_own on price_watches for all using (user_id = auth.uid()) with check (user_id = auth.uid());
