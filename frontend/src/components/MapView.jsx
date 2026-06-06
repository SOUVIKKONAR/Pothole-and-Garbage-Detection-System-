import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'

// Fix default marker icon paths broken by Vite bundling
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Coloured circle markers per severity
function makeIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width:14px;height:14px;border-radius:50%;
      background:${color};
      border:2px solid #fff;
      box-shadow:0 0 6px ${color};
    "></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })
}

const ICONS = {
  HIGH:   makeIcon('#ef4444'),
  MEDIUM: makeIcon('#f59e0b'),
  LOW:    makeIcon('#22c55e'),
}

// SRM IST, Kattankulathur
const DEFAULT_CENTER = [12.8230, 80.0444]

export default function MapView({ hazards, onMarkerClick }) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={15}
      style={{ width: '100%', height: '100%' }}
      zoomControl={true}
    >
      {/* OpenStreetMap dark-ish tiles — free, no API key */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        subdomains="abcd"
        maxZoom={20}
      />

      {hazards.map(h => (
        <Marker
          key={h.id}
          position={[h.lat, h.lon]}
          icon={ICONS[h.severity]}
          eventHandlers={{ click: () => onMarkerClick(h) }}
        >
          <Popup>
            <strong>{h.type === 'pothole' ? '🕳️ Pothole' : '🗑️ Waste'}</strong><br />
            Severity: {h.severity}<br />
            Pole: {h.poleId}<br />
            Confidence: {(h.confidence * 100).toFixed(0)}%
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}