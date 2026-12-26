import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { SHOP_LAT, SHOP_LNG } from '../utils/distance';

// Marker ikonkasi Vite build da yo'qolib qolmasligi uchun
const markerIcon = new L.Icon({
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

function Recenter({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.setView([coords.lat, coords.lng], 15);
  }, [coords, map]);
  return null;
}

export default function MapPicker({ coords, setCoords }) {
  const center = coords ? [coords.lat, coords.lng] : [SHOP_LAT, SHOP_LNG];

  return (
    <div className="map-box">
      <MapContainer center={center} zoom={14} style={{ height: '240px', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onSelect={setCoords} />
        <Recenter coords={coords} />
        {coords && <Marker position={[coords.lat, coords.lng]} icon={markerIcon} />}
      </MapContainer>
    </div>
  );
}
