-- Harbour Café (demo): tables
-- Money is stored as whole pesewas (GH₵ 1 = 100 pesewas), so there is never any rounding.
-- Every table has row-level security switched on. Until 0003_security.sql adds rules,
-- nobody but the database owner can read or change anything.

-- ---------------------------------------------------------------- types ----
create type public.order_status as enum ('received', 'preparing', 'ready', 'collected', 'cancelled');
create type public.staff_role as enum ('staff', 'manager');

-- Keeps updated_at current on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ------------------------------------------------------------- settings ----
-- One row only (id is always true).
create table public.cafe_settings (
  id               boolean primary key default true check (id),
  cafe_name        text not null default 'Harbour Café',
  time_zone        text not null default 'Africa/Accra',
  accepting_orders boolean not null default true,  -- the manager's pause switch
  updated_at       timestamptz not null default now()
);

-- 0 = Sunday ... 6 = Saturday, the same numbering as extract(dow from ...).
create table public.opening_hours (
  weekday   smallint primary key check (weekday between 0 and 6),
  is_open   boolean not null default true,
  opens_at  time not null,
  closes_at time not null,
  check (closes_at > opens_at)
);

-- ----------------------------------------------------------------- menu ----
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(name) between 1 and 40),
  sort_order integer not null default 0,
  is_active  boolean not null default true
);

create table public.menu_items (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name        text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 200),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index menu_items_category_idx on public.menu_items (category_id, sort_order);

-- Each size has its own price and stock, e.g. "Regular" and "Large".
create table public.item_sizes (
  id            uuid primary key default gen_random_uuid(),
  item_id       uuid not null references public.menu_items (id) on delete cascade,
  label         text not null check (char_length(label) between 1 and 30),
  price_pesewas integer not null check (price_pesewas > 0 and price_pesewas <= 1000000),
  track_stock   boolean not null default true,  -- false = never runs out (e.g. tea)
  stock         integer not null default 0 check (stock between 0 and 10000),
  sort_order    integer not null default 0,
  is_active     boolean not null default true,
  updated_at    timestamptz not null default now(),
  unique (item_id, label)
);
create index item_sizes_item_idx on public.item_sizes (item_id, sort_order);

-- ---------------------------------------------------------------- staff ----
-- A signed-in user is staff only if they have a row here.
create table public.staff (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         public.staff_role not null default 'staff',
  display_name text not null check (char_length(display_name) between 1 and 60),
  created_at   timestamptz not null default now()
);

-- --------------------------------------------------------------- orders ----
create sequence public.order_number_seq start 1001;

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_number   text not null unique default ('HC-' || nextval('public.order_number_seq')),
  customer_name  text not null check (char_length(customer_name) between 2 and 60),
  customer_phone text not null check (customer_phone ~ '^\+233[0-9]{9}$'),  -- stored as +233XXXXXXXXX
  note           text check (char_length(note) <= 300),
  status         public.order_status not null default 'received',
  total_pesewas  integer not null default 0 check (total_pesewas >= 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_created_idx on public.orders (customer_phone, created_at desc);

-- Name, size and price are copied onto each line, so old orders stay correct after a menu change.
create table public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id) on delete cascade,
  size_id            uuid not null references public.item_sizes (id) on delete restrict,
  item_name          text not null,
  size_label         text not null,
  unit_price_pesewas integer not null check (unit_price_pesewas > 0),
  quantity           integer not null check (quantity between 1 and 20),
  line_total_pesewas integer generated always as (unit_price_pesewas * quantity) stored
);
create index order_items_order_idx on public.order_items (order_id);

-- Every stock change is recorded: orders, restocks, corrections and cancelled orders.
create table public.stock_changes (
  id         bigint generated always as identity primary key,
  size_id    uuid not null references public.item_sizes (id) on delete cascade,
  change     integer not null check (change <> 0),
  reason     text not null check (reason in ('order', 'restock', 'correction', 'order_cancelled')),
  order_id   uuid references public.orders (id) on delete set null,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index stock_changes_size_idx on public.stock_changes (size_id, created_at desc);

-- ------------------------------------------------------------- triggers ----
create trigger cafe_settings_updated before update on public.cafe_settings
  for each row execute function public.set_updated_at();
create trigger menu_items_updated before update on public.menu_items
  for each row execute function public.set_updated_at();
create trigger item_sizes_updated before update on public.item_sizes
  for each row execute function public.set_updated_at();
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

-- ------------------------------------------------- row-level security on ----
alter table public.cafe_settings enable row level security;
alter table public.opening_hours enable row level security;
alter table public.categories    enable row level security;
alter table public.menu_items    enable row level security;
alter table public.item_sizes    enable row level security;
alter table public.staff         enable row level security;
alter table public.orders        enable row level security;
alter table public.order_items   enable row level security;
alter table public.stock_changes enable row level security;
