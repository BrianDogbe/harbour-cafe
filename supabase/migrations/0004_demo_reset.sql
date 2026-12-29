-- Harbour Café (demo): nightly reset
-- Visitors place real orders on the demo, which use up stock and store the names and numbers they type.
-- This puts the demo back to its starting state: no orders, no stock log, starting stock, café open.
-- Schedule it with pg_cron (see README). Nobody can call it through the app.

create or replace function public.reset_demo_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.stock_changes where true;
  delete from public.orders where true;  -- order lines go with them
  alter sequence public.order_number_seq restart with 1001;

  update public.cafe_settings set accepting_orders = true where id;

  -- Starting stock, the same as seed.sql. Sizes not listed here keep their stock.
  update public.item_sizes s
     set stock = v.stock
    from (values
      ('Iced coffee',             'Regular', 25), ('Iced coffee',             'Large',      3),
      ('Sobolo',                  'Bottle',  30), ('Fresh pineapple juice',   'Regular',   20),
      ('Fresh pineapple juice',   'Large',   15), ('Avocado egg toast',       'One plate', 12),
      ('Hausa koko and koose',    'Bowl',    18), ('Jollof rice and chicken', 'Regular',   20),
      ('Jollof rice and chicken', 'Large',   10), ('Yam chips and shito',     'Portion',   15),
      ('Kelewele',                'Small',   20), ('Kelewele',                'Large',     12),
      ('Bofrot',                  '3 pieces', 24), ('Bofrot',                 '6 pieces',  12),
      ('Banana bread',            'Slice',    0)
    ) as v (item, label, stock)
    join public.menu_items m on m.name = v.item
   where s.item_id = m.id and s.label = v.label;
end $$;

revoke execute on function public.reset_demo_data() from public, anon, authenticated;
