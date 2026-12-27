import { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { SHOP_LAT, SHOP_LNG } from '../utils/distance';

// Choyxona (Momonining Taomlari 2) maxsus belgisi
const shopIcon = L.divIcon({
  className: 'shop-map-pin-wrapper',
  html: `
    <div class="shop-map-pin">
      <span>🍲</span>
    </div>
  `,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -38],
});

// Foydalanuvchi tanlagan nuqta belgisi
const userIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

function FitRouteBounds({ coords, routeCoords }) {
  const map = useMap();
  useEffect(() => {
    if (routeCoords && routeCoords.length > 1) {
      const bounds = L.latLngBounds(routeCoords);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
    } else if (coords) {
      const bounds = L.latLngBounds([
        [SHOP_LAT, SHOP_LNG],
        [coords.lat, coords.lng],
      ]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    }
  }, [coords, routeCoords, map]);
  return null;
}

export default function MapPicker({ coords, setCoords, routeCoords = [] }) {
  const center = coords ? [coords.lat, coords.lng] : [SHOP_LAT, SHOP_LNG];

  return (
    <div className="map-box">
      <MapContainer center={center} zoom={14} style={{ height: '270px', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onSelect={setCoords} />
        <FitRouteBounds coords={coords} routeCoords={routeCoords} />

        {/* Choyxona belgisi */}
        <Marker position={[SHOP_LAT, SHOP_LNG]} icon={shopIcon}>
          <Popup>
            <strong>Momonining Taomlari 2</strong>
            <br />
            Choyxona joylashuvi
          </Popup>
        </Marker>

        {/* Mashina yo‘li marshruti */}
        {routeCoords.length > 1 && (
          <Polyline
            positions={routeCoords}
            pathOptions={{ color: '#F28C28', weight: 5, opacity: 0.9 }}
          />
        )}

        {/* Mijoz manzili belgisi */}
        {coords && (
          <Marker position={[coords.lat, coords.lng]} icon={userIcon}>
            <Popup>Yetkazib berish manzili</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
