-- CivicFix India-wide Seed Data (Issue Categories & Jurisdictions)

-- 1. Seed the 6 core issue categories from Section 3 of the specification
INSERT INTO public.issue_categories (id, name, description, icon, is_active) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Roads & Infrastructure', 'Potholes, damaged roads, broken footpaths, and unsafe crossings.', 'Construction', true),
  ('11111111-1111-4111-8111-111111111102', 'Waste Management', 'Garbage accumulation, irregular waste collection, and illegal dumping.', 'Trash2', true),
  ('11111111-1111-4111-8111-111111111103', 'Electricity & Lighting', 'Broken streetlights, dark stretches, and exposed overhead wires.', 'Lightbulb', true),
  ('11111111-1111-4111-8111-111111111104', 'Water Supply', 'Water leakage, burst pipelines, and disrupted municipal supply.', 'Droplets', true),
  ('11111111-1111-4111-8111-111111111105', 'Drainage & Sanitation', 'Blocked storm drains, waterlogging, and sewage overflow.', 'Waves', true),
  ('11111111-1111-4111-8111-111111111106', 'Public Facilities', 'Parks, public benches, bus shelters, and community infrastructure.', 'Trees', true)
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  is_active = EXCLUDED.is_active;

-- 2. Seed representative India-wide States
INSERT INTO public.jurisdictions (id, name, type, parent_id, state_code, district_code) VALUES
  ('22222222-2222-4222-8222-222222222101', 'Maharashtra', 'state', NULL, 'MH', NULL),
  ('22222222-2222-4222-8222-222222222102', 'Karnataka', 'state', NULL, 'KA', NULL),
  ('22222222-2222-4222-8222-222222222103', 'Delhi NCT', 'state', NULL, 'DL', NULL),
  ('22222222-2222-4222-8222-222222222104', 'Tamil Nadu', 'state', NULL, 'TN', NULL),
  ('22222222-2222-4222-8222-222222222105', 'Uttar Pradesh', 'state', NULL, 'UP', NULL),
  ('22222222-2222-4222-8222-222222222106', 'Gujarat', 'state', NULL, 'GJ', NULL),
  ('22222222-2222-4222-8222-222222222107', 'West Bengal', 'state', NULL, 'WB', NULL),
  ('22222222-2222-4222-8222-222222222108', 'Rajasthan', 'state', NULL, 'RJ', NULL)
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Districts
INSERT INTO public.jurisdictions (id, name, type, parent_id, state_code, district_code) VALUES
  ('33333333-3333-4333-8333-333333333101', 'Mumbai Suburban', 'district', '22222222-2222-4222-8222-222222222101', 'MH', 'MH-MUM'),
  ('33333333-3333-4333-8333-333333333102', 'Pune District', 'district', '22222222-2222-4222-8222-222222222101', 'MH', 'MH-PUN'),
  ('33333333-3333-4333-8333-333333333103', 'Bengaluru Urban', 'district', '22222222-2222-4222-8222-222222222102', 'KA', 'KA-BLR'),
  ('33333333-3333-4333-8333-333333333104', 'New Delhi District', 'district', '22222222-2222-4222-8222-222222222103', 'DL', 'DL-ND'),
  ('33333333-3333-4333-8333-333333333105', 'Chennai District', 'district', '22222222-2222-4222-8222-222222222104', 'TN', 'TN-CHE'),
  ('33333333-3333-4333-8333-333333333106', 'Lucknow District', 'district', '22222222-2222-4222-8222-222222222105', 'UP', 'UP-LKO'),
  ('33333333-3333-4333-8333-333333333107', 'Ahmedabad District', 'district', '22222222-2222-4222-8222-222222222106', 'GJ', 'GJ-AMD'),
  ('33333333-3333-4333-8333-333333333108', 'Kolkata District', 'district', '22222222-2222-4222-8222-222222222107', 'WB', 'WB-CCU'),
  ('33333333-3333-4333-8333-333333333109', 'Jaipur District', 'district', '22222222-2222-4222-8222-222222222108', 'RJ', 'RJ-JAI')
ON CONFLICT (id) DO NOTHING;

-- 4. Seed Municipal Corporations & Panchayat Jurisdictions
INSERT INTO public.jurisdictions (id, name, type, parent_id, state_code, district_code) VALUES
  ('44444444-4444-4444-8444-444444444101', 'Brihanmumbai Municipal Corporation (BMC)', 'municipal', '33333333-3333-4333-8333-333333333101', 'MH', 'MH-MUM'),
  ('44444444-4444-4444-8444-444444444102', 'Pune Municipal Corporation (PMC)', 'municipal', '33333333-3333-4333-8333-333333333102', 'MH', 'MH-PUN'),
  ('44444444-4444-4444-8444-444444444103', 'Bruhat Bengaluru Mahanagara Palike (BBMP)', 'municipal', '33333333-3333-4333-8333-333333333103', 'KA', 'KA-BLR'),
  ('44444444-4444-4444-8444-444444444104', 'New Delhi Municipal Council (NDMC)', 'municipal', '33333333-3333-4333-8333-333333333104', 'DL', 'DL-ND'),
  ('44444444-4444-4444-8444-444444444105', 'Greater Chennai Corporation (GCC)', 'municipal', '33333333-3333-4333-8333-333333333105', 'TN', 'TN-CHE'),
  ('44444444-4444-4444-8444-444444444106', 'Lucknow Municipal Corporation (LMC)', 'municipal', '33333333-3333-4333-8333-333333333106', 'UP', 'UP-LKO'),
  ('44444444-4444-4444-8444-444444444107', 'Amdavad Municipal Corporation (AMC)', 'municipal', '33333333-3333-4333-8333-333333333107', 'GJ', 'GJ-AMD'),
  ('44444444-4444-4444-8444-444444444108', 'Kolkata Municipal Corporation (KMC)', 'municipal', '33333333-3333-4333-8333-333333333108', 'WB', 'WB-CCU'),
  ('44444444-4444-4444-8444-444444444109', 'Jaipur Municipal Corporation (JMC)', 'municipal', '33333333-3333-4333-8333-333333333109', 'RJ', 'RJ-JAI'),
  ('44444444-4444-4444-8444-444444444110', 'Mulshi Gram Panchayat', 'panchayat', '33333333-3333-4333-8333-333333333102', 'MH', 'MH-PUN'),
  ('44444444-4444-4444-8444-444444444111', 'Bassi Gram Panchayat', 'panchayat', '33333333-3333-4333-8333-333333333109', 'RJ', 'RJ-JAI')
ON CONFLICT (id) DO NOTHING;
