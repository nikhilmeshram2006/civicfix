import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { INDIA_BOUNDS, INDIA_MAP_CENTER } from '../../utils/constants';
import { reverseGeocodeIndia, searchIndiaLocation } from '../../utils/geo';
import { Button } from '../common/Button';
import { IssueStatus } from '../issues/IssueStatus';

const pickerIcon = L.divIcon({
  className: 'civicfix-pin',
  html: `<div style="
    width: 28px;
    height: 28px;
    border-radius: 9999px;
    background: #16865C;
    border: 3px solid #FFFFFF;
    box-shadow: 0 4px 12px rgba(22,134,92,0.45);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const nearbyIcon = L.divIcon({
  className: 'civicfix-pin',
  html: `<div style="
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    background: #D97706;
    border: 2.5px solid #FFFFFF;
    box-shadow: 0 3px 8px rgba(217,119,6,0.45);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  popupAnchor: [0, -10],
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (
        lat < INDIA_BOUNDS.minLat ||
        lat > INDIA_BOUNDS.maxLat ||
        lng < INDIA_BOUNDS.minLng ||
        lng > INDIA_BOUNDS.maxLng
      ) {
        toast.error('Please select a location inside India.');
        return;
      }
      onPick(lat, lng);
    },
  });
  return null;
}

function Recenter({ lat, lng, zoomTrigger }) {
  const map = useMap();
  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (zoomTrigger > 0) {
      map.flyTo([lat, lng], 15, { duration: 0.6 });
    } else {
      map.panTo([lat, lng]);
    }
  }, [lat, lng, zoomTrigger, map]);
  return null;
}

export function LocationPicker({
  latitude,
  longitude,
  onChange,
  onLocationResolved,
  nearbyIssues = [],
}) {
  const hasCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
  const center = hasCoords ? [Number(latitude), Number(longitude)] : INDIA_MAP_CENTER;

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [zoomTrigger, setZoomTrigger] = useState(0);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearch = async () => {
    const clean = query.trim();
    if (clean.length < 2) {
      toast.info('Enter at least 2 characters (e.g. a 6-digit PIN code or area name).');
      return;
    }
    setSearching(true);
    try {
      const hits = await searchIndiaLocation(clean);
      setResults(hits);
      setDropdownOpen(true);
      if (!hits.length) {
        toast.info('No matching Indian location found. Try a broader landmark or PIN code.');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleSelectResult = (place) => {
    setDropdownOpen(false);
    setQuery(place.postcode || place.displayName.split(',')[0] || query);
    setZoomTrigger((v) => v + 1);
    onChange(place.lat, place.lng);
    onLocationResolved?.(place, { fromSearch: true });
    toast.success('Map moved to selected location');
  };

  const handleMapClick = (lat, lng) => {
    onChange(lat, lng);
    reverseGeocodeIndia(lat, lng).then((place) => {
      if (place) onLocationResolved?.(place, { fromSearch: false });
    });
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        if (
          lat < INDIA_BOUNDS.minLat ||
          lat > INDIA_BOUNDS.maxLat ||
          lng < INDIA_BOUNDS.minLng ||
          lng > INDIA_BOUNDS.maxLng
        ) {
          toast.info('Detected coordinates are outside India; defaulting to India map center.');
          return;
        }
        setZoomTrigger((v) => v + 1);
        onChange(lat, lng);
        reverseGeocodeIndia(lat, lng).then((place) => {
          if (place) onLocationResolved?.(place, { fromSearch: false });
        });
        toast.success('Current location pinned on map');
      },
      () => {
        toast.error('Could not access GPS location. Click directly on the map instead.');
      }
    );
  };

  return (
    <div className="space-y-3">
      {/* PIN Code & Landmark Search */}
      <div ref={searchBoxRef} className="relative">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-55">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearch();
                } else if (e.key === 'Escape') {
                  setDropdownOpen(false);
                }
              }}
              placeholder="Search Indian PIN code (e.g. 400058) or landmark..."
              aria-label="Search Indian PIN code or landmark"
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F5F7] pl-10 pr-8 text-sm text-[#172033] placeholder:text-slate-400 focus:border-[#16865C] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setDropdownOpen(false);
                }}
                aria-label="Clear location search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-[#172033] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Button type="button" variant="secondary" size="md" onClick={handleSearch} disabled={searching}>
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Search
          </Button>

          <Button type="button" variant="outline" size="md" onClick={handleDetectLocation}>
            <Crosshair className="h-4 w-4 text-[#16865C]" />
            Use Current Location
          </Button>
        </div>

        {dropdownOpen && results.length > 0 && (
          <div className="absolute left-0 right-0 top-12 z-30 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
            {results.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => handleSelectResult(place)}
                className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[#F5F5F7] transition-colors cursor-pointer"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#16865C]" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#172033]">{place.displayName}</p>
                  <p className="text-xs text-slate-400">
                    {place.lat.toFixed(4)}° N, {place.lng.toFixed(4)}° E
                    {place.postcode ? ` • PIN ${place.postcode}` : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5 text-[#16865C]" />
        Click anywhere on the map to adjust the exact pin.
        {nearbyIssues.length > 0 && (
          <span className="ml-1 font-medium text-amber-700">
            • Amber pins show {nearbyIssues.length} open nearby{' '}
            {nearbyIssues.length === 1 ? 'report' : 'reports'}.
          </span>
        )}
      </p>

      <div className="relative z-0 h-[320px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#E8EDF4]">
        <MapContainer
          center={center}
          zoom={hasCoords ? 13 : 5}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={handleMapClick} />
          {hasCoords && (
            <>
              <Recenter lat={Number(latitude)} lng={Number(longitude)} zoomTrigger={zoomTrigger} />
              <Marker position={[Number(latitude), Number(longitude)]} icon={pickerIcon} />
            </>
          )}
          {nearbyIssues.map((near) => (
            <Marker
              key={near.id}
              position={[Number(near.latitude), Number(near.longitude)]}
              icon={nearbyIcon}
            >
              <Popup maxWidth={230}>
                <div className="space-y-1.5 text-[#172033]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {near.tracking_number}
                    </span>
                    <IssueStatus status={near.status} />
                  </div>
                  <p className="text-xs font-semibold leading-snug">{near.title}</p>
                  <Link
                    to={`/issues/${near.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold text-[#16865C] hover:underline"
                  >
                    Inspect report →
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
