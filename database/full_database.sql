-- ===== SIMPLE SHOP: FULL DATABASE FILE (schema + sample data) =====
-- Run in Supabase -> SQL Editor. Contains: tables, trigger, security rules, place_order(), 8 sample products.

-- =====================================================================
-- SIMPLE SHOP - DATABASE SCHEMA  (Supabase / PostgreSQL)
-- How to run: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- Safe to run more than once.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------

-- One profile per user. Supabase keeps passwords in its own auth.users table;
-- this table stores our extra info (name and role).
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

-- Things for sale.
create table if not exists public.products (
  id          bigint generated always as identity primary key,
  name        text not null,
  description text,
  price       numeric(10,2) not null check (price >= 0),
  stock       integer not null default 0 check (stock >= 0),
  image_url   text,
  created_at  timestamptz not null default now()
);

-- What each user has put in their cart (one row per user + product).
create table if not exists public.cart_items (
  id          bigint generated always as identity primary key,
  user_id     uuid   not null references public.profiles(id) on delete cascade,
  product_id  bigint not null references public.products(id) on delete cascade,
  quantity    integer not null check (quantity > 0),
  created_at  timestamptz not null default now(),
  unique (user_id, product_id)
);

-- One row per placed order.
create table if not exists public.orders (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references public.profiles(id),
  total            numeric(10,2) not null,
  status           text not null default 'pending'
                   check (status in ('pending', 'shipped', 'delivered', 'cancelled')),
  shipping_address text not null,
  created_at       timestamptz not null default now()
);

-- The products inside each order. We copy the name and price at purchase time,
-- so old orders stay correct even if the product changes or is deleted later.
create table if not exists public.order_items (
  id                bigint generated always as identity primary key,
  order_id          bigint not null references public.orders(id) on delete cascade,
  product_id        bigint references public.products(id) on delete set null,
  product_name      text not null,
  quantity          integer not null check (quantity > 0),
  price_at_purchase numeric(10,2) not null
);

