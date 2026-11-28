import { INDIA_BOUNDS } from './constants';

const EARTH_RADIUS_METERS = 6371000;

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const aLat = Number(lat1);
  const aLng = Number(lng1);
  const bLat = Number(lat2);
  const bLng = Number(lng2);

  if (![aLat, aLng, bLat, bLng].every(Number.isFinite)) {
    return Infinity;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '';
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m away`;
  return `${(meters / 1000).toFixed(1)} km away`;
}

export const INDIA_PIN_FALLBACK = [
  {
    id: 'pin-400058',
    keywords: ['400058', 'andheri west', 'sv road', 'mumbai'],
    displayName: 'SV Road, Andheri West, Mumbai, Maharashtra 400058',
    lat: 19.1192,
    lng: 72.8461,
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: 'MH',
    postcode: '400058',
  },
  {
    id: 'pin-400001',
    keywords: ['400001', 'fort', 'cst', 'mumbai'],
    displayName: 'Fort, Mumbai, Maharashtra 400001',
    lat: 18.9322,
    lng: 72.8347,
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: 'MH',
    postcode: '400001',
  },
  {
    id: 'pin-560038',
    keywords: ['560038', 'indiranagar', '100 feet road', 'bengaluru', 'bangalore'],
    displayName: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
    lat: 12.9784,
    lng: 77.6408,
    city: 'Bengaluru',
    state: 'Karnataka',
    stateCode: 'KA',
    postcode: '560038',
  },
  {
    id: 'pin-560001',
    keywords: ['560001', 'mg road', 'bengaluru', 'bangalore'],
    displayName: 'MG Road, Bengaluru, Karnataka 560001',
    lat: 12.9756,
    lng: 77.6066,
    city: 'Bengaluru',
    state: 'Karnataka',
    stateCode: 'KA',
    postcode: '560001',
  },
  {
    id: 'pin-110003',
    keywords: ['110003', 'lodhi road', 'new delhi', 'delhi'],
    displayName: 'Lodhi Road, New Delhi, Delhi NCT 110003',
    lat: 28.5918,
    lng: 77.2273,
    city: 'New Delhi',
    state: 'Delhi',
    stateCode: 'DL',
    postcode: '110003',
  },
  {
    id: 'pin-110001',
    keywords: ['110001', 'connaught place', 'new delhi', 'delhi'],
    displayName: 'Connaught Place, New Delhi, Delhi NCT 110001',
    lat: 28.6315,
    lng: 77.2167,
    city: 'New Delhi',
    state: 'Delhi',
    stateCode: 'DL',
    postcode: '110001',
  },
  {
    id: 'pin-411004',
    keywords: ['411004', 'fc road', 'shivajinagar', 'pune'],
    displayName: 'Fergusson College Road, Shivajinagar, Pune, Maharashtra 411004',
    lat: 18.5226,
    lng: 73.8412,
    city: 'Pune',
    state: 'Maharashtra',
    stateCode: 'MH',
    postcode: '411004',
  },
  {
    id: 'pin-600017',
    keywords: ['600017', 't. nagar', 't nagar', 'usman road', 'chennai'],
    displayName: 'T. Nagar, Chennai, Tamil Nadu 600017',
    lat: 13.0418,
    lng: 80.2341,
    city: 'Chennai',
    state: 'Tamil Nadu',
    stateCode: 'TN',
    postcode: '600017',
  },
  {
    id: 'pin-302005',
    keywords: ['302005', 'central park', 'rambagh', 'jaipur'],
    displayName: 'Rambagh Circle, Jaipur, Rajasthan 302005',
    lat: 26.9024,
    lng: 75.8058,
    city: 'Jaipur',
    state: 'Rajasthan',
    stateCode: 'RJ',
    postcode: '302005',
  },
  {
    id: 'pin-700091',
    keywords: ['700091', 'salt lake', 'sector v', 'kolkata'],
    displayName: 'Salt Lake Sector V, Kolkata, West Bengal 700091',
    lat: 22.5726,
    lng: 88.4339,
    city: 'Kolkata',
    state: 'West Bengal',
    stateCode: 'WB',
    postcode: '700091',
  },
  {
    id: 'pin-380009',
    keywords: ['380009', 'navrangpura', 'cg road', 'ahmedabad'],
    displayName: 'Navrangpura, CG Road, Ahmedabad, Gujarat 380009',
    lat: 23.0373,
    lng: 72.5612,
    city: 'Ahmedabad',
    state: 'Gujarat',
    stateCode: 'GJ',
    postcode: '380009',
  },
  {
    id: 'pin-226001',
    keywords: ['226001', 'hazratganj', 'lucknow'],
    displayName: 'Hazratganj, Lucknow, Uttar Pradesh 226001',
    lat: 26.8467,
    lng: 80.9462,
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    stateCode: 'UP',
    postcode: '226001',
  },
];

function isInsideIndia(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  );
}

const STATE_NAME_TO_CODE = {
  maharashtra: 'MH',
  karnataka: 'KA',
  delhi: 'DL',
  'tamil nadu': 'TN',
  'uttar pradesh': 'UP',
  gujarat: 'GJ',
  'west bengal': 'WB',
  rajasthan: 'RJ',
};

function searchFallback(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return INDIA_PIN_FALLBACK.filter(
    (item) =>
      item.keywords.some((kw) => kw.includes(q) || q.includes(kw)) ||
      item.displayName.toLowerCase().includes(q)
  ).slice(0, 5);
}

export async function searchIndiaLocation(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return [];

  const fallbackMatches = searchFallback(clean);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      clean
    )}&countrycodes=in&format=jsonv2&addressdetails=1&limit=5`;

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return fallbackMatches;
    const rows = await res.json();
    if (!Array.isArray(rows)) return fallbackMatches;

    const remote = rows
      .map((row) => {
        const lat = Number(Number(row.lat).toFixed(6));
        const lng = Number(Number(row.lon).toFixed(6));
        const addr = row.address || {};
        const state = addr.state || addr.state_district || '';
        const stateCode = STATE_NAME_TO_CODE[state.toLowerCase()] || '';
        return {
          id: `osm-${row.place_id}`,
          displayName: row.display_name,
          lat,
          lng,
          city: addr.city || addr.town || addr.village || addr.suburb || addr.county || '',
          state,
          stateCode,
          postcode: addr.postcode || '',
        };
      })
      .filter((item) => isInsideIndia(item.lat, item.lng));

    if (!remote.length) return fallbackMatches;

    // Prefer exact fallback PIN hit first when searching a 6-digit PIN, followed by live OSM hits
    const isPin = /^\d{6}$/.test(clean);
    if (isPin && fallbackMatches.length) {
      const seen = new Set(fallbackMatches.map((f) => `${f.lat.toFixed(2)},${f.lng.toFixed(2)}`));
      const uniqueRemote = remote.filter(
        (r) => !seen.has(`${r.lat.toFixed(2)},${r.lng.toFixed(2)}`)
      );
      return [...fallbackMatches, ...uniqueRemote].slice(0, 5);
    }

    return remote;
  } catch {
    clearTimeout(timer);
    return fallbackMatches;
  }
}

