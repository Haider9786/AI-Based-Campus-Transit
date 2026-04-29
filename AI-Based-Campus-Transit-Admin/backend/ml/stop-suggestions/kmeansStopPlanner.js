function distance(a, b) {
  const dx = a.lat - b.lat;
  const dy = a.lng - b.lng;
  return Math.sqrt(dx * dx + dy * dy);
}

function mean(points) {
  const total = points.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: total.lat / points.length,
    lng: total.lng / points.length,
  };
}

function chooseK(points, min = 3, max = 10) {
  const auto = Math.round(Math.sqrt(points.length / 2));
  return Math.max(min, Math.min(max, auto));
}

function kMeans(points, k, iterations = 20) {
  let centroids = points.slice(0, k).map((p) => ({ lat: p.lat, lng: p.lng }));
  for (let i = 0; i < iterations; i += 1) {
    const clusters = Array.from({ length: k }, () => []);
    points.forEach((p) => {
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      centroids.forEach((c, idx) => {
        const d = distance(p, c);
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      });
      clusters[best].push(p);
    });
    centroids = centroids.map((c, idx) => (clusters[idx].length ? mean(clusters[idx]) : c));
  }
  return centroids;
}

function labelRoadStop(centroid, idx) {
  return {
    stopName: `Suggested Main Road Stop ${idx + 1}`,
    location: centroid,
  };
}

function buildStopSuggestions(pickupRequests = [], options = {}) {
  if (!pickupRequests.length) return { k: 0, centroids: [], suggestions: [] };
  const k = options.k || chooseK(pickupRequests, 4, 12);
  const centroids = kMeans(pickupRequests, k);
  const suggestions = centroids.map((c, idx) => labelRoadStop(c, idx));
  return { k, centroids, suggestions };
}

module.exports = { buildStopSuggestions };
