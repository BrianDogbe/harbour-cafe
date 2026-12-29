-- Harbour Café (demo): dish photos
-- Adds a photo, a description of it for screen readers, and the photographer's credit to each dish.
-- Photos are from Unsplash, free to use under the Unsplash License (https://unsplash.com/license).
-- On a new project this only adds the columns; seed.sql fills them in. On an existing project it fills them in too.

alter table public.menu_items
  add column image_url        text check (image_url is null or image_url ~ '^https://images\.unsplash\.com/'),
  add column image_alt        text not null default '' check (char_length(image_alt) <= 120),
  add column image_credit     text check (char_length(image_credit) <= 60),
  add column image_credit_url text check (image_credit_url is null or image_credit_url ~ '^https://unsplash\.com/');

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
