import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

function loadEnvFile() {
  const envPath = path.join(PROJECT_ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(PROJECT_ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'civicfix-db.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, 'utf8');
  return generated;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const actual = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function createToken(userId) {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

function parseAllowlist(envVar, extraEmail = '') {
  const list = String(envVar || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (extraEmail) list.push(String(extraEmail).trim().toLowerCase());
  return new Set(list);
}

function isAdminAllowed(profile) {
  if (!profile || profile.role !== 'admin' || !profile.is_active) return false;
  const allowlist = parseAllowlist(process.env.CONSOLE_ALLOWLIST, process.env.CONSOLE_EMAIL);
  if (allowlist.size === 0) return false;
  return allowlist.has(profile.email.toLowerCase());
}

function isGovAllowed(profile) {
  if (!profile || profile.role !== 'authority' || !profile.is_active) return false;
  if (profile.invited_by_admin) return true;
  const allowlist = parseAllowlist(process.env.GOV_ALLOWLIST, process.env.GOV_SEED_EMAIL);
  return allowlist.has(profile.email.toLowerCase());
}

function svgCard(bgStart, bgEnd, accent, badge, title, subtitle) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <circle cx="670" cy="110" r="140" fill="${accent}" fill-opacity="0.14"/>
    <circle cx="130" cy="410" r="110" fill="${accent}" fill-opacity="0.1"/>
    <rect x="48" y="48" width="210" height="36" rx="18" fill="#FFFFFF" fill-opacity="0.92"/>
    <text x="153" y="71" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="14" font-weight="600" fill="#172033">${badge}</text>
    <rect x="48" y="290" width="704" height="160" rx="20" fill="#FFFFFF" fill-opacity="0.92"/>
    <text x="80" y="348" font-family="Inter,Arial,sans-serif" font-size="26" font-weight="700" fill="#172033">${title}</text>
    <text x="80" y="388" font-family="Inter,Arial,sans-serif" font-size="18" fill="#475569">${subtitle}</text>
    <text x="80" y="424" font-family="Inter,Arial,sans-serif" font-size="14" font-weight="600" fill="${accent}">CivicFix Verified Geo-Tagged Field Capture</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createInitialSeed() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 86400 * 1000).toISOString();

  const citizenOneId = '00000000-0000-4000-8000-000000000101';
  const citizenTwoId = '00000000-0000-4000-8000-000000000104';

  const profiles = [
    {
      id: citizenOneId,
      full_name: 'Aarav Sharma',
      email: 'aarav.citizen@example.in',
      phone: null,
      avatar_url: null,
      role: 'citizen',
      jurisdiction_id: '44444444-4444-4444-8444-444444444101',
      is_active: true,
      invited_by_admin: false,
      created_at: daysAgo(45),
    },
    {
      id: citizenTwoId,
      full_name: 'Priya Nair',
      email: 'priya.citizen@example.in',
      phone: null,
      avatar_url: null,
      role: 'citizen',
      jurisdiction_id: '44444444-4444-4444-8444-444444444103',
      is_active: true,
      invited_by_admin: false,
      created_at: daysAgo(30),
    },
  ];

  // Unprivileged sample profiles receive random unguessable passwords; real users sign up via /register.
  const credentials = [
    {
      userId: citizenOneId,
      username: 'aarav_sample',
      email: 'aarav.citizen@example.in',
      ...hashPassword(crypto.randomBytes(24).toString('hex')),
    },
    {
      userId: citizenTwoId,
      username: 'priya_sample',
      email: 'priya.citizen@example.in',
      ...hashPassword(crypto.randomBytes(24).toString('hex')),
    },
  ];

  return {
    trackingSeq: 1009,
    credentials,
    profiles,
    jurisdictions: [
      { id: '22222222-2222-4222-8222-222222222101', name: 'Maharashtra', type: 'state', parent_id: null, state_code: 'MH', district_code: null, created_at: daysAgo(120) },
      { id: '22222222-2222-4222-8222-222222222102', name: 'Karnataka', type: 'state', parent_id: null, state_code: 'KA', district_code: null, created_at: daysAgo(120) },
      { id: '22222222-2222-4222-8222-222222222103', name: 'Delhi NCT', type: 'state', parent_id: null, state_code: 'DL', district_code: null, created_at: daysAgo(120) },
      { id: '22222222-2222-4222-8222-222222222104', name: 'Tamil Nadu', type: 'state', parent_id: null, state_code: 'TN', district_code: null, created_at: daysAgo(120) },
      { id: '22222222-2222-4222-8222-222222222106', name: 'Gujarat', type: 'state', parent_id: null, state_code: 'GJ', district_code: null, created_at: daysAgo(120) },
      { id: '22222222-2222-4222-8222-222222222107', name: 'West Bengal', type: 'state', parent_id: null, state_code: 'WB', district_code: null, created_at: daysAgo(120) },
      { id: '22222222-2222-4222-8222-222222222108', name: 'Rajasthan', type: 'state', parent_id: null, state_code: 'RJ', district_code: null, created_at: daysAgo(120) },

      { id: '33333333-3333-4333-8333-333333333101', name: 'Mumbai Suburban', type: 'district', parent_id: '22222222-2222-4222-8222-222222222101', state_code: 'MH', district_code: 'MH-MUM', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333102', name: 'Pune District', type: 'district', parent_id: '22222222-2222-4222-8222-222222222101', state_code: 'MH', district_code: 'MH-PUN', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333103', name: 'Bengaluru Urban', type: 'district', parent_id: '22222222-2222-4222-8222-222222222102', state_code: 'KA', district_code: 'KA-BLR', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333104', name: 'New Delhi District', type: 'district', parent_id: '22222222-2222-4222-8222-222222222103', state_code: 'DL', district_code: 'DL-ND', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333105', name: 'Chennai District', type: 'district', parent_id: '22222222-2222-4222-8222-222222222104', state_code: 'TN', district_code: 'TN-CHE', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333107', name: 'Ahmedabad District', type: 'district', parent_id: '22222222-2222-4222-8222-222222222106', state_code: 'GJ', district_code: 'GJ-AMD', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333108', name: 'Kolkata District', type: 'district', parent_id: '22222222-2222-4222-8222-222222222107', state_code: 'WB', district_code: 'WB-CCU', created_at: daysAgo(120) },
      { id: '33333333-3333-4333-8333-333333333109', name: 'Jaipur District', type: 'district', parent_id: '22222222-2222-4222-8222-222222222108', state_code: 'RJ', district_code: 'RJ-JAI', created_at: daysAgo(120) },

      { id: '44444444-4444-4444-8444-444444444101', name: 'Brihanmumbai Municipal Corporation (BMC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333101', state_code: 'MH', district_code: 'MH-MUM', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444102', name: 'Pune Municipal Corporation (PMC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333102', state_code: 'MH', district_code: 'MH-PUN', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444103', name: 'Bruhat Bengaluru Mahanagara Palike (BBMP)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333103', state_code: 'KA', district_code: 'KA-BLR', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444104', name: 'New Delhi Municipal Council (NDMC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333104', state_code: 'DL', district_code: 'DL-ND', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444105', name: 'Greater Chennai Corporation (GCC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333105', state_code: 'TN', district_code: 'TN-CHE', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444107', name: 'Amdavad Municipal Corporation (AMC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333107', state_code: 'GJ', district_code: 'GJ-AMD', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444108', name: 'Kolkata Municipal Corporation (KMC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333108', state_code: 'WB', district_code: 'WB-CCU', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444109', name: 'Jaipur Municipal Corporation (JMC)', type: 'municipal', parent_id: '33333333-3333-4333-8333-333333333109', state_code: 'RJ', district_code: 'RJ-JAI', created_at: daysAgo(120) },
      { id: '44444444-4444-4444-8444-444444444110', name: 'Mulshi Gram Panchayat', type: 'panchayat', parent_id: '33333333-3333-4333-8333-333333333102', state_code: 'MH', district_code: 'MH-PUN', created_at: daysAgo(120) },
    ],
    issue_categories: [
      { id: '11111111-1111-4111-8111-111111111101', name: 'Roads & Infrastructure', description: 'Potholes, damaged roads, broken footpaths, and unsafe crossings.', icon: 'Construction', is_active: true },
      { id: '11111111-1111-4111-8111-111111111102', name: 'Waste Management', description: 'Garbage accumulation, irregular waste collection, and illegal dumping.', icon: 'Trash2', is_active: true },
      { id: '11111111-1111-4111-8111-111111111103', name: 'Electricity & Lighting', description: 'Broken streetlights, dark stretches, and exposed overhead wires.', icon: 'Lightbulb', is_active: true },
      { id: '11111111-1111-4111-8111-111111111104', name: 'Water Supply', description: 'Water leakage, burst pipelines, and disrupted municipal supply.', icon: 'Droplets', is_active: true },
      { id: '11111111-1111-4111-8111-111111111105', name: 'Drainage & Sanitation', description: 'Blocked storm drains, waterlogging, and sewage overflow.', icon: 'Waves', is_active: true },
      { id: '11111111-1111-4111-8111-111111111106', name: 'Public Facilities', description: 'Parks, public benches, bus shelters, and community infrastructure.', icon: 'Trees', is_active: true },
    ],
    issues: [
      {
        id: '55555555-5555-4555-8555-555555555101',
        tracking_number: 'CF-2026-001001',
        title: 'Deep pothole near Andheri West Metro Junction',
        description: 'A wide, water-filled pothole has formed near the SV Road signal outside Andheri Metro station. Two-wheelers are swerving sharply into traffic during evening peak hours.',
        category_id: '11111111-1111-4111-8111-111111111101',
        created_by: citizenOneId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444101',
        latitude: 19.1197,
        longitude: 72.8464,
        address: 'SV Road, Near Andheri West Metro Gate 2, Mumbai 400058',
        status: 'in_progress',
        priority: 'high',
        duplicate_of: null,
        created_at: daysAgo(5),
        updated_at: hoursAgo(6),
      },
      {
        id: '55555555-5555-4555-8555-555555555102',
        tracking_number: 'CF-2026-001002',
        title: 'Uncollected garbage dump beside Indiranagar 100ft Road park',
        description: 'Overflowing waste pile has remained uncleared for four days behind the municipal park boundary, creating foul odour and blocking the pedestrian footpath.',
        category_id: '11111111-1111-4111-8111-111111111102',
        created_by: citizenTwoId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444103',
        latitude: 12.9784,
        longitude: 77.6408,
        address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
        status: 'resolved',
        priority: 'medium',
        duplicate_of: null,
        created_at: daysAgo(9),
        updated_at: daysAgo(1),
      },
      {
        id: '55555555-5555-4555-8555-555555555103',
        tracking_number: 'CF-2026-001003',
        title: 'Six consecutive streetlights dark along Lodhi Road stretch',
        description: 'Streetlights from Gate 3 towards the roundabout have been completely off since last week, leaving commuters and evening walkers in near-total darkness.',
        category_id: '11111111-1111-4111-8111-111111111103',
        created_by: citizenOneId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444104',
        latitude: 28.5918,
        longitude: 77.2273,
        address: 'Lodhi Road, Near India Habitat Centre, New Delhi 110003',
        status: 'under_review',
        priority: 'high',
        duplicate_of: null,
        created_at: daysAgo(4),
        updated_at: daysAgo(2),
      },
      {
        id: '55555555-5555-4555-8555-555555555104',
        tracking_number: 'CF-2026-001004',
        title: 'Major water main leakage wasting clean water in T. Nagar',
        description: 'Subsurface pipeline valve is leaking continuously onto Usman Road, flooding the curb and reducing household water pressure across three lanes.',
        category_id: '11111111-1111-4111-8111-111111111104',
        created_by: citizenTwoId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444105',
        latitude: 13.0418,
        longitude: 80.2341,
        address: 'North Usman Road, T. Nagar, Chennai 600017',
        status: 'under_review',
        priority: 'critical',
        duplicate_of: null,
        created_at: daysAgo(2),
        updated_at: hoursAgo(14),
      },
      {
        id: '55555555-5555-4555-8555-555555555105',
        tracking_number: 'CF-2026-001005',
        title: 'Blocked storm drain causing waterlogging on FC Road',
        description: 'Plastic debris and silt have clogged two storm water grates outside Fergusson College main gate, causing stagnant water across the bus bay.',
        category_id: '11111111-1111-4111-8111-111111111105',
        created_by: citizenOneId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444102',
        latitude: 18.5226,
        longitude: 73.8412,
        address: 'Fergusson College Road, Shivajinagar, Pune 411004',
        status: 'submitted',
        priority: 'medium',
        duplicate_of: null,
        created_at: hoursAgo(18),
        updated_at: hoursAgo(18),
      },
      {
        id: '55555555-5555-4555-8555-555555555106',
        tracking_number: 'CF-2026-001006',
        title: 'Broken park benches and missing gate latch at Central Park',
        description: 'Three public seating benches near the morning jogging track have broken cast-iron frames with sharp edges posing risk to children and seniors.',
        category_id: '11111111-1111-4111-8111-111111111106',
        created_by: citizenTwoId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444109',
        latitude: 26.9024,
        longitude: 75.8058,
        address: 'Central Park Gate 2, Rambagh Circle, Jaipur 302005',
        status: 'closed',
        priority: 'low',
        duplicate_of: null,
        created_at: daysAgo(15),
        updated_at: daysAgo(3),
      },
      {
        id: '55555555-5555-4555-8555-555555555107',
        tracking_number: 'CF-2026-001007',
        title: 'Collapsed footpath slab near Salt Lake Sector V bus stop',
        description: 'Concrete pavement slabs above a utility trench have caved in, forcing commuters to walk on the busy carriageway.',
        category_id: '11111111-1111-4111-8111-111111111101',
        created_by: citizenOneId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444108',
        latitude: 22.5726,
        longitude: 88.4339,
        address: 'College More, Salt Lake Sector V, Kolkata 700091',
        status: 'submitted',
        priority: 'high',
        duplicate_of: null,
        created_at: hoursAgo(8),
        updated_at: hoursAgo(8),
      },
      {
        id: '55555555-5555-4555-8555-555555555108',
        tracking_number: 'CF-2026-001008',
        title: 'Overflowing manhole near Navrangpura Cross Road',
        description: 'Continuous sewage overflow from the corner inspection chamber is affecting shopfronts and nearby residential entrances.',
        category_id: '11111111-1111-4111-8111-111111111105',
        created_by: citizenTwoId,
        jurisdiction_id: '44444444-4444-4444-8444-444444444107',
        latitude: 23.0373,
        longitude: 72.5612,
        address: 'CG Road, Navrangpura Cross Road, Ahmedabad 380009',
        status: 'under_review',
        priority: 'critical',
        duplicate_of: null,
        created_at: daysAgo(3),
        updated_at: daysAgo(1),
      },
    ],
    issue_images: [
      {
        id: '66666666-6666-4666-8666-666666666101',
        issue_id: '55555555-5555-4555-8555-555555555101',
        storage_path: svgCard('#E8EDF4', '#DCECE3', '#16865C', 'REPORT EVIDENCE', 'Andheri Metro Road Damage', 'SV Road • 19.1197°N, 72.8464°E'),
        image_type: 'report',
        uploaded_by: citizenOneId,
        created_at: daysAgo(5),
      },
      {
        id: '66666666-6666-4666-8666-666666666102',
        issue_id: '55555555-5555-4555-8555-555555555102',
        storage_path: svgCard('#F1F5F9', '#E2E8F0', '#D97706', 'BEFORE RESOLUTION', 'Indiranagar Waste Pileup', '100 Feet Road • 12.9784°N, 77.6408°E'),
        image_type: 'report',
        uploaded_by: citizenTwoId,
        created_at: daysAgo(9),
      },
      {
        id: '66666666-6666-4666-8666-666666666103',
        issue_id: '55555555-5555-4555-8555-555555555102',
        storage_path: svgCard('#DCECE3', '#F5F5F7', '#16865C', 'RESOLUTION EVIDENCE', 'Site Cleared & Sanitized', 'Area Verified Clean • 100ft Road'),
        image_type: 'resolution',
        uploaded_by: citizenTwoId,
        created_at: daysAgo(1),
      },
      {
        id: '66666666-6666-4666-8666-666666666104',
        issue_id: '55555555-5555-4555-8555-555555555103',
        storage_path: svgCard('#172033', '#334155', '#16865C', 'NIGHT FIELD PHOTO', 'Unlit Lodhi Road Stretch', 'NDMC Zone • 28.5918°N, 77.2273°E'),
        image_type: 'report',
        uploaded_by: citizenOneId,
        created_at: daysAgo(4),
      },
      {
        id: '66666666-6666-4666-8666-666666666105',
        issue_id: '55555555-5555-4555-8555-555555555104',
        storage_path: svgCard('#E0F2FE', '#E8EDF4', '#2563EB', 'REPORT EVIDENCE', 'Usman Road Pipeline Leak', 'T. Nagar • 13.0418°N, 80.2341°E'),
        image_type: 'report',
        uploaded_by: citizenTwoId,
        created_at: daysAgo(2),
      },
      {
        id: '66666666-6666-4666-8666-666666666106',
        issue_id: '55555555-5555-4555-8555-555555555105',
        storage_path: svgCard('#E8EDF4', '#F5F5F7', '#4F46E5', 'REPORT EVIDENCE', 'FC Road Blocked Storm Drain', 'Shivajinagar • 18.5226°N, 73.8412°E'),
        image_type: 'report',
        uploaded_by: citizenOneId,
        created_at: hoursAgo(18),
      },
    ],
    authority_applications: [],
    issue_assignments: [],
    issue_status_history: [
      { id: '99999999-1', issue_id: '55555555-5555-4555-8555-555555555101', previous_status: null, new_status: 'submitted', changed_by: citizenOneId, note: 'Report submitted with location coordinates and photograph.', created_at: daysAgo(5) },
      { id: '99999999-2', issue_id: '55555555-5555-4555-8555-555555555101', previous_status: 'submitted', new_status: 'in_progress', changed_by: citizenOneId, note: 'Site barricaded and repair scheduled.', created_at: hoursAgo(6) },
      { id: '99999999-3', issue_id: '55555555-5555-4555-8555-555555555102', previous_status: null, new_status: 'submitted', changed_by: citizenTwoId, note: 'Report submitted by citizen.', created_at: daysAgo(9) },
      { id: '99999999-4', issue_id: '55555555-5555-4555-8555-555555555102', previous_status: 'submitted', new_status: 'resolved', changed_by: citizenTwoId, note: 'Waste cleared and lime sanitization completed.', created_at: daysAgo(1) },
      { id: '99999999-5', issue_id: '55555555-5555-4555-8555-555555555103', previous_status: null, new_status: 'submitted', changed_by: citizenOneId, note: 'Report submitted by citizen.', created_at: daysAgo(4) },
      { id: '99999999-6', issue_id: '55555555-5555-4555-8555-555555555103', previous_status: 'submitted', new_status: 'under_review', changed_by: citizenOneId, note: 'Feeder line check requested.', created_at: daysAgo(2) },
      { id: '99999999-7', issue_id: '55555555-5555-4555-8555-555555555104', previous_status: null, new_status: 'submitted', changed_by: citizenTwoId, note: 'Report submitted by citizen.', created_at: daysAgo(2) },
      { id: '99999999-8', issue_id: '55555555-5555-4555-8555-555555555104', previous_status: 'submitted', new_status: 'under_review', changed_by: citizenTwoId, note: 'Marked critical due to potable water loss.', created_at: hoursAgo(14) },
      { id: '99999999-9', issue_id: '55555555-5555-4555-8555-555555555105', previous_status: null, new_status: 'submitted', changed_by: citizenOneId, note: 'Report submitted by citizen.', created_at: hoursAgo(18) },
      { id: '99999999-10', issue_id: '55555555-5555-4555-8555-555555555106', previous_status: null, new_status: 'submitted', changed_by: citizenTwoId, note: 'Report submitted by citizen.', created_at: daysAgo(15) },
      { id: '99999999-11', issue_id: '55555555-5555-4555-8555-555555555106', previous_status: 'submitted', new_status: 'closed', changed_by: citizenTwoId, note: 'Benches repaired and confirmed.', created_at: daysAgo(3) },
      { id: '99999999-12', issue_id: '55555555-5555-4555-8555-555555555107', previous_status: null, new_status: 'submitted', changed_by: citizenOneId, note: 'Report submitted by citizen.', created_at: hoursAgo(8) },
      { id: '99999999-13', issue_id: '55555555-5555-4555-8555-555555555108', previous_status: null, new_status: 'submitted', changed_by: citizenTwoId, note: 'Report submitted by citizen.', created_at: daysAgo(3) },
    ],
    issue_votes: [
      { id: 'v-1', issue_id: '55555555-5555-4555-8555-555555555101', user_id: citizenOneId, created_at: daysAgo(5) },
      { id: 'v-2', issue_id: '55555555-5555-4555-8555-555555555101', user_id: citizenTwoId, created_at: daysAgo(4) },
      { id: 'v-4', issue_id: '55555555-5555-4555-8555-555555555102', user_id: citizenOneId, created_at: daysAgo(8) },
      { id: 'v-5', issue_id: '55555555-5555-4555-8555-555555555104', user_id: citizenOneId, created_at: daysAgo(1) },
      { id: 'v-6', issue_id: '55555555-5555-4555-8555-555555555104', user_id: citizenTwoId, created_at: daysAgo(1) },
    ],
    issue_comments: [
      {
        id: 'c-1',
        issue_id: '55555555-5555-4555-8555-555555555101',
        user_id: citizenTwoId,
        content: 'Passed here this morning — reflective safety cones are now placed until resurfacing begins.',
        created_at: hoursAgo(4),
        is_hidden: false,
      },
      {
        id: 'c-3',
        issue_id: '55555555-5555-4555-8555-555555555102',
        user_id: citizenTwoId,
        content: 'Confirmed! Footpath is clean and accessible again.',
        created_at: hoursAgo(20),
        is_hidden: false,
      },
    ],
    notifications: [],
    saved_reports: [],
    audit_logs: [],
  };
}

function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const json = JSON.stringify(db, null, 2);
  const tmpPath = `${DB_FILE}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmpPath, json, 'utf8');
    fs.renameSync(tmpPath, DB_FILE);
  } catch {
    fs.writeFileSync(DB_FILE, json, 'utf8');
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // ignore cleanup
      }
    }
  }
}

function upsertEnvUser(db, { email, username, password, fullName, role, jurisdictionId, invitedByAdmin }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) return false;

  let profile = db.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
  let changed = false;

  if (!profile) {
    profile = {
      id: crypto.randomUUID(),
      full_name: fullName,
      email: cleanEmail,
      phone: null,
      avatar_url: null,
      role,
      jurisdiction_id: jurisdictionId || null,
      is_active: true,
      invited_by_admin: Boolean(invitedByAdmin),
      created_at: new Date().toISOString(),
    };
    db.profiles.push(profile);
    changed = true;
  } else {
    if (profile.role !== role || Boolean(profile.invited_by_admin) !== Boolean(invitedByAdmin)) {
      profile.role = role;
      profile.invited_by_admin = Boolean(invitedByAdmin);
      changed = true;
    }
  }

  const credIdx = db.credentials.findIndex((c) => c.userId === profile.id);
  const cleanUsername = (username || cleanEmail.split('@')[0]).trim().toLowerCase();
  if (credIdx === -1) {
    db.credentials.push({
      userId: profile.id,
      username: cleanUsername,
      email: cleanEmail,
      ...hashPassword(password),
    });
    changed = true;
  } else {
    const existingCred = db.credentials[credIdx];
    if (!verifyPassword(password, existingCred.salt, existingCred.hash) || existingCred.username !== cleanUsername) {
      db.credentials[credIdx] = {
        userId: profile.id,
        username: cleanUsername,
        email: cleanEmail,
        ...hashPassword(password),
      };
      changed = true;
    }
  }
  return changed;
}

function loadDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  let db;
  let dirty = false;
  if (!fs.existsSync(DB_FILE)) {
    db = createInitialSeed();
    dirty = true;
  } else {
    const raw = fs.readFileSync(DB_FILE, 'utf8').replace(/^\uFEFF/, '');
    db = JSON.parse(raw);
  }

  // Provision private console & gov accounts solely from environment variables
  if (process.env.CONSOLE_EMAIL && process.env.CONSOLE_PASSWORD) {
    const changed = upsertEnvUser(db, {
      email: process.env.CONSOLE_EMAIL,
      username: process.env.CONSOLE_USERNAME || 'moderator',
      password: process.env.CONSOLE_PASSWORD,
      fullName: 'Platform Moderator',
      role: 'admin',
      jurisdictionId: null,
      invitedByAdmin: true,
    });
    if (changed) dirty = true;
  }

  if (process.env.GOV_SEED_EMAIL && process.env.GOV_SEED_PASSWORD) {
    const changed = upsertEnvUser(db, {
      email: process.env.GOV_SEED_EMAIL,
      username: process.env.GOV_SEED_USERNAME || process.env.GOV_SEED_EMAIL.split('@')[0],
      password: process.env.GOV_SEED_PASSWORD,
      fullName: process.env.GOV_SEED_NAME || 'Municipal Ward Officer',
      role: 'authority',
      jurisdictionId: process.env.GOV_SEED_JURISDICTION_ID || '44444444-4444-4444-8444-444444444101',
      invitedByAdmin: true,
    });
    if (changed) dirty = true;
  }

  if (dirty) writeDb(db);
  return db;
}

function readJsonBody(req, maxBytes = 20 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const str = Buffer.concat(chunks).toString('utf8');
        resolve(str ? JSON.parse(str) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function getBearerUser(req, db) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const uid = verifyToken(header.slice(7).trim());
  if (!uid) return null;
  const profile = db.profiles.find((p) => p.id === uid);
  if (!profile || !profile.is_active) return null;
  if (profile.role === 'admin' && !isAdminAllowed(profile)) return null;
  if (profile.role === 'authority' && !isGovAllowed(profile)) return null;
  return profile;
}

function sanitizePublicProfile(p) {
  if (!p) return { full_name: 'Citizen', role: 'citizen' };
  return {
    id: p.id,
    full_name: p.role === 'admin' ? 'Platform Moderator' : p.full_name,
    avatar_url: p.avatar_url || null,
    role: p.role,
  };
}

function sanitizeSelfProfile(p) {
  if (!p) return null;
  const { ...rest } = p;
  return rest;
}

function hydrateIssues(db, viewerId = null) {
  const catMap = new Map(db.issue_categories.map((c) => [c.id, c]));
  const jurMap = new Map(db.jurisdictions.map((j) => [j.id, j]));
  const profMap = new Map(db.profiles.map((p) => [p.id, sanitizePublicProfile(p)]));

  return db.issues.map((issue) => {
    const images = db.issue_images
      .filter((img) => img.issue_id === issue.id)
      .map((img) => ({ ...img, url: img.storage_path }));
    const votes = db.issue_votes.filter((v) => v.issue_id === issue.id);
    const comments = db.issue_comments.filter((c) => c.issue_id === issue.id && !c.is_hidden);
    const activeAssignment = db.issue_assignments.find(
      (a) => a.issue_id === issue.id && a.is_active
    );
    const jurisdiction = jurMap.get(issue.jurisdiction_id) || null;

    return {
      ...issue,
      category: catMap.get(issue.category_id) || null,
      jurisdiction,
      state_code: jurisdiction?.state_code || '',
      reporter: profMap.get(issue.created_by) || { full_name: 'Citizen', role: 'citizen' },
      assigned_authority: activeAssignment
        ? profMap.get(activeAssignment.authority_id) || null
        : null,
      images,
      cover_image: images.find((i) => i.image_type === 'report')?.url || images[0]?.url || null,
      vote_count: votes.length,
      comment_count: comments.length,
      has_voted: viewerId ? votes.some((v) => v.user_id === viewerId) : false,
      has_saved: viewerId
        ? db.saved_reports.some((s) => s.issue_id === issue.id && s.user_id === viewerId)
        : false,
    };
  });
}

function filterAndSortIssues(items, params) {
  const search = (params.get('search') || '').trim().toLowerCase();
  const categoryId = params.get('categoryId') || '';
  const status = params.get('status') || '';
  const priority = params.get('priority') || '';
  const jurisdictionId = params.get('jurisdictionId') || '';
  const stateCode = params.get('stateCode') || '';
  const createdBy = params.get('createdBy') || '';
  const sortBy = params.get('sortBy') || 'newest';

  const filtered = items.filter((item) => {
    if (search) {
      const hay = `${item.tracking_number} ${item.title} ${item.description} ${item.address} ${item.jurisdiction?.name || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    if (categoryId && item.category_id !== categoryId) return false;
    if (status && item.status !== status) return false;
    if (priority && item.priority !== priority) return false;
    if (jurisdictionId && item.jurisdiction_id !== jurisdictionId) return false;
    if (stateCode && item.state_code !== stateCode) return false;
    if (createdBy && item.created_by !== createdBy) return false;
    return true;
  });

  if (sortBy === 'most_voted') {
    filtered.sort((a, b) => b.vote_count - a.vote_count || new Date(b.created_at) - new Date(a.created_at));
  } else if (sortBy === 'oldest') {
    filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  } else {
    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  return filtered;
}

export function createCivicFixApiHandler() {
  const sseClients = new Set();
  loadDb();

  const broadcastEvent = (payload) => {
    const msg = `event: update\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(msg);
      } catch {
        sseClients.delete(res);
      }
    }
  };

  return async function handleApiRequest(req, res, next) {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const pathname = parsedUrl.pathname;
    const params = parsedUrl.searchParams;
    const method = req.method || 'GET';

    if (!pathname.startsWith('/api/')) {
      return next ? next() : false;
    }

    // 1. SSE Event Stream
    if (pathname === '/api/events' && method === 'GET') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
      sseClients.add(res);
      const heartbeat = setInterval(() => {
        try {
          res.write(`: ping ${Date.now()}\n\n`);
        } catch {
          clearInterval(heartbeat);
          sseClients.delete(res);
        }
      }, 20000);
      req.on('close', () => {
        clearInterval(heartbeat);
        sseClients.delete(res);
      });
      return true;
    }

    if (pathname === '/api/health' && method === 'GET') {
      sendJson(res, 200, { ok: true, mode: 'standalone' });
      return true;
    }

    const db = loadDb();
    const authUser = getBearerUser(req, db);

    // 2. Auth Endpoints
    if (pathname === '/api/auth/login' && method === 'POST') {
      try {
        const { identifier, email, password } = await readJsonBody(req);
        const loginId = String(identifier || email || '').trim().toLowerCase();
        if (!loginId || !password) {
          sendJson(res, 400, { error: 'Username or email and password are required.' });
          return true;
        }

        const cred = db.credentials.find(
          (c) =>
            c.email.toLowerCase() === loginId ||
            (c.username && c.username.toLowerCase() === loginId)
        );
        if (!cred || !verifyPassword(password, cred.salt, cred.hash)) {
          sendJson(res, 401, { error: 'Invalid credentials. Check your email/username and password.' });
          return true;
        }

        const profile = db.profiles.find((p) => p.id === cred.userId);
        if (!profile || !profile.is_active) {
          sendJson(res, 403, { error: 'This account is inactive or suspended.' });
          return true;
        }
        if (profile.role === 'admin' && !isAdminAllowed(profile)) {
          sendJson(res, 401, { error: 'Invalid credentials.' });
          return true;
        }
        if (profile.role === 'authority' && !isGovAllowed(profile)) {
          sendJson(res, 401, { error: 'Invalid credentials.' });
          return true;
        }

        const token = createToken(profile.id);
        sendJson(res, 200, { token, user: sanitizeSelfProfile(profile), profile: sanitizeSelfProfile(profile) });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    if (pathname === '/api/auth/register' && method === 'POST') {
      try {
        const { fullName, email, phone, password } = await readJsonBody(req);
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!fullName || !cleanEmail || !password || password.length < 8) {
          sendJson(res, 400, { error: 'Valid full name, email, and 8+ character password required.' });
          return true;
        }

        const exists =
          db.profiles.some((p) => p.email.toLowerCase() === cleanEmail) ||
          db.credentials.some((c) => c.email.toLowerCase() === cleanEmail);
        if (exists) {
          sendJson(res, 409, { error: 'An account with this email already exists.' });
          return true;
        }

        const newId = crypto.randomUUID();
        const newProfile = {
          id: newId,
          full_name: String(fullName).trim(),
          email: cleanEmail,
          phone: phone ? String(phone).trim() : null,
          avatar_url: null,
          role: 'citizen', // Public sign-up is strictly citizen-only
          jurisdiction_id: null,
          is_active: true,
          invited_by_admin: false,
          created_at: new Date().toISOString(),
        };
        const { salt, hash } = hashPassword(password);
        db.profiles.push(newProfile);
        db.credentials.push({
          userId: newId,
          username: cleanEmail.split('@')[0],
          email: cleanEmail,
          salt,
          hash,
        });
        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'user_registered', ts: Date.now() });

        const token = createToken(newId);
        sendJson(res, 201, { token, user: newProfile, profile: newProfile });
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      if (!authUser) {
        sendJson(res, 200, { user: null, profile: null });
        return true;
      }
      const jur = authUser.jurisdiction_id
        ? db.jurisdictions.find((j) => j.id === authUser.jurisdiction_id) || null
        : null;
      const hydrated = { ...sanitizeSelfProfile(authUser), jurisdiction: jur };
      sendJson(res, 200, { user: hydrated, profile: hydrated });
      return true;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      sendJson(res, 200, { ok: true });
      return true;
    }

    // 3. Public Read Endpoints (Sanitized, Zero Sensitive Fields)
    if (pathname === '/api/public/categories' && method === 'GET') {
      const includeInactive = params.get('includeInactive') === 'true' && isAdminAllowed(authUser);
      const rows = includeInactive
        ? db.issue_categories
        : db.issue_categories.filter((c) => c.is_active);
      sendJson(res, 200, rows);
      return true;
    }

    if (pathname === '/api/public/jurisdictions' && method === 'GET') {
      sendJson(res, 200, db.jurisdictions);
      return true;
    }

    if (pathname === '/api/public/stats' && method === 'GET') {
      const totalReports = db.issues.length;
      const inProgress = db.issues.filter((i) =>
        ['assigned', 'in_progress', 'under_review', 'reopened'].includes(i.status)
      ).length;
      const resolved = db.issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length;
      const verifiedAuthorities = db.profiles.filter((p) => isGovAllowed(p)).length;
      sendJson(res, 200, { totalReports, inProgress, resolved, verifiedAuthorities });
      return true;
    }

    if (pathname === '/api/public/issues' && method === 'GET') {
      const hydrated = hydrateIssues(db, authUser?.id || null);
      sendJson(res, 200, filterAndSortIssues(hydrated, params));
      return true;
    }

    const pubIssueMatch = pathname.match(/^\/api\/public\/issues\/([^/]+)$/);
    if (pubIssueMatch && method === 'GET') {
      const issueId = pubIssueMatch[1];
      const hydrated = hydrateIssues(db, authUser?.id || null);
      const issue = hydrated.find((i) => i.id === issueId);
      if (!issue) {
        sendJson(res, 404, { error: 'Report not found' });
        return true;
      }

      const profMap = new Map(db.profiles.map((p) => [p.id, sanitizePublicProfile(p)]));
      const activeAssignment =
        db.issue_assignments.find((a) => a.issue_id === issueId && a.is_active) || null;
      const isModerator =
        isAdminAllowed(authUser) ||
        (isGovAllowed(authUser) && activeAssignment?.authority_id === authUser?.id);

      const history = db.issue_status_history
        .filter((h) => h.issue_id === issueId)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map((h) => ({ ...h, actor: profMap.get(h.changed_by) || { full_name: 'System', role: 'admin' } }));

      const comments = db.issue_comments
        .filter((c) => c.issue_id === issueId && (!c.is_hidden || isModerator || c.user_id === authUser?.id))
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map((c) => ({ ...c, author: profMap.get(c.user_id) || { full_name: 'Citizen', role: 'citizen' } }));

      sendJson(res, 200, {
        ...issue,
        history,
        comments,
        activeAssignment,
        duplicateTarget: issue.duplicate_of
          ? hydrated.find((i) => i.id === issue.duplicate_of) || null
          : null,
      });
      return true;
    }

    // 4. Authenticated Citizen / Account-Required Endpoints
    if (pathname === '/api/issues' && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'An active account is required to submit a civic report.' });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const lat = Number(body.latitude);
        const lng = Number(body.longitude);
        if (
          !body.title ||
          String(body.title).trim().length < 6 ||
          !body.description ||
          String(body.description).trim().length < 20 ||
          !body.categoryId ||
          !body.jurisdictionId ||
          !body.address ||
          !Number.isFinite(lat) ||
          lat < 6.0 ||
          lat > 38.0 ||
          !Number.isFinite(lng) ||
          lng < 68.0 ||
          lng > 98.0
        ) {
          sendJson(res, 400, { error: 'Complete issue details and a valid India location are required.' });
          return true;
        }

        const seq = db.trackingSeq || 1010;
        db.trackingSeq = seq + 1;
        const issueId = crypto.randomUUID();
        const nowIso = new Date().toISOString();
        const newIssue = {
          id: issueId,
          tracking_number: `CF-${new Date().getFullYear()}-${String(seq).padStart(6, '0')}`,
          title: String(body.title).trim(),
          description: String(body.description).trim(),
          category_id: body.categoryId,
          created_by: authUser.id,
          jurisdiction_id: body.jurisdictionId,
          latitude: lat,
          longitude: lng,
          address: String(body.address).trim(),
          status: 'submitted',
          priority: ['low', 'medium', 'high', 'critical'].includes(body.priority)
            ? body.priority
            : 'medium',
          duplicate_of: null,
          created_at: nowIso,
          updated_at: nowIso,
        };
        db.issues.unshift(newIssue);

        const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];
        for (const dataUrl of images) {
          if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
            db.issue_images.push({
              id: crypto.randomUUID(),
              issue_id: issueId,
              storage_path: dataUrl,
              image_type: 'report',
              uploaded_by: authUser.id,
              created_at: nowIso,
            });
          }
        }

        db.issue_status_history.push({
          id: crypto.randomUUID(),
          issue_id: issueId,
          previous_status: null,
          new_status: 'submitted',
          changed_by: authUser.id,
          note: 'Report submitted by citizen.',
          created_at: nowIso,
        });

        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'issues', ts: Date.now() });
        sendJson(res, 201, newIssue);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    const editMatch = pathname.match(/^\/api\/issues\/([^/]+)$/);
    if (editMatch && method === 'PATCH') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const idx = db.issues.findIndex((i) => i.id === editMatch[1]);
        if (idx === -1) {
          sendJson(res, 404, { error: 'Issue not found' });
          return true;
        }
        const issue = db.issues[idx];
        if (issue.created_by !== authUser.id || issue.status !== 'submitted') {
          sendJson(res, 403, { error: 'Only your own submitted reports can be edited.' });
          return true;
        }
        db.issues[idx] = {
          ...issue,
          title: String(body.title || issue.title).trim(),
          description: String(body.description || issue.description).trim(),
          address: String(body.address || issue.address).trim(),
          priority: body.priority || issue.priority,
          updated_at: new Date().toISOString(),
        };
        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'issues', ts: Date.now() });
        sendJson(res, 200, db.issues[idx]);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    const voteMatch = pathname.match(/^\/api\/issues\/([^/]+)\/vote$/);
    if (voteMatch && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Please sign in to support reports.' });
        return true;
      }
      const issueId = voteMatch[1];
      const existingIdx = db.issue_votes.findIndex(
        (v) => v.issue_id === issueId && v.user_id === authUser.id
      );
      let voted = false;
      if (existingIdx >= 0) {
        db.issue_votes.splice(existingIdx, 1);
      } else {
        db.issue_votes.push({
          id: crypto.randomUUID(),
          issue_id: issueId,
          user_id: authUser.id,
          created_at: new Date().toISOString(),
        });
        voted = true;
      }
      writeDb(db);
      broadcastEvent({ type: 'db_update', reason: 'issue_votes', ts: Date.now() });
      sendJson(res, 200, { voted });
      return true;
    }

    const saveMatch = pathname.match(/^\/api\/issues\/([^/]+)\/save$/);
    if (saveMatch && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Please sign in to save reports.' });
        return true;
      }
      const issueId = saveMatch[1];
      const idx = db.saved_reports.findIndex(
        (s) => s.issue_id === issueId && s.user_id === authUser.id
      );
      let saved = false;
      if (idx >= 0) {
        db.saved_reports.splice(idx, 1);
      } else {
        db.saved_reports.push({
          id: crypto.randomUUID(),
          issue_id: issueId,
          user_id: authUser.id,
          created_at: new Date().toISOString(),
        });
        saved = true;
      }
      writeDb(db);
      broadcastEvent({ type: 'db_update', reason: 'saved_reports', ts: Date.now() });
      sendJson(res, 200, { saved });
      return true;
    }

    const commentMatch = pathname.match(/^\/api\/issues\/([^/]+)\/comments$/);
    if (commentMatch && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Please sign in to post a comment.' });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const content = String(body.content || '').trim();
        if (content.length < 2) {
          sendJson(res, 400, { error: 'Comment cannot be empty.' });
          return true;
        }
        const comment = {
          id: crypto.randomUUID(),
          issue_id: commentMatch[1],
          user_id: authUser.id,
          content,
          created_at: new Date().toISOString(),
          is_hidden: false,
        };
        db.issue_comments.push(comment);
        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'issue_comments', ts: Date.now() });
        sendJson(res, 201, comment);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    const reviewMatch = pathname.match(/^\/api\/issues\/([^/]+)\/review$/);
    if (reviewMatch && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const action = body.action;
        const cleanNote = String(body.note || '').trim();
        if (!['confirm', 'reopen'].includes(action)) {
          sendJson(res, 400, { error: 'Action must be confirm or reopen.' });
          return true;
        }
        if (action === 'reopen' && cleanNote.length < 6) {
          sendJson(res, 400, { error: 'Please explain why the issue still needs work (at least 6 characters).' });
          return true;
        }

        const idx = db.issues.findIndex((i) => i.id === reviewMatch[1]);
        if (idx === -1) {
          sendJson(res, 404, { error: 'Issue not found.' });
          return true;
        }
        const issue = db.issues[idx];
        if (issue.created_by !== authUser.id) {
          sendJson(res, 403, { error: 'Only the original citizen reporter can confirm or reopen.' });
          return true;
        }
        const prevStatus = issue.status;
        if (action === 'confirm' && prevStatus !== 'resolved') {
          sendJson(res, 400, { error: 'Only resolved issues can be confirmed.' });
          return true;
        }
        if (action === 'reopen' && !['resolved', 'closed'].includes(prevStatus)) {
          sendJson(res, 400, { error: 'Only resolved or closed issues can be reopened.' });
          return true;
        }

        const nextStatus = action === 'confirm' ? 'closed' : 'reopened';
        const nowIso = new Date().toISOString();
        const historyNote =
          cleanNote ||
          (action === 'confirm'
            ? 'Citizen verified the fix and confirmed closure.'
            : 'Citizen reopened the report.');

        db.issues[idx] = { ...issue, status: nextStatus, updated_at: nowIso };
        const images = Array.isArray(body.images) ? body.images.slice(0, 2) : [];
        for (const dataUrl of images) {
          if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
            db.issue_images.push({
              id: crypto.randomUUID(),
              issue_id: issue.id,
              storage_path: dataUrl,
              image_type: 'report',
              uploaded_by: authUser.id,
              created_at: nowIso,
            });
          }
        }

        db.issue_status_history.push({
          id: crypto.randomUUID(),
          issue_id: issue.id,
          previous_status: prevStatus,
          new_status: nextStatus,
          changed_by: authUser.id,
          note: historyNote,
          created_at: nowIso,
        });

        const activeAssignment = db.issue_assignments.find(
          (a) => a.issue_id === issue.id && a.is_active
        );
        if (activeAssignment) {
          db.notifications.unshift({
            id: crypto.randomUUID(),
            user_id: activeAssignment.authority_id,
            issue_id: issue.id,
            title:
              action === 'confirm'
                ? `Resolution confirmed: ${issue.tracking_number}`
                : `Issue reopened by citizen: ${issue.tracking_number}`,
            message:
              action === 'confirm'
                ? `${authUser.full_name} confirmed "${issue.title}" is resolved and closed the case.`
                : `${authUser.full_name} reopened "${issue.title}": ${historyNote}`,
            is_read: false,
            created_at: nowIso,
          });
        }

        db.audit_logs.unshift({
          id: crypto.randomUUID(),
          actor_id: authUser.id,
          action: action === 'confirm' ? 'issue_confirmed_by_citizen' : 'issue_reopened_by_citizen',
          target_type: 'issue',
          target_id: issue.id,
          metadata: {
            tracking_number: issue.tracking_number,
            previous_status: prevStatus,
            new_status: nextStatus,
            note: historyNote,
          },
          created_at: nowIso,
        });

        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'issues', ts: Date.now() });
        sendJson(res, 200, db.issues[idx]);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    const dupMatch = pathname.match(/^\/api\/issues\/([^/]+)\/duplicate$/);
    if (dupMatch && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const idx = db.issues.findIndex((i) => i.id === dupMatch[1]);
        if (idx === -1) {
          sendJson(res, 404, { error: 'Issue not found' });
          return true;
        }
        const issue = db.issues[idx];
        issue.duplicate_of = body.duplicateOfId || null;
        const nowIso = new Date().toISOString();

        if (isAdminAllowed(authUser)) {
          const prevStatus = issue.status;
          issue.status = 'duplicate';
          issue.updated_at = nowIso;
          db.issue_status_history.push({
            id: crypto.randomUUID(),
            issue_id: issue.id,
            previous_status: prevStatus,
            new_status: 'duplicate',
            changed_by: authUser.id,
            note: body.note || 'Marked as duplicate report',
            created_at: nowIso,
          });
        }

        db.audit_logs.unshift({
          id: crypto.randomUUID(),
          actor_id: authUser.id,
          action: 'duplicate_flagged',
          target_type: 'issue',
          target_id: issue.id,
          metadata: { duplicate_of: body.duplicateOfId || null, note: body.note || '' },
          created_at: nowIso,
        });
        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'issues', ts: Date.now() });
        sendJson(res, 200, issue);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    // 5. Personal User Endpoints (/api/me/*)
    if (pathname === '/api/me/saved' && method === 'GET') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      const all = hydrateIssues(db, authUser.id);
      sendJson(res, 200, all.filter((i) => i.has_saved));
      return true;
    }

    if (pathname === '/api/me/notifications' && method === 'GET') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      const rows = db.notifications
        .filter((n) => n.user_id === authUser.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      sendJson(res, 200, rows);
      return true;
    }

    const readNotifMatch = pathname.match(/^\/api\/me\/notifications\/([^/]+)\/read$/);
    if (readNotifMatch && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      const item = db.notifications.find(
        (n) => n.id === readNotifMatch[1] && n.user_id === authUser.id
      );
      if (item) {
        item.is_read = true;
        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'notifications', ts: Date.now() });
      }
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (pathname === '/api/me/notifications/read-all' && method === 'POST') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      db.notifications.forEach((n) => {
        if (n.user_id === authUser.id) n.is_read = true;
      });
      writeDb(db);
      broadcastEvent({ type: 'db_update', reason: 'notifications', ts: Date.now() });
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (pathname === '/api/me/profile' && method === 'PATCH') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      try {
        const body = await readJsonBody(req);
        const idx = db.profiles.findIndex((p) => p.id === authUser.id);
        db.profiles[idx] = {
          ...db.profiles[idx],
          full_name: String(body.fullName || db.profiles[idx].full_name).trim(),
          phone: body.phone !== undefined ? String(body.phone || '').trim() || null : db.profiles[idx].phone,
        };
        writeDb(db);
        broadcastEvent({ type: 'db_update', reason: 'profiles', ts: Date.now() });
        sendJson(res, 200, sanitizeSelfProfile(db.profiles[idx]));
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
      return true;
    }

    if (pathname === '/api/me/export' && method === 'GET') {
      if (!authUser) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return true;
      }
      sendJson(res, 200, {
        profile: sanitizeSelfProfile(authUser),
        issues: db.issues.filter((i) => i.created_by === authUser.id),
        comments: db.issue_comments.filter((c) => c.user_id === authUser.id),
        exportedAt: new Date().toISOString(),
      });
      return true;
    }

    // 6. Private Government Endpoints (/api/gov/*) — Stealth 404 unless allowlisted/invited gov user
    if (pathname.startsWith('/api/gov/')) {
      if (!isGovAllowed(authUser)) {
        sendJson(res, 404, { error: 'Not found' });
        return true;
      }

      if (pathname === '/api/gov/assigned' && method === 'GET') {
        const all = hydrateIssues(db, authUser.id);
        sendJson(res, 200, all.filter((i) => i.assigned_authority?.id === authUser.id));
        return true;
      }

      if (pathname === '/api/gov/jurisdiction' && method === 'GET') {
        if (!authUser.jurisdiction_id) {
          sendJson(res, 200, []);
          return true;
        }
        const all = hydrateIssues(db, authUser.id);
        sendJson(res, 200, all.filter((i) => i.jurisdiction_id === authUser.jurisdiction_id));
        return true;
      }

      if (pathname === '/api/gov/updates' && method === 'GET') {
        const issueMap = new Map(db.issues.map((i) => [i.id, i]));
        const updates = db.issue_status_history
          .filter((h) => h.changed_by === authUser.id)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .map((h) => ({ ...h, issue: issueMap.get(h.issue_id) || null }));
        sendJson(res, 200, updates);
        return true;
      }

      const govStatusMatch = pathname.match(/^\/api\/gov\/issues\/([^/]+)\/status$/);
      if (govStatusMatch && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const issueId = govStatusMatch[1];
          const idx = db.issues.findIndex((i) => i.id === issueId);
          if (idx === -1) {
            sendJson(res, 404, { error: 'Issue not found' });
            return true;
          }
          const isAssigned = db.issue_assignments.some(
            (a) => a.issue_id === issueId && a.authority_id === authUser.id && a.is_active
          );
          if (!isAssigned) {
            sendJson(res, 403, { error: 'You can only update reports assigned to your queue.' });
            return true;
          }

          const issue = db.issues[idx];
          const prevStatus = issue.status;
          const nowIso = new Date().toISOString();
          db.issues[idx] = { ...issue, status: body.status, updated_at: nowIso };
          db.issue_status_history.push({
            id: crypto.randomUUID(),
            issue_id: issueId,
            previous_status: prevStatus,
            new_status: body.status,
            changed_by: authUser.id,
            note: String(body.note || '').trim() || `Status updated to ${body.status.replace('_', ' ')}`,
            created_at: nowIso,
          });

          const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
          for (const dataUrl of images) {
            if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
              db.issue_images.push({
                id: crypto.randomUUID(),
                issue_id: issueId,
                storage_path: dataUrl,
                image_type: 'resolution',
                uploaded_by: authUser.id,
                created_at: nowIso,
              });
            }
          }

          db.notifications.unshift({
            id: crypto.randomUUID(),
            user_id: issue.created_by,
            issue_id: issueId,
            title: `Status updated: ${issue.tracking_number}`,
            message: `${authUser.full_name} moved "${issue.title}" to ${body.status.replace('_', ' ')}.`,
            is_read: false,
            created_at: nowIso,
          });

          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'issue_status_updated',
            target_type: 'issue',
            target_id: issueId,
            metadata: {
              tracking_number: issue.tracking_number,
              previous_status: prevStatus,
              new_status: body.status,
              note: body.note || '',
            },
            created_at: nowIso,
          });

          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issues', ts: Date.now() });
          sendJson(res, 200, db.issues[idx]);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      const govModMatch = pathname.match(/^\/api\/gov\/comments\/([^/]+)\/moderate$/);
      if (govModMatch && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const idx = db.issue_comments.findIndex((c) => c.id === govModMatch[1]);
          if (idx === -1) {
            sendJson(res, 404, { error: 'Comment not found' });
            return true;
          }
          const issueId = db.issue_comments[idx].issue_id;
          const isAssigned = db.issue_assignments.some(
            (a) => a.issue_id === issueId && a.authority_id === authUser.id && a.is_active
          );
          if (!isAssigned) {
            sendJson(res, 403, { error: 'Not assigned to this report' });
            return true;
          }
          db.issue_comments[idx].is_hidden = Boolean(body.isHidden);
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: body.isHidden ? 'comment_hidden' : 'comment_restored',
            target_type: 'issue_comment',
            target_id: govModMatch[1],
            metadata: { issue_id: issueId },
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issue_comments', ts: Date.now() });
          sendJson(res, 200, db.issue_comments[idx]);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      sendJson(res, 404, { error: 'Not found' });
      return true;
    }

    // 7. Private Console Endpoints (/api/console/*) — Stealth 404 unless allowlisted admin
    if (pathname.startsWith('/api/console/')) {
      if (!isAdminAllowed(authUser)) {
        sendJson(res, 404, { error: 'Not found' });
        return true;
      }

      if (pathname === '/api/console/users' && method === 'GET') {
        const jurMap = new Map(db.jurisdictions.map((j) => [j.id, j]));
        sendJson(
          res,
          200,
          db.profiles.map((p) => ({
            ...sanitizeSelfProfile(p),
            jurisdiction: p.jurisdiction_id ? jurMap.get(p.jurisdiction_id) || null : null,
          }))
        );
        return true;
      }

      if (pathname === '/api/console/gov-users' && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const cleanEmail = String(body.email || '').trim().toLowerCase();
          if (!body.fullName || !cleanEmail || !body.password || String(body.password).length < 8) {
            sendJson(res, 400, { error: 'Name, email, and 8+ character password are required.' });
            return true;
          }
          const exists =
            db.profiles.some((p) => p.email.toLowerCase() === cleanEmail) ||
            db.credentials.some((c) => c.email.toLowerCase() === cleanEmail);
          if (exists) {
            sendJson(res, 409, { error: 'An account with this email already exists.' });
            return true;
          }
          const newId = crypto.randomUUID();
          const govProfile = {
            id: newId,
            full_name: String(body.fullName).trim(),
            email: cleanEmail,
            phone: body.phone ? String(body.phone).trim() : null,
            avatar_url: null,
            role: 'authority',
            jurisdiction_id: body.jurisdictionId || null,
            is_active: true,
            invited_by_admin: true,
            created_at: new Date().toISOString(),
          };
          db.profiles.push(govProfile);
          db.credentials.push({
            userId: newId,
            username: cleanEmail.split('@')[0],
            email: cleanEmail,
            ...hashPassword(body.password),
          });
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'gov_account_created',
            target_type: 'profile',
            target_id: newId,
            metadata: { email: cleanEmail, jurisdiction_id: body.jurisdictionId || null },
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'profiles', ts: Date.now() });
          sendJson(res, 201, govProfile);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      const userMatch = pathname.match(/^\/api\/console\/users\/([^/]+)$/);
      if (userMatch && method === 'PATCH') {
        try {
          const body = await readJsonBody(req);
          const idx = db.profiles.findIndex((p) => p.id === userMatch[1]);
          if (idx === -1) {
            sendJson(res, 404, { error: 'User not found' });
            return true;
          }
          const nextUpdates = {};
          if (body.role !== undefined && ['citizen', 'authority', 'admin'].includes(body.role)) {
            nextUpdates.role = body.role;
            if (body.role === 'authority') nextUpdates.invited_by_admin = true;
          }
          if (body.is_active !== undefined) nextUpdates.is_active = Boolean(body.is_active);
          if (body.jurisdiction_id !== undefined) nextUpdates.jurisdiction_id = body.jurisdiction_id || null;

          db.profiles[idx] = { ...db.profiles[idx], ...nextUpdates };
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'user_updated',
            target_type: 'profile',
            target_id: userMatch[1],
            metadata: nextUpdates,
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'profiles', ts: Date.now() });
          sendJson(res, 200, sanitizeSelfProfile(db.profiles[idx]));
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      if (pathname === '/api/console/applications' && method === 'GET') {
        const profMap = new Map(db.profiles.map((p) => [p.id, p]));
        const jurMap = new Map(db.jurisdictions.map((j) => [j.id, j]));
        const rows = db.authority_applications
          .map((app) => ({
            ...app,
            applicant: profMap.get(app.user_id) || null,
            jurisdiction: jurMap.get(app.jurisdiction_id) || null,
          }))
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        sendJson(res, 200, rows);
        return true;
      }

      const appRevMatch = pathname.match(/^\/api\/console\/applications\/([^/]+)\/review$/);
      if (appRevMatch && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          if (!['approved', 'rejected'].includes(body.decision)) {
            sendJson(res, 400, { error: 'Decision must be approved or rejected' });
            return true;
          }
          const idx = db.authority_applications.findIndex((a) => a.id === appRevMatch[1]);
          if (idx === -1) {
            sendJson(res, 404, { error: 'Application not found' });
            return true;
          }
          const nowIso = new Date().toISOString();
          const app = db.authority_applications[idx];
          db.authority_applications[idx] = {
            ...app,
            verification_status: body.decision,
            review_note: body.note ? String(body.note).trim() : null,
            reviewed_by: authUser.id,
            reviewed_at: nowIso,
          };
          if (body.decision === 'approved') {
            const uIdx = db.profiles.findIndex((p) => p.id === app.user_id);
            if (uIdx >= 0) {
              db.profiles[uIdx].role = 'authority';
              db.profiles[uIdx].jurisdiction_id = app.jurisdiction_id;
              db.profiles[uIdx].invited_by_admin = true;
            }
          }
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: `authority_application_${body.decision}`,
            target_type: 'authority_application',
            target_id: app.id,
            metadata: { organization_name: app.organization_name, note: body.note || '' },
            created_at: nowIso,
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'authority_applications', ts: Date.now() });
          sendJson(res, 200, db.authority_applications[idx]);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      const assignMatch = pathname.match(/^\/api\/console\/issues\/([^/]+)\/assign$/);
      if (assignMatch && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const issueIdx = db.issues.findIndex((i) => i.id === assignMatch[1]);
          const authority = db.profiles.find((p) => p.id === body.authorityId && isGovAllowed(p));
          if (issueIdx === -1) {
            sendJson(res, 404, { error: 'Issue not found' });
            return true;
          }
          if (!authority) {
            sendJson(res, 400, { error: 'Selected active official not found' });
            return true;
          }
          const nowIso = new Date().toISOString();
          db.issue_assignments.forEach((a) => {
            if (a.issue_id === assignMatch[1]) a.is_active = false;
          });
          const assignment = {
            id: crypto.randomUUID(),
            issue_id: assignMatch[1],
            authority_id: authority.id,
            assigned_by: authUser.id,
            assigned_at: nowIso,
            is_active: true,
          };
          db.issue_assignments.push(assignment);

          const prevStatus = db.issues[issueIdx].status;
          db.issues[issueIdx].status = 'assigned';
          db.issues[issueIdx].updated_at = nowIso;

          db.issue_status_history.push({
            id: crypto.randomUUID(),
            issue_id: assignMatch[1],
            previous_status: prevStatus,
            new_status: 'assigned',
            changed_by: authUser.id,
            note: String(body.note || '').trim() || `Assigned to verified authority: ${authority.full_name}`,
            created_at: nowIso,
          });

          db.notifications.unshift(
            {
              id: crypto.randomUUID(),
              user_id: authority.id,
              issue_id: assignMatch[1],
              title: `New issue assigned: ${db.issues[issueIdx].tracking_number}`,
              message: `You were assigned "${db.issues[issueIdx].title}".`,
              is_read: false,
              created_at: nowIso,
            },
            {
              id: crypto.randomUUID(),
              user_id: db.issues[issueIdx].created_by,
              issue_id: assignMatch[1],
              title: `Report assigned: ${db.issues[issueIdx].tracking_number}`,
              message: `Your report was assigned to ${authority.full_name}.`,
              is_read: false,
              created_at: nowIso,
            }
          );

          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'issue_assigned',
            target_type: 'issue',
            target_id: assignMatch[1],
            metadata: {
              tracking_number: db.issues[issueIdx].tracking_number,
              authority_name: authority.full_name,
              note: body.note || '',
            },
            created_at: nowIso,
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issue_assignments', ts: Date.now() });
          sendJson(res, 200, assignment);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      const consoleStatusMatch = pathname.match(/^\/api\/console\/issues\/([^/]+)\/status$/);
      if (consoleStatusMatch && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const idx = db.issues.findIndex((i) => i.id === consoleStatusMatch[1]);
          if (idx === -1) {
            sendJson(res, 404, { error: 'Issue not found' });
            return true;
          }
          const issue = db.issues[idx];
          const prevStatus = issue.status;
          const nowIso = new Date().toISOString();
          db.issues[idx] = { ...issue, status: body.status, updated_at: nowIso };
          db.issue_status_history.push({
            id: crypto.randomUUID(),
            issue_id: issue.id,
            previous_status: prevStatus,
            new_status: body.status,
            changed_by: authUser.id,
            note: String(body.note || '').trim() || `Status updated to ${body.status.replace('_', ' ')}`,
            created_at: nowIso,
          });
          db.notifications.unshift({
            id: crypto.randomUUID(),
            user_id: issue.created_by,
            issue_id: issue.id,
            title: `Status updated: ${issue.tracking_number}`,
            message: `Platform Moderator moved "${issue.title}" to ${body.status.replace('_', ' ')}.`,
            is_read: false,
            created_at: nowIso,
          });
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'issue_status_updated',
            target_type: 'issue',
            target_id: issue.id,
            metadata: {
              tracking_number: issue.tracking_number,
              previous_status: prevStatus,
              new_status: body.status,
              note: body.note || '',
            },
            created_at: nowIso,
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issues', ts: Date.now() });
          sendJson(res, 200, db.issues[idx]);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      if (pathname === '/api/console/categories' && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const cat = {
            id: crypto.randomUUID(),
            name: String(body.name || '').trim(),
            description: String(body.description || '').trim(),
            icon: String(body.icon || 'AlertCircle').trim(),
            is_active: true,
          };
          db.issue_categories.push(cat);
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'category_created',
            target_type: 'issue_category',
            target_id: cat.id,
            metadata: { name: cat.name },
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issue_categories', ts: Date.now() });
          sendJson(res, 201, cat);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      const catToggleMatch = pathname.match(/^\/api\/console\/categories\/([^/]+)$/);
      if (catToggleMatch && method === 'PATCH') {
        try {
          const body = await readJsonBody(req);
          const cat = db.issue_categories.find((c) => c.id === catToggleMatch[1]);
          if (!cat) {
            sendJson(res, 404, { error: 'Category not found' });
            return true;
          }
          cat.is_active = Boolean(body.isActive);
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'category_toggled',
            target_type: 'issue_category',
            target_id: cat.id,
            metadata: { is_active: cat.is_active },
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issue_categories', ts: Date.now() });
          sendJson(res, 200, cat);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      if (pathname === '/api/console/jurisdictions' && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const jur = {
            id: crypto.randomUUID(),
            name: String(body.name || '').trim(),
            type: body.type,
            parent_id: body.parentId || null,
            state_code: String(body.stateCode || '').trim().toUpperCase(),
            district_code: body.districtCode ? String(body.districtCode).trim() : null,
            created_at: new Date().toISOString(),
          };
          db.jurisdictions.push(jur);
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: 'jurisdiction_created',
            target_type: 'jurisdiction',
            target_id: jur.id,
            metadata: { name: jur.name, type: jur.type, state_code: jur.state_code },
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'jurisdictions', ts: Date.now() });
          sendJson(res, 201, jur);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      if (pathname === '/api/console/comments' && method === 'GET') {
        const profMap = new Map(db.profiles.map((p) => [p.id, p]));
        const issueMap = new Map(db.issues.map((i) => [i.id, i]));
        const rows = db.issue_comments
          .map((c) => ({
            ...c,
            author: profMap.get(c.user_id) || { full_name: 'Citizen' },
            issue: issueMap.get(c.issue_id) || null,
          }))
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        sendJson(res, 200, rows);
        return true;
      }

      const modCommentMatch = pathname.match(/^\/api\/console\/comments\/([^/]+)\/moderate$/);
      if (modCommentMatch && method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const idx = db.issue_comments.findIndex((c) => c.id === modCommentMatch[1]);
          if (idx === -1) {
            sendJson(res, 404, { error: 'Comment not found' });
            return true;
          }
          db.issue_comments[idx].is_hidden = Boolean(body.isHidden);
          db.audit_logs.unshift({
            id: crypto.randomUUID(),
            actor_id: authUser.id,
            action: body.isHidden ? 'comment_hidden' : 'comment_restored',
            target_type: 'issue_comment',
            target_id: modCommentMatch[1],
            metadata: { issue_id: db.issue_comments[idx].issue_id },
            created_at: new Date().toISOString(),
          });
          writeDb(db);
          broadcastEvent({ type: 'db_update', reason: 'issue_comments', ts: Date.now() });
          sendJson(res, 200, db.issue_comments[idx]);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
        }
        return true;
      }

      if (pathname === '/api/console/audit-logs' && method === 'GET') {
        const profMap = new Map(db.profiles.map((p) => [p.id, p]));
        const rows = db.audit_logs
          .map((l) => ({ ...l, actor: profMap.get(l.actor_id) || null }))
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        sendJson(res, 200, rows);
        return true;
      }

      if (pathname === '/api/console/analytics' && method === 'GET') {
        const issues = hydrateIssues(db, authUser.id);
        const statusCounts = {};
        const categoryCounts = {};
        const stateCounts = {};

        for (const issue of issues) {
          statusCounts[issue.status] = (statusCounts[issue.status] || 0) + 1;
          const catName = issue.category?.name || 'Uncategorized';
          categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
          const st = issue.state_code || 'IN';
          stateCounts[st] = (stateCounts[st] || 0) + 1;
        }

        const dayBuckets = new Map();
        for (let i = 13; i >= 0; i -= 1) {
          const d = new Date(Date.now() - i * 86400 * 1000);
          const key = d.toISOString().slice(5, 10);
          dayBuckets.set(key, { date: key, submitted: 0, resolved: 0 });
        }
        for (const issue of issues) {
          const createdKey = issue.created_at?.slice(5, 10);
          if (dayBuckets.has(createdKey)) dayBuckets.get(createdKey).submitted += 1;
          if (['resolved', 'closed'].includes(issue.status)) {
            const updatedKey = issue.updated_at?.slice(5, 10);
            if (dayBuckets.has(updatedKey)) dayBuckets.get(updatedKey).resolved += 1;
          }
        }

        sendJson(res, 200, {
          totals: {
            issues: issues.length,
            users: db.profiles.length,
            authorities: db.profiles.filter((u) => isGovAllowed(u)).length,
            pendingVerifications: db.authority_applications.filter(
              (a) => a.verification_status === 'pending'
            ).length,
            resolvedRate: issues.length
              ? Math.round(
                  (issues.filter((i) => ['resolved', 'closed'].includes(i.status)).length /
                    issues.length) *
                    100
                )
              : 0,
          },
          byStatus: Object.entries(statusCounts).map(([status, count]) => ({
            status: status.replace('_', ' '),
            count,
          })),
          byCategory: db.issue_categories.map((cat) => ({
            name: cat.name,
            count: categoryCounts[cat.name] || 0,
          })),
          byState: Object.entries(stateCounts)
            .map(([state, count]) => ({ state, count }))
            .sort((a, b) => b.count - a.count),
          trend: Array.from(dayBuckets.values()),
        });
        return true;
      }

      sendJson(res, 404, { error: 'Not found' });
      return true;
    }

    sendJson(res, 404, { error: 'Endpoint not found' });
    return true;
  };
}
