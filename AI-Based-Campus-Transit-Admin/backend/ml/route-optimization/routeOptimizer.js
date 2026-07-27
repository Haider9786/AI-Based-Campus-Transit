const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { getTrafficMatrix } = require('../common/trafficMatrix');
const { normalizeStopName } = require('../../config/khewalStops');

function greedySolve(stops, matrix) {
  const n = stops.length;
  const visited = new Set([0]);
  const order = [0];
  while (order.length < n) {
    const last = order[order.length - 1];
    let best = -1;
    let bestCost = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i += 1) {
      if (visited.has(i)) continue;
      const cost = matrix.durations[last][i] || 999;
      if (cost < bestCost) {
        bestCost = cost;
        best = i;
      }
    }
    if (best === -1) break;
    visited.add(best);
    order.push(best);
  }
  return order;
}

function runPythonOrtools(input) {
  const scriptPath = path.join(__dirname, 'ortools_solver.py');
  const tempDir = path.join(__dirname, '../../data/ml/runtime');
  fs.mkdirSync(tempDir, { recursive: true });
  const inputPath = path.join(tempDir, `route_input_${Date.now()}.json`);
  const outputPath = path.join(tempDir, `route_output_${Date.now()}.json`);
  fs.writeFileSync(inputPath, JSON.stringify(input), 'utf8');

  const result = spawnSync('python', [scriptPath, inputPath, outputPath], {
    encoding: 'utf8',
    timeout: 20000,
  });

  if (result.status !== 0 || !fs.existsSync(outputPath)) {
    throw new Error(result.stderr || 'OR-Tools python bridge failed');
  }
  return JSON.parse(fs.readFileSync(outputPath, 'utf8'));
}

async function optimizeRoutePlan(stops, options = {}) {
  const normalizedStops = stops.map((stop) => ({
    ...stop,
    stopName: normalizeStopName(stop.stopName || stop.name),
  }));

  const matrix = await getTrafficMatrix(normalizedStops);
  const payload = {
    durations: matrix.durations,
    distances: matrix.distances,
    capacities: options.capacities || [],
    pickupDemands: options.pickupDemands || [],
    timeWindows: options.timeWindows || [],
    maxRideMinutes: options.maxRideMinutes || 75,
    driverShiftLimitMinutes: options.driverShiftLimitMinutes || 480,
  };

  let order;
  let solver = 'greedy-fallback';
  try {
    const pythonResult = runPythonOrtools(payload);
    order = pythonResult.order || [];
    solver = pythonResult.solver || 'python-ortools';
  } catch (error) {
    order = greedySolve(stops, matrix);
  }

  const orderedStops = order.map((idx) => normalizedStops[idx]).filter(Boolean);
  const estimatedTotalMinutes = order.reduce((acc, current, idx) => {
    if (idx === 0) return 0;
    return acc + (matrix.durations[order[idx - 1]][current] || 0);
  }, 0);

  return {
    solver,
    trafficProvider: matrix.provider,
    warning: matrix.warning,
    order,
    orderedStops,
    estimatedTotalMinutes: Number(estimatedTotalMinutes.toFixed(1)),
  };
}

module.exports = { optimizeRoutePlan };
