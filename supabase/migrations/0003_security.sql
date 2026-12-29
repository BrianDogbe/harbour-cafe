-- Harbour Café (demo): who can read and change what
-- Two layers work together:
--   1. Grants decide which tables, columns and functions a role can touch at all.
--   2. Row-level security policies decide which rows it can see or change.
-- Roles: anon = visitors, authenticated = anyone signed in, service_role = the server (secret key).
-- A signed-in user counts as staff or manager only if they have a row in public.staff.

-- ------------------------------------------------------------- functions ----
-- Supabase lets every role call new functions by default. Take that away, then allow each one on purpose.
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function public.is_open_now() to anon, authenticated;
grant execute on function public.is_staff(), public.is_manager() to authenticated;
-- These two check is_staff() inside, so a signed-in customer gets NOT_STAFF.
grant execute on function public.set_order_status(uuid, public.order_status) to authenticated;
grant execute on function public.adjust_stock(uuid, integer, text) to authenticated;
-- Only the server can place orders.
grant execute on function public.place_order(text, text, text, jsonb) to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------- tables ----
-- The server needs full access for checkout and the fake-order limits.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Visitors and signed-in users can read the menu, hours and settings.
grant select on public.cafe_settings, public.opening_hours, public.categories,
               public.menu_items, public.item_sizes to anon, authenticated;

-- Signed-in users can read the staff and order tables, but policies limit them to staff.
grant select on public.staff, public.orders, public.order_items, public.stock_changes to authenticated;

-- Managers edit the menu. Stock is left out of the item_sizes grants on purpose:
-- it only changes through place_order, set_order_status and adjust_stock, which log every change.
grant insert, update, delete on public.categories, public.menu_items to authenticated;
grant insert (item_id, label, price_pesewas, track_stock, sort_order, is_active) on public.item_sizes to authenticated;
grant update (label, price_pesewas, track_stock, sort_order, is_active) on public.item_sizes to authenticated;
grant delete on public.item_sizes to authenticated;
grant update (is_open, opens_at, closes_at) on public.opening_hours to authenticated;
grant update (cafe_name, accepting_orders) on public.cafe_settings to authenticated;

-- -------------------------------------------------------------- policies ----
-- Settings and hours: everyone reads, managers change.
create policy "settings: everyone reads" on public.cafe_settings
  for select to anon, authenticated using (true);
create policy "settings: managers change" on public.cafe_settings
  for update to authenticated using ((select public.is_manager())) with check ((select public.is_manager()));

create policy "hours: everyone reads" on public.opening_hours
  for select to anon, authenticated using (true);
create policy "hours: managers change" on public.opening_hours
  for update to authenticated using ((select public.is_manager())) with check ((select public.is_manager()));

-- Menu: everyone reads what's on sale, staff also see hidden items, managers change it.
create policy "categories: everyone reads active" on public.categories
  for select to anon, authenticated using (is_active);
create policy "categories: staff read all" on public.categories
  for select to authenticated using ((select public.is_staff()));
create policy "categories: managers add" on public.categories
  for insert to authenticated with check ((select public.is_manager()));
create policy "categories: managers change" on public.categories
  for update to authenticated using ((select public.is_manager())) with check ((select public.is_manager()));
create policy "categories: managers remove" on public.categories
  for delete to authenticated using ((select public.is_manager()));

create policy "items: everyone reads active" on public.menu_items
  for select to anon, authenticated using (is_active);
create policy "items: staff read all" on public.menu_items
  for select to authenticated using ((select public.is_staff()));
create policy "items: managers add" on public.menu_items
  for insert to authenticated with check ((select public.is_manager()));
create policy "items: managers change" on public.menu_items
  for update to authenticated using ((select public.is_manager())) with check ((select public.is_manager()));
create policy "items: managers remove" on public.menu_items
  for delete to authenticated using ((select public.is_manager()));

create policy "sizes: everyone reads active" on public.item_sizes
  for select to anon, authenticated using (is_active);
create policy "sizes: staff read all" on public.item_sizes
  for select to authenticated using ((select public.is_staff()));
create policy "sizes: managers add" on public.item_sizes
  for insert to authenticated with check ((select public.is_manager()));
create policy "sizes: managers change" on public.item_sizes
  for update to authenticated using ((select public.is_manager())) with check ((select public.is_manager()));
create policy "sizes: managers remove" on public.item_sizes
  for delete to authenticated using ((select public.is_manager()));

-- Staff list: each person sees their own row, managers see everyone.
-- Nobody can add, change or remove staff through the app; that is done in the Supabase dashboard.
create policy "staff: see self" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));
create policy "staff: managers see all" on public.staff
  for select to authenticated using ((select public.is_manager()));

-- Orders and the stock log: staff read only. Changes go through the functions above.
create policy "orders: staff read" on public.orders
  for select to authenticated using ((select public.is_staff()));
create policy "order items: staff read" on public.order_items
  for select to authenticated using ((select public.is_staff()));
create policy "stock log: staff read" on public.stock_changes
  for select to authenticated using ((select public.is_staff()));
