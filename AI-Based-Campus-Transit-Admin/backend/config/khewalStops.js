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
  },
  {
    name: 'Khewal (B)',
    canonicalName: KHEWAL_MAIN_STOP.canonicalName,
    lat: 32.89713888888889,
    lng: 72.96813888888889,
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

function getKhewalStopCatalog() {
  return [
    { ...KHEWAL_MAIN_STOP, displayName: 'Khewal hub' },
    ...KHEWAL_ALIAS_STOPS.map((stop, index) => ({
      ...stop,
      displayName: index === 0 ? 'Khewal stop A' : 'Khewal stop B',
    })),
  ];
}

module.exports = {
  KHEWAL_MAIN_STOP,
  KHEWAL_ALIAS_STOPS,
  getKhewalStopCatalog,
  isKhewalAlias,
  normalizeStopName,
};