export async function reverseGeocodeIndia(lat, lng) {
  if (!isInsideIndia(Number(lat), Number(lng))) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&format=jsonv2&addressdetails=1`;

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const data = await res.json();
    const addr = data?.address || {};
    const parts = [
      addr.road || addr.neighbourhood || addr.suburb,
      addr.city || addr.town || addr.village || addr.county,
      addr.state,
      addr.postcode,
    ].filter(Boolean);

    const state = addr.state || '';
    return {
      displayName: parts.length ? parts.join(', ') : data?.display_name || '',
      city: addr.city || addr.town || addr.village || addr.suburb || '',
      state,
      stateCode: STATE_NAME_TO_CODE[state.toLowerCase()] || '',
      postcode: addr.postcode || '',
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export function matchJurisdictionFromGeo(place, localBodies = []) {
  if (!place || !localBodies.length) return '';

  const haystack = `${place.displayName || ''} ${place.city || ''} ${place.state || ''}`.toLowerCase();

  // Direct city/municipality keyword match
  const cityAliases = [
    { match: ['mumbai', 'andheri', 'bandra', 'dadar', 'borivali'], nameIncludes: 'brihanmumbai' },
    { match: ['mulshi'], nameIncludes: 'mulshi' },
    { match: ['pune', 'shivajinagar', 'kothrud', 'fc road'], nameIncludes: 'pune municipal' },
    { match: ['bengaluru', 'bangalore', 'indiranagar', 'koramangala'], nameIncludes: 'bengaluru' },
    { match: ['delhi', 'new delhi', 'lodhi', 'connaught'], nameIncludes: 'new delhi' },
    { match: ['chennai', 't. nagar', 't nagar', 'usman road'], nameIncludes: 'chennai' },
    { match: ['ahmedabad', 'amdavad', 'navrangpura'], nameIncludes: 'amdavad' },
    { match: ['kolkata', 'salt lake', 'calcutta'], nameIncludes: 'kolkata' },
    { match: ['jaipur', 'rambagh', 'bassi'], nameIncludes: 'jaipur' },
    { match: ['lucknow', 'hazratganj'], nameIncludes: 'lucknow' },
  ];

  for (const rule of cityAliases) {
    if (rule.match.some((kw) => haystack.includes(kw))) {
      const found = localBodies.find((j) => j.name.toLowerCase().includes(rule.nameIncludes));
      if (found) return found.id;
    }
  }

  // Fallback: match by state code
  if (place.stateCode) {
    const byState = localBodies.find((j) => j.state_code === place.stateCode);
    if (byState) return byState.id;
  }

  return '';
}
