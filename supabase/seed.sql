-- Harbour Café (demo): sample data
-- A made-up café with a made-up menu. Prices are in pesewas (GH₵ 1 = 100 pesewas).
-- Run once, after the three migration files.

insert into public.cafe_settings (id, cafe_name, time_zone, accepting_orders)
values (true, 'Harbour Café', 'Africa/Accra', true)
on conflict (id) do nothing;

-- 0 = Sunday ... 6 = Saturday, in the café's time zone (Ghana, UTC+0).
insert into public.opening_hours (weekday, is_open, opens_at, closes_at) values
  (0, true, '08:00', '22:00'),
  (1, true, '07:00', '22:00'),
  (2, true, '07:00', '22:00'),
  (3, true, '07:00', '22:00'),
  (4, true, '07:00', '22:00'),
  (5, true, '07:00', '22:00'),
  (6, true, '07:00', '22:00')
on conflict (weekday) do nothing;

insert into public.categories (name, sort_order) values
  ('Coffee & drinks', 1),
  ('Breakfast', 2),
  ('Mains', 3),
  ('Sweet things', 4)
on conflict (name) do nothing;

-- Dishes: category, name, description, order on the menu.
insert into public.menu_items (category_id, name, description, sort_order)
select c.id, v.name, v.description, v.sort_order
  from (values
    ('Coffee & drinks', 'Iced coffee',            'Cold-brewed coffee over ice, with milk or black.',                 1),
    ('Coffee & drinks', 'Sobolo',                 'Chilled hibiscus drink with ginger and a little cloves.',          2),
    ('Coffee & drinks', 'Fresh pineapple juice',  'Pressed every morning, nothing added.',                            3),
    ('Coffee & drinks', 'Lemongrass tea',         'Hot, freshly steeped lemongrass. Honey on the side.',              4),
    ('Coffee & drinks', 'Bottled water',          'Chilled, 500 ml.',                                                 5),
    ('Breakfast',       'Avocado egg toast',      'Toasted bread, smashed avocado, fried egg and chilli flakes.',     1),
    ('Breakfast',       'Hausa koko and koose',   'Spiced millet porridge with crispy bean fritters.',                2),
    ('Mains',           'Jollof rice and chicken','Smoky jollof with grilled chicken and fresh salad.',               1),
    ('Mains',           'Yam chips and shito',    'Crispy fried yam with house-made pepper sauce.',                   2),
    ('Mains',           'Kelewele',               'Ripe plantain cubes fried with ginger and pepper.',                3),
    ('Sweet things',    'Bofrot',                 'Warm, soft puff-puff dusted with sugar.',                          1),
    ('Sweet things',    'Banana bread',           'A thick slice of moist banana bread.',                             2)
  ) as v (category, name, description, sort_order)
  join public.categories c on c.name = v.category
 where not exists (select 1 from public.menu_items m where m.name = v.name);

-- Sizes: dish, size, price in pesewas, counted?, starting stock, order.
insert into public.item_sizes (item_id, label, price_pesewas, track_stock, stock, sort_order)
select m.id, v.label, v.price, v.track, v.stock, v.sort_order
  from (values
    ('Iced coffee',             'Regular',    3500, true,  25, 1),
    ('Iced coffee',             'Large',      4500, true,   3, 2),  -- nearly gone
    ('Sobolo',                  'Bottle',     1500, true,  30, 1),
    ('Fresh pineapple juice',   'Regular',    2500, true,  20, 1),
    ('Fresh pineapple juice',   'Large',      3500, true,  15, 2),
    ('Lemongrass tea',          'Cup',        1200, false,  0, 1),  -- never runs out
    ('Bottled water',           '500 ml',      800, false,  0, 1),  -- never runs out
    ('Avocado egg toast',       'One plate',  4500, true,  12, 1),
    ('Hausa koko and koose',    'Bowl',       2500, true,  18, 1),
    ('Jollof rice and chicken', 'Regular',    6500, true,  20, 1),
    ('Jollof rice and chicken', 'Large',      8500, true,  10, 2),
    ('Yam chips and shito',     'Portion',    3500, true,  15, 1),
    ('Kelewele',                'Small',      2000, true,  20, 1),
    ('Kelewele',                'Large',      3500, true,  12, 2),
    ('Bofrot',                  '3 pieces',   1500, true,  24, 1),
    ('Bofrot',                  '6 pieces',   2800, true,  12, 2),
    ('Banana bread',            'Slice',      2500, true,   0, 1)   -- sold out, to show the label
  ) as v (item, label, price, track, stock, sort_order)
  join public.menu_items m on m.name = v.item
on conflict (item_id, label) do nothing;
