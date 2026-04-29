const DEFAULT_TRAVEL_MIN = 12;
const DEFAULT_DISTANCE_KM = 4;

async function fetchMapboxMatrix(stops, apiKey) {
  const coordinates = stops.map((s) => `${s.lng},${s.lat}`).join(';');
  const url = `https://api.mapbox.com/directions-matrix/v1/mapbox/driving/${coordinates}?annotations=duration,distance&access_token=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Mapbox matrix request failed (${response.status})`);
  }
  const data = await response.json();
  return {
    durations: data.durations || [],
    distances: data.distances || [],
    provider: 'mapbox',
  };
}

async function fetchGoogleMatrix(stops, apiKey) {
  const origins = stops.map((s) => `${s.lat},${s.lng}`).join('|');
  const destinations = origins;
  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(
    origins
  )}&destinations=${encodeURIComponent(destinations)}&departure_time=now&traffic_model=best_guess&key=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google matrix request failed (${response.status})`);
  }
  const data = await response.json();
  const durations = [];
  const distances = [];
  (data.rows || []).forEach((row) => {
    const durationRow = [];
    const distanceRow = [];
    (row.elements || []).forEach((el) => {
      durationRow.push((el.duration_in_traffic?.value || el.duration?.value || 0) / 60);
      distanceRow.push((el.distance?.value || 0) / 1000);
    });
    durations.push(durationRow);
    distances.push(distanceRow);
  });
  return { durations, distances, provider: 'google' };
}

function buildFallbackMatrix(stops) {
  const durations = stops.map((_, i) =>
    stops.map((__, j) => {
      if (i === j) return 0;
      return DEFAULT_TRAVEL_MIN + Math.abs(i - j) * 3;
    })
  );
  const distances = stops.map((_, i) =>
    stops.map((__, j) => {
      if (i === j) return 0;
      return DEFAULT_DISTANCE_KM + Math.abs(i - j) * 1.2;
    })
  );
  return { durations, distances, provider: 'fallback' };
}

async function getTrafficMatrix(stops) {
  const mapboxKey = process.env.MAPBOX_API_KEY;
  const googleKey = process.env.GOOGLE_MAPS_API_KEY;
  try {
    if (mapboxKey) return await fetchMapboxMatrix(stops, mapboxKey);
    if (googleKey) return await fetchGoogleMatrix(stops, googleKey);
  } catch (error) {
    return { ...buildFallbackMatrix(stops), warning: error.message };
  }
  return { ...buildFallbackMatrix(stops), warning: 'No traffic API key found' };
}

module.exports = { getTrafficMatrix };
