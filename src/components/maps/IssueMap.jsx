import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { INDIA_DEFAULT_ZOOM, INDIA_MAP_CENTER, ISSUE_STATUSES } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/formatDate';
import { IssueStatus } from '../issues/IssueStatus';

function createPinIcon(status) {
  const color = ISSUE_STATUSES[status]?.pinColor || '#16865C';
  return L.divIcon({
    className: 'civicfix-pin',
    html: `<div style="
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      background: ${color};
      border: 3px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(23,32,51,0.28);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });
}

function BoundsAdjuster({ issues, fitBounds }) {
  const map = useMap();

  useEffect(() => {
    if (!fitBounds || !issues.length) return;
    if (issues.length === 1) {
      map.setView([Number(issues[0].latitude), Number(issues[0].longitude)], 14);
      return;
    }
    const bounds = L.latLngBounds(
      issues.map((i) => [Number(i.latitude), Number(i.longitude)])
    );
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }, [issues, fitBounds, map]);

  return null;
}

export function IssueMap({
  issues = [],
  height = 'h-[420px]',
  fitBounds = false,
  center = INDIA_MAP_CENTER,
  zoom = INDIA_DEFAULT_ZOOM,
}) {
  const validIssues = useMemo(
    () =>
      issues.filter(
        (i) =>
          Number.isFinite(Number(i.latitude)) && Number.isFinite(Number(i.longitude))
      ),
    [issues]
  );

  return (
    <div
      className={`relative z-0 w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#E8EDF4] shadow-xs ${height}`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <BoundsAdjuster issues={validIssues} fitBounds={fitBounds} />
        {validIssues.map((issue) => (
          <Marker
            key={issue.id}
            position={[Number(issue.latitude), Number(issue.longitude)]}
            icon={createPinIcon(issue.status)}
          >
            <Popup maxWidth={260}>
              <div className="space-y-2 text-[#172033]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    {issue.tracking_number}
                  </span>
                  <IssueStatus status={issue.status} />
                </div>
                <p className="text-sm font-semibold leading-snug">{issue.title}</p>
                <p className="text-xs text-slate-500">{issue.address}</p>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-slate-400">
                    {formatRelativeTime(issue.created_at)}
                  </span>
                  <Link
                    to={`/issues/${issue.id}`}
                    className="font-semibold text-[#16865C] hover:underline"
                  >
                    View Report →
                  </Link>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