-- ---------------------------------------------------------------------
-- 2. AUTO-CREATE A PROFILE WHEN SOMEONE SIGNS UP
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Give profiles to any users that already existed before the trigger.
insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data->>'full_name', '')
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 3. HELPER: IS THE CURRENT USER AN ADMIN?
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- 4. CHECKOUT FUNCTION  (all-or-nothing "transaction")
-- If anything fails (for example not enough stock), nothing is saved.
-- ---------------------------------------------------------------------
create or replace function public.place_order(p_address text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user     uuid := auth.uid();
  v_order_id bigint;
  v_total    numeric(10,2) := 0;
  r          record;
begin
  if v_user is null then
    raise exception 'You must be logged in to place an order';
  end if;

  if p_address is null or length(trim(p_address)) < 5 then
    raise exception 'Please enter a valid shipping address';
  end if;

  if not exists (select 1 from public.cart_items where user_id = v_user) then
    raise exception 'Your cart is empty';
  end if;

  -- Lock the product rows, check stock, and add up the total.
  for r in
    select c.quantity, p.name, p.price, p.stock
    from public.cart_items c
    join public.products p on p.id = c.product_id
    where c.user_id = v_user
    for update of p
  loop
    if r.stock < r.quantity then
      raise exception 'Not enough stock for "%" (only % left)', r.name, r.stock;
    end if;
    v_total := v_total + (r.price * r.quantity);
  end loop;

  -- Create the order.
  insert into public.orders (user_id, total, shipping_address)
  values (v_user, v_total, trim(p_address))
  returning id into v_order_id;

  -- Copy cart rows into order_items.
  insert into public.order_items (order_id, product_id, product_name, quantity, price_at_purchase)
  select v_order_id, c.product_id, p.name, c.quantity, p.price
  from public.cart_items c
  join public.products p on p.id = c.product_id
  where c.user_id = v_user;

  -- Reduce stock.
  update public.products p
  set stock = p.stock - c.quantity
  from public.cart_items c
  where c.product_id = p.id and c.user_id = v_user;

  -- Empty the cart.
  delete from public.cart_items where user_id = v_user;

  return v_order_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. SECURITY: ROW LEVEL SECURITY (RLS)
-- RLS means the database itself decides which rows each user may touch.
-- ---------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.products    enable row level security;
alter table public.cart_items  enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- profiles: you can read your own profile (admins can read all).
-- There is NO update policy on purpose, so nobody can make themselves admin.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

-- products: everyone can read; only admins can create, change or delete.
drop policy if exists "products_select" on public.products;
create policy "products_select" on public.products
  for select using (true);

drop policy if exists "products_insert" on public.products;
create policy "products_insert" on public.products
  for insert with check (public.is_admin());

drop policy if exists "products_update" on public.products;
create policy "products_update" on public.products
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_delete" on public.products;
create policy "products_delete" on public.products
  for delete using (public.is_admin());

-- cart_items: you can do anything, but only with your own cart rows.
drop policy if exists "cart_all_own" on public.cart_items;
create policy "cart_all_own" on public.cart_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- orders: you see your own orders (admins see all). Orders are created only by
-- place_order(). Only admins can change the status.
drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- order_items: you see items that belong to your own orders (admins see all).
drop policy if exists "order_items_select" on public.order_items;
create policy "order_items_select" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- ---------------------------------------------------------------------
-- 6. PERMISSIONS FOR THE SUPABASE API ROLES
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select                         on public.products    to anon, authenticated;
grant insert, update, delete         on public.products    to authenticated;
grant select                         on public.profiles    to authenticated;
grant select, insert, update, delete on public.cart_items  to authenticated;
grant select, update                 on public.orders      to authenticated;
grant select                         on public.order_items to authenticated;

grant execute on function public.place_order(text) to authenticated;


-- =====================================================================
-- SIMPLE SHOP - SAMPLE DATA
-- Run this AFTER schema.sql (Supabase -> SQL Editor).
-- Images are placeholders; replace image_url with real image links any time.
-- =====================================================================

insert into public.products (name, description, price, stock, image_url) values
  ('Wireless Earbuds',    'Bluetooth earbuds with a charging case and 20-hour battery.',      4500, 25,  'https://placehold.co/400x300/f3ede4/9a3412?text=Wireless+Earbuds'),
  ('Smart Watch',         'Fitness tracker with heart-rate monitor and sleep tracking.',      8900, 15,  'https://placehold.co/400x300/f3ede4/9a3412?text=Smart+Watch'),
  ('Backpack',            'Water-resistant 25L backpack for university and travel.',          3200, 40,  'https://placehold.co/400x300/f3ede4/9a3412?text=Backpack'),
  ('Desk Lamp',           'LED lamp with 3 brightness levels and a USB charging port.',       2100, 30,  'https://placehold.co/400x300/f3ede4/9a3412?text=Desk+Lamp'),
  ('Mechanical Keyboard', 'RGB backlit keyboard with blue switches.',                         6500, 12,  'https://placehold.co/400x300/f3ede4/9a3412?text=Keyboard'),
  ('Water Bottle',        '1 litre stainless steel bottle. Keeps drinks cold for 12 hours.',  1200, 60,  'https://placehold.co/400x300/f3ede4/9a3412?text=Water+Bottle'),
  ('Notebook Pack',       'Pack of 5 ruled notebooks, 200 pages each.',                        850, 100, 'https://placehold.co/400x300/f3ede4/9a3412?text=Notebook+Pack'),
  ('Sunglasses',          'Polarized sunglasses with UV400 protection.',                      1800, 20,  'https://placehold.co/400x300/f3ede4/9a3412?text=Sunglasses');

-- ---------------------------------------------------------------------
-- MAKE YOURSELF AN ADMIN (run AFTER you have signed up in the app):
--
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'your-email@example.com');
-- ---------------------------------------------------------------------
