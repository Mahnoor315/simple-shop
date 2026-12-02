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
