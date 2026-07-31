-- Seed data for community_benchmark, used as the fair-rate comparison baseline
insert into community_benchmark (gig_type, unit, average_rate) values
  ('Cab', 'per_km', 9),
  ('Food Delivery', 'per_km', 8),
  ('Parcel Delivery', 'per_km', 8),
  ('House Help', 'per_hour', 260),
  ('Electrician', 'per_hour', 470),
  ('Plumber', 'per_hour', 520),
  ('Freelancer', 'per_hour', 650)
on conflict (gig_type) do nothing;

