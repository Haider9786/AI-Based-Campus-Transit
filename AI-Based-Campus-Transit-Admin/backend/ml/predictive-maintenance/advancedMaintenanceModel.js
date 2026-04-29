function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalize(value, expectedMax) {
  return clamp((value || 0) / expectedMax, 0, 1.5);
}

function severityFromScore(score) {
  if (score >= 0.85) return 'critical';
  if (score >= 0.7) return 'high';
  if (score >= 0.5) return 'medium';
  return 'low';
}

function predictMaintenanceForBus(bus, telemetryHistory = [], options = {}) {
  const thresholds = {
    mileageSinceServiceKm: options.mileageSinceServiceKm || 8000,
    engineHours: options.engineHours || 260,
    daysSinceService: options.daysSinceService || 90,
  };

  const now = Date.now();
  const lastServiceAt = bus.lastServiceAt ? new Date(bus.lastServiceAt).getTime() : now - 120 * 86400000;
  const daysSinceService = (now - lastServiceAt) / 86400000;

  const latest = telemetryHistory[0] || {};
  const oldest = telemetryHistory[telemetryHistory.length - 1] || latest;

  const mileageNow = latest.odometerKm ?? bus.mileageKm ?? 0;
  const mileageThen = oldest.odometerKm ?? mileageNow;
  const mileageSinceServiceKm = Math.max(0, mileageNow - (bus.mileageAtServiceKm || 0));
  const dailyMileageTrend = telemetryHistory.length > 1 ? Math.max(0, mileageNow - mileageThen) / telemetryHistory.length : 0;

  const avgSpeed = telemetryHistory.length
    ? telemetryHistory.reduce((acc, t) => acc + (t.speedKph || 0), 0) / telemetryHistory.length
    : 0;
  const avgEngineHoursPerDay = clamp((avgSpeed / 28) * 1.6, 0, 12);
  const estimatedEngineHours = avgEngineHoursPerDay * daysSinceService;

  const fuelDrift = telemetryHistory.length
    ? telemetryHistory.reduce((acc, t) => acc + (100 - (t.fuelLevelPct || 100)), 0) / telemetryHistory.length
    : 0;

  const score =
    0.38 * normalize(mileageSinceServiceKm, thresholds.mileageSinceServiceKm) +
    0.32 * normalize(estimatedEngineHours, thresholds.engineHours) +
    0.2 * normalize(daysSinceService, thresholds.daysSinceService) +
    0.1 * clamp(fuelDrift / 100, 0, 1);

  const boundedScore = clamp(score, 0, 1);
  const priority = severityFromScore(boundedScore);
  const exceeded = {
    mileageSinceServiceKm: mileageSinceServiceKm >= thresholds.mileageSinceServiceKm,
    engineHours: estimatedEngineHours >= thresholds.engineHours,
    daysSinceService: daysSinceService >= thresholds.daysSinceService,
  };

  return {
    busId: bus._id,
    busCode: bus.code,
    score: boundedScore,
    confidence: clamp(0.75 + telemetryHistory.length / 500, 0.75, 0.97),
    priority,
    exceeded,
    metrics: {
      mileageSinceServiceKm,
      estimatedEngineHours: Number(estimatedEngineHours.toFixed(1)),
      daysSinceService: Number(daysSinceService.toFixed(1)),
      dailyMileageTrend: Number(dailyMileageTrend.toFixed(1)),
    },
    recommendedAction:
      priority === 'critical' || priority === 'high'
        ? 'Immediate diagnostic inspection and preventive service'
        : 'Schedule preventive maintenance within next operating cycle',
  };
}

module.exports = { predictMaintenanceForBus };
