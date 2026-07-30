insert into public.parks (id, slug, name, city, region, country_code) values
  ('10000000-0000-4000-8000-000000000001', 'after-dark-adventure-park', 'After Dark Adventure Park', 'Somewhere Questionable', 'USA', 'US'),
  ('10000000-0000-4000-8000-000000000002', 'silver-dollar-city', 'Silver Dollar City', 'Branson', 'Missouri', 'US'),
  ('10000000-0000-4000-8000-000000000003', 'mtatsminda-park', 'Mtatsminda Park', 'Tbilisi', null, 'GE')
on conflict (id) do nothing;

insert into public.coasters (
  id, park_id, slug, name, tagline, speed_mph, drop_feet, image_url,
  image_alt, image_attribution, accent_color, badge, status
) values
  (
    '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
    'midnight-menace', 'Midnight Menace', 'Like therapy, but faster and with worse hair.',
    93, 240, '/coaster-night.jpg', 'A roller coaster illuminated at night',
    'Vida Huang via Unsplash', '#9b7cff', 'CURRENTLY UNHINGED', 'operating'
  ),
  (
    '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
    'wildfire', 'Wildfire', 'A sunset, five inversions, and one lost phone.',
    66, 155, '/coaster-sunset.jpg', 'Wildfire roller coaster at sunset',
    'Drew Hastings via Unsplash', '#ff8a4c', 'HAIR TIE EATER', 'operating'
  ),
  (
    '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003',
    'neon-nonsense', 'Neon Nonsense', 'Glows red. Makes adults scream. Zero notes.',
    72, 180, '/coaster-neon.jpg', 'A roller coaster glowing red at night',
    'Aleksandr Popov via Unsplash', '#ff4f72', 'NIGHT MODE ICON', 'operating'
  )
on conflict (id) do nothing;
