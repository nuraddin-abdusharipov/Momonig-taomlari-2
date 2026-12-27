export const SHOP_LAT = Number(import.meta.env.VITE_SHOP_LAT || 41.3775);
export const SHOP_LNG = Number(import.meta.env.VITE_SHOP_LNG || 60.3639);

// Haversine formulasi — 2 nuqta orasidagi to‘g‘ri chiziq masofasini km da hisoblaydi (zaxira uchun)
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2);
}

// OSRM orqali mashina yo‘li bo‘yicha aniq masofa va marshrutni olish
export async function getDrivingRoute(fromLat, fromLng, toLat, toLng, signal) {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`OSRM HTTP ${response.status}`);
  }

  const data = await response.json();
  const route = data?.routes?.[0];
  if (!route || typeof route.distance !== 'number') {
    throw new Error('Mashina yo‘li topilmadi');
  }

  // GeoJSON [lng, lat] -> Leaflet [lat, lng]
  const routeCoords = Array.isArray(route.geometry?.coordinates)
    ? route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
    : [];

  return {
    distanceKm: (route.distance / 1000).toFixed(2),
    durationMin: Math.max(1, Math.round((route.duration || 0) / 60)),
    routeCoords,
    isRoad: true,
  };
}
