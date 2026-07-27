const KHEWAL_MAIN_STOP = {
  name: 'Khewal main stop',
  canonicalName: 'Khewal main stop',
  lat: 32.89541269522301,
  lng: 72.96189816370095,
};

const KHEWAL_ALIAS_STOPS = [
  {
    name: 'Khewal (A)',
    canonicalName: KHEWAL_MAIN_STOP.canonicalName,
    lat: 32.89247222222222,
    lng: 72.9515,
    displayLat: 32.89276222222222,
    displayLng: 72.9512,
    color: '#8b5cf6',
    scale: 6,
    label: 'A',
    infoLabel: 'Khewal stop A',
  },
  {
    name: 'Khewal (B)',
    canonicalName: KHEWAL_MAIN_STOP.canonicalName,
    lat: 32.89713888888889,
    lng: 72.96813888888889,
    displayLat: 32.89713888888889,
    displayLng: 72.96813888888889,
    color: '#14b8a6',
    scale: 6,
    label: 'B',
    infoLabel: 'Khewal stop B',
  },
];

const KHEWAL_ALIASES = new Set([
  'khewal',
  'khewal main stop',
  'khewal (a)',
  'khewal a',
  'khewal (b)',
  'khewal b',
]);

function normalizeStopName(name) {
  if (!name) return name;
  const trimmed = String(name).trim();
  return KHEWAL_ALIASES.has(trimmed.toLowerCase()) ? KHEWAL_MAIN_STOP.canonicalName : trimmed;
}

function isKhewalAlias(name) {
  if (!name) return false;
  return ['Khewal (A)', 'Khewal (B)'].includes(String(name).trim());
}

function getKhewalDisplayCoords(name) {
  const alias = KHEWAL_ALIAS_STOPS.find((stop) => stop.name === name);
  if (alias) {
    return { lat: alias.displayLat, lng: alias.displayLng };
  }
  return { lat: KHEWAL_MAIN_STOP.lat, lng: KHEWAL_MAIN_STOP.lng };
}

function getKhewalMarkerStyle(name) {
  if (name === KHEWAL_MAIN_STOP.canonicalName) {
    return { color: '#f59e0b', scale: 12, label: 'K', zIndex: 110, infoLabel: 'Khewal hub' };
  }

  const alias = KHEWAL_ALIAS_STOPS.find((stop) => stop.name === name);
  if (alias) {
    return {
      color: alias.color,
      scale: alias.scale,
      label: alias.label,
      zIndex: 70,
      infoLabel: alias.infoLabel,
    };
  }

  return null;
}

function getKhewalStopEntries() {
  return [
    { name: KHEWAL_MAIN_STOP.name, coords: { lat: KHEWAL_MAIN_STOP.lat, lng: KHEWAL_MAIN_STOP.lng }, style: getKhewalMarkerStyle(KHEWAL_MAIN_STOP.name) },
    ...KHEWAL_ALIAS_STOPS.map((stop) => ({
      name: stop.name,
      coords: { lat: stop.displayLat, lng: stop.displayLng },
      style: getKhewalMarkerStyle(stop.name),
      canonicalCoords: { lat: stop.lat, lng: stop.lng },
    })),
  ];
}

module.exports = {
  KHEWAL_MAIN_STOP,
  KHEWAL_ALIAS_STOPS,
  getKhewalDisplayCoords,
  getKhewalMarkerStyle,
  getKhewalStopEntries,
  isKhewalAlias,
  normalizeStopName,
};