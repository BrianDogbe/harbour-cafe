-- Harbour Café (demo): sample data
-- A made-up café with a made-up menu. Prices are in pesewas (GH₵ 1 = 100 pesewas).
-- Run once, after all the migration files.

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

-- Dish photos (needs 0005_dish_photos.sql). Unsplash License, credited on the site's Credits page.
update public.menu_items m
   set image_url = v.url, image_alt = v.alt, image_credit = v.credit, image_credit_url = v.credit_url
  from (values
    ('Iced coffee', 'https://images.unsplash.com/photo-1761673930163-8d3d6d73cd7a?auto=format&fit=crop&w=1200&h=900&q=75',
     'Iced coffee with milk in a tall glass', 'Hannah Reid', 'https://unsplash.com/photos/iced-coffee-with-cinnamon-and-ice-cubes-LPDn9x-F6GM'),
    ('Sobolo', 'https://images.unsplash.com/photo-1563636680-28d36aeb83a4?auto=format&fit=crop&w=1200&h=900&q=75',
     'Deep red hibiscus drink in a white cup on dried hibiscus flowers', 'Gabi Miranda', 'https://unsplash.com/photos/white-ceramic-cup-with-red-liquid-d2l4XbFILG8'),
    ('Fresh pineapple juice', 'https://images.unsplash.com/photo-1639059700210-501d8d907939?auto=format&fit=crop&w=1200&h=900&q=75',
     'Glass of golden juice with a straw on a wooden table', 'ABHISHEK HAJARE', 'https://unsplash.com/photos/a-glass-of-orange-juice-on-a-wooden-table-fNTZfDSFajs'),
    ('Lemongrass tea', 'https://images.unsplash.com/photo-1567922045116-2a00fae2ed03?auto=format&fit=crop&w=1200&h=900&q=75',
     'Small bowl of amber tea among long green leaves', 'Aniketh Kanukurthi', 'https://unsplash.com/photos/bowl-of-amber-liquid-in-foliage-Qaor6nxikUM'),
    ('Bottled water', 'https://images.unsplash.com/photo-1616118132534-381148898bb4?auto=format&fit=crop&w=1200&h=900&q=75',
     'Clear bottle of water on a white table', 'charlesdeluvio', 'https://unsplash.com/photos/clear-plastic-bottle-on-white-table-edBR3b2JAuA'),
    ('Avocado egg toast', 'https://images.unsplash.com/photo-1687276287139-88f7333c8ca4?auto=format&fit=crop&w=1200&h=900&q=75',
     'Toast topped with avocado and a soft egg', 'Imad 786', 'https://unsplash.com/photos/a-sandwich-with-an-egg-and-asparagus-on-it-w1NiWDrp68M'),
    ('Hausa koko and koose', 'https://images.unsplash.com/photo-1647162264554-5f60af27f052?auto=format&fit=crop&w=1200&h=900&q=75',
     'Plate of golden fried bean fritters', 'Samuel Agyeman-Duah', 'https://unsplash.com/photos/a-white-plate-topped-with-cookies-on-top-of-a-wooden-table-TLjdMnEuZ5A'),
    ('Jollof rice and chicken', 'https://images.unsplash.com/photo-1664993101841-036f189719b6?auto=format&fit=crop&w=1200&h=900&q=75',
     'Plate of jollof rice with meat and salad', 'Keesha''s Kitchen', 'https://unsplash.com/photos/a-plate-of-food-b4Ht8TQ1JGo'),
    ('Yam chips and shito', 'https://images.unsplash.com/photo-1599975744981-48d63c8f38af?auto=format&fit=crop&w=1200&h=900&q=75',
     'Plate of crispy fried chips', 'Syed F Hashemi', 'https://unsplash.com/photos/fried-food-on-white-ceramic-plate-a7L6qXrbNLc'),
    ('Kelewele', 'https://images.unsplash.com/photo-1563336522-c3bd728d3b45?auto=format&fit=crop&w=1200&h=900&q=75',
     'Fried plantain pieces with a fork', 'Griffin Wooldridge', 'https://unsplash.com/photos/cooked-food-iZizDMsDeIo'),
    ('Bofrot', 'https://images.unsplash.com/photo-1664993090321-b2caff794431?auto=format&fit=crop&w=1200&h=900&q=75',
     'Bowl of golden puff-puff on wax-print cloth', 'Keesha''s Kitchen', 'https://unsplash.com/photos/a-bowl-of-fruit-_y325luZNUs'),
    ('Banana bread', 'https://images.unsplash.com/photo-1569762404472-026308ba6b64?auto=format&fit=crop&w=1200&h=900&q=75',
     'Slices of banana bread', 'Jeff Siepman', 'https://unsplash.com/photos/sliced-cakes-MssPSnkV1yM')
  ) as v (name, url, alt, credit, credit_url)
 where m.name = v.name;
