const fs = require('fs');
const path = require('path');

function jitter(base, factor = 0.01) {
  return base + (Math.random() - 0.5) * factor;
}

function generateMockPickupRequests(count = 120) {
  const hub = { lat: 31.5204, lng: 74.3587 };
  return Array.from({ length: count }).map((_, idx) => ({
    studentCode: `STU-MOCK-${String(idx + 1).padStart(4, '0')}`,
    lat: jitter(hub.lat, 0.08),
    lng: jitter(hub.lng, 0.08),
    preferredTimeWindow: idx % 2 === 0 ? '07:00-07:30' : '13:30-14:00',
  }));
}

function writeMockPickupRequests(filePath) {
  const payload = {
    generatedAt: new Date().toISOString(),
    requests: generateMockPickupRequests(),
  };
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

module.exports = { generateMockPickupRequests, writeMockPickupRequests };
