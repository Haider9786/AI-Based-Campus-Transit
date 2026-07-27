// backend/routes/aiRoutes.js
// API endpoints for AI/ML services integration

const express = require('express');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const Telemetry = require('../models/Telemetry');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Boarding = require('../models/Boarding');
const Student = require('../models/Student');
const RouteStop = require('../models/RouteStop');
const MLRun = require('../models/MLRun');
const { predictMaintenanceForBus } = require('../ml/predictive-maintenance/advancedMaintenanceModel');
const { buildStopSuggestions } = require('../ml/stop-suggestions/kmeansStopPlanner');
const { optimizeRoutePlan } = require('../ml/route-optimization/routeOptimizer');
const {
  generateMockPickupRequests,
  writeMockPickupRequests,
} = require('../ml/common/mockStudentGeoPipeline');

// Python ML Service URL
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:5001';

// Helper function to call Python ML service with fallback
async function callPythonService(endpoint, data, timeout = 60000) {
  try {
    const response = await axios.post(`${ML_SERVICE_URL}${endpoint}`, data, {
      timeout,
      headers: { 'Content-Type': 'application/json' }
    });
    return response.data;
  } catch (error) {
    console.error(`Python ML service error (${endpoint}):`, error.message);
    throw error;
  }
}

const router = express.Router();

function parseCsv(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(',');
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = (cols[idx] || '').trim();
    });
    return row;
  });
}

function datasetPath(fileName) {
  return path.resolve(__dirname, '../../../datasets', fileName);
}

// API Key authentication for AI services
const aiAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const token = req.headers.authorization?.split(' ')[1];

  // Accept either API key or JWT token
  if (apiKey === process.env.AI_API_KEY) {
    return next();
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      return next();
    } catch (err) {
      // Continue to check if no valid auth
    }
  }

  return res.status(401).json({ message: 'Unauthorized - Invalid API key or token' });
};

// ========================
// DATA ENDPOINTS FOR ML TRAINING
// ========================

// Get historical telemetry data for predictive maintenance
router.get('/telemetry/historical', aiAuth, async (req, res) => {
  try {
    const { busId, startDate, endDate, limit = 1000 } = req.query;
    
    const query = {};
    if (busId) query.busId = busId;
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const telemetry = await Telemetry.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .populate('busId', 'code numberPlate model');

    res.json({ success: true, count: telemetry.length, data: telemetry });
  } catch (err) {
    console.error('AI telemetry fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get maintenance history for ML training
router.get('/maintenance/history', aiAuth, async (req, res) => {
  try {
    const { busId, limit = 500 } = req.query;
    
    const query = {};
    if (busId) query.busId = busId;

    const maintenance = await MaintenanceRequest.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('busId', 'code numberPlate model mileageKm');

    res.json({ success: true, count: maintenance.length, data: maintenance });
  } catch (err) {
    console.error('AI maintenance fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get trip data for route optimization
router.get('/trips/data', aiAuth, async (req, res) => {
  try {
    const { routeId, startDate, endDate, limit = 500 } = req.query;
    
    const query = {};
    if (routeId) query.routeId = routeId;
    if (startDate || endDate) {
      query.startedAt = {};
      if (startDate) query.startedAt.$gte = new Date(startDate);
      if (endDate) query.startedAt.$lte = new Date(endDate);
    }

    const trips = await Trip.find(query)
      .sort({ startedAt: -1 })
      .limit(parseInt(limit))
      .populate('routeId', 'code name distanceKm')
      .populate('busId', 'code numberPlate')
      .populate('driverId', 'name');

    res.json({ success: true, count: trips.length, data: trips });
  } catch (err) {
    console.error('AI trips fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get boarding data for demand prediction
router.get('/boarding/data', aiAuth, async (req, res) => {
  try {
    const { routeId, startDate, endDate, limit = 1000 } = req.query;
    
    const query = {};
    if (startDate || endDate) {
      query.scannedAt = {};
      if (startDate) query.scannedAt.$gte = new Date(startDate);
      if (endDate) query.scannedAt.$lte = new Date(endDate);
    }

    const boardings = await Boarding.find(query)
      .sort({ scannedAt: -1 })
      .limit(parseInt(limit))
      .populate({
        path: 'tripId',
        select: 'routeId tripType',
        populate: { path: 'routeId', select: 'code name' }
      })
      .populate('studentId', 'department');

    res.json({ success: true, count: boardings.length, data: boardings });
  } catch (err) {
    console.error('AI boarding fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all buses with their stats
router.get('/buses/stats', aiAuth, async (req, res) => {
  try {
    const buses = await Bus.find({}).select(
      'code numberPlate model capacity mileageKm status lastServiceAt nextServiceDueAt purchaseDate'
    );

    // Add maintenance count for each bus
    const busStats = await Promise.all(buses.map(async (bus) => {
      const maintenanceCount = await MaintenanceRequest.countDocuments({ busId: bus._id });
      const tripCount = await Trip.countDocuments({ busId: bus._id });
      
      return {
        ...bus.toObject(),
        maintenanceCount,
        tripCount,
      };
    }));

    res.json({ success: true, data: busStats });
  } catch (err) {
    console.error('AI bus stats error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ========================
// PREDICTION ENDPOINTS
// ========================

// Post maintenance prediction from AI model
router.post('/predictions/maintenance', aiAuth, async (req, res) => {
  try {
    const { busId, predictedIssue, confidence, recommendedAction, urgency } = req.body;

    // Store prediction or create alert
    const bus = await Bus.findById(busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    // Create maintenance request if urgency is high
    if (urgency === 'high' || confidence > 0.8) {
      const maintenanceRequest = await MaintenanceRequest.create({
        busId,
        type: 'predictive',
        description: `AI Prediction: ${predictedIssue}`,
        priority: urgency === 'high' ? 'critical' : 'medium',
        status: 'pending',
        notes: `Confidence: ${(confidence * 100).toFixed(1)}%. Recommended: ${recommendedAction}`
      });

      // Emit to admins via Socket.io
      const io = req.app.get('io');
      io.to('admins').emit('maintenance:prediction', {
        busId,
        busCode: bus.code,
        predictedIssue,
        confidence,
        recommendedAction,
        urgency,
        maintenanceRequestId: maintenanceRequest._id
      });

      return res.json({ 
        success: true, 
        message: 'Prediction recorded and maintenance request created',
        maintenanceRequestId: maintenanceRequest._id
      });
    }

    res.json({ success: true, message: 'Prediction recorded' });
  } catch (err) {
    console.error('AI prediction error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Post route optimization suggestion
router.post('/predictions/route-optimization', aiAuth, async (req, res) => {
  try {
    const { routeId, suggestions, estimatedTimeSaving, estimatedFuelSaving } = req.body;

    const route = await Route.findById(routeId);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    // Emit optimization suggestion to admins
    const io = req.app.get('io');
    io.to('admins').emit('route:optimization', {
      routeId,
      routeCode: route.code,
      routeName: route.name,
      suggestions,
      estimatedTimeSaving,
      estimatedFuelSaving
    });

    res.json({ success: true, message: 'Optimization suggestion recorded' });
  } catch (err) {
    console.error('AI optimization error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Post demand prediction
router.post('/predictions/demand', aiAuth, async (req, res) => {
  try {
    const { routeId, date, predictedDemand, confidence } = req.body;

    // Store or emit prediction
    const io = req.app.get('io');
    io.to('admins').emit('demand:prediction', {
      routeId,
      date,
      predictedDemand,
      confidence
    });

    res.json({ success: true, message: 'Demand prediction recorded' });
  } catch (err) {
    console.error('AI demand prediction error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ========================
// REAL-TIME DATA STREAM
// ========================

// Get latest telemetry for all active buses (for AI monitoring)
router.get('/telemetry/live', aiAuth, async (req, res) => {
  try {
    const activeBuses = await Bus.find({ status: 'active' }).select('_id code');
    
    const latestTelemetry = await Promise.all(
      activeBuses.map(async (bus) => {
        const telemetry = await Telemetry.findOne({ busId: bus._id })
          .sort({ timestamp: -1 });
        return {
          busId: bus._id,
          busCode: bus.code,
          telemetry: telemetry || null
        };
      })
    );

    res.json({ success: true, data: latestTelemetry });
  } catch (err) {
    console.error('AI live telemetry error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Store telemetry from AI-processed data
router.post('/telemetry/store', aiAuth, async (req, res) => {
  try {
    const { busId, location, speed, engineTemp, fuelLevel, diagnostics } = req.body;

    const telemetry = await Telemetry.create({
      busId,
      location,
      speed,
      engineTemp,
      fuelLevel,
      diagnostics,
      timestamp: new Date()
    });

    // Broadcast to real-time listeners
    const io = req.app.get('io');
    io.to('admins').emit('telemetry:update', telemetry);
    io.to(`bus:${busId}`).emit('telemetry:update', telemetry);

    res.json({ success: true, telemetryId: telemetry._id });
  } catch (err) {
    console.error('AI telemetry store error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ========================
// ADVANCED ML WORKFLOWS
// ========================

router.post('/ml/maintenance/analyze', aiAuth, async (req, res) => {
  try {
    // Try Python ML service first
    try {
      const pythonResult = await callPythonService('/api/predict-maintenance', {
        bus_id: req.body?.bus_id
      }, 30000);
      
      if (pythonResult.success) {
        // Emit socket events for critical alerts
        const io = req.app.get('io');
        const criticalAlerts = pythonResult.predictions.filter(p => p.alert_level === 'critical');
        if (criticalAlerts.length > 0) {
          io.to('admins').emit('maintenance:alerts', criticalAlerts);
          io.to('drivers').emit('maintenance:alerts', criticalAlerts);
        }

        await MLRun.create({
          algorithm: 'maintenance',
          status: 'success',
          inputSummary: { busCount: pythonResult.predictions.length },
          outputSummary: { alerts: pythonResult.critical_alerts },
          metrics: { pythonService: true },
          triggeredBy: req.user?.id,
          triggeredByRole: req.user?.role,
        });

        return res.json({
          success: true,
          count: pythonResult.critical_alerts,
          alerts: pythonResult.predictions
        });
      }
    } catch (pythonError) {
      console.log('Python ML service unavailable, falling back to local implementation');
    }

    // Fallback to local Node.js implementation
    const thresholds = req.body?.thresholds || {};
    const buses = await Bus.find({});
    const alerts = [];

    let telemetryDataset = [];
    if (req.body?.useDataset !== false) {
      telemetryDataset = parseCsv(datasetPath('bus_telemetry.csv'));
    }

    for (const bus of buses) {
      let telemetry = await Telemetry.find({ busId: bus._id }).sort({ recordedAt: -1 }).limit(90);
      if (!telemetry.length && telemetryDataset.length) {
        const byBusCode = telemetryDataset
          .filter((r) => r.bus_id === bus.code)
          .slice(-90)
          .reverse()
          .map((row) => ({
            odometerKm: Number(row.odometer_km || 0),
            speedKph: Number(row.speed_kmh || 0),
            fuelLevelPct: Number(row['fuel_level_%'] || 0),
          }));
        telemetry = byBusCode;
      }
      const prediction = predictMaintenanceForBus(bus, telemetry, thresholds);
      if (prediction.priority === 'critical' || prediction.priority === 'high') {
        const issue = `Predicted maintenance risk (${prediction.priority})`;
        const existing = await MaintenanceRequest.findOne({
          busId: bus._id,
          issue,
          status: { $in: ['open', 'in-progress'] },
        });
        if (!existing) {
          await MaintenanceRequest.create({
            busId: bus._id,
            issue,
            priority: prediction.priority,
            status: 'open',
            predictedDueAt: new Date(Date.now() + 5 * 86400000),
            mileageKm: prediction.metrics.mileageSinceServiceKm,
          });
        }
        alerts.push(prediction);
      }
    }

    const io = req.app.get('io');
    io.to('admins').emit('maintenance:alerts', alerts);
    io.to('drivers').emit('maintenance:alerts', alerts);

    await MLRun.create({
      algorithm: 'maintenance',
      status: 'success',
      inputSummary: { busCount: buses.length, thresholds },
      outputSummary: { alerts: alerts.length },
      metrics: {
        highOrCriticalRate: buses.length ? Number((alerts.length / buses.length).toFixed(3)) : 0,
        pythonService: false,
      },
      triggeredBy: req.user?.id,
      triggeredByRole: req.user?.role,
    });

    res.json({ success: true, count: alerts.length, alerts });
  } catch (error) {
    await MLRun.create({
      algorithm: 'maintenance',
      status: 'failed',
      error: error.message,
      triggeredBy: req.user?.id,
      triggeredByRole: req.user?.role,
    });
    res.status(500).json({ message: 'Maintenance analysis failed', error: error.message });
  }
});

router.post('/ml/stops/suggest', aiAuth, async (req, res) => {
  try {
    // Try Python ML service first
    try {
      const pythonResult = await callPythonService('/api/suggest-stops', {
        k: req.body?.k,
        route_id: req.body?.route_id
      }, 30000);
      
      if (pythonResult.success) {
        // Emit socket events
        const io = req.app.get('io');
        io.to('admins').emit('stops:suggestions', pythonResult.suggestions);
        io.to('students').emit('stops:suggestions', pythonResult.suggestions);
        io.to('drivers').emit('stops:suggestions', pythonResult.suggestions);

        await MLRun.create({
          algorithm: 'stop-suggestions',
          status: 'success',
          inputSummary: { k: pythonResult.k, route_id: req.body?.route_id },
          outputSummary: { suggestedStops: pythonResult.suggestions.length },
          metrics: { pythonService: true, silhouetteScore: pythonResult.silhouette_score },
          triggeredBy: req.user?.id,
          triggeredByRole: req.user?.role,
        });

        return res.json({ success: true, ...pythonResult });
      }
    } catch (pythonError) {
      console.log('Python ML service unavailable, falling back to local implementation');
    }

    // Fallback to local Node.js implementation
    const k = Number(req.body?.k || 0);
    const useMockData = req.body?.useMockData !== false;
    let pickupRequests = req.body?.pickupRequests || [];

    if (!pickupRequests.length && req.body?.useDataset !== false) {
      const studentRows = parseCsv(datasetPath('student_pickup_dataset.csv'));
      pickupRequests = studentRows
        .map((r) => ({
          studentCode: r.student_id,
          lat: Number(r.student_lat || r.stop_lat),
          lng: Number(r.student_lng || r.stop_lng),
          preferredTimeWindow: r.preferred_pickup_time ? `${r.preferred_pickup_time}-08:30` : '07:00-07:30',
        }))
        .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));
    }

    if (!pickupRequests.length && useMockData) {
      const sampleFilePath = require('path').join(
        __dirname,
        '../data/ml/studentPickupRequests.sample.json'
      );
      const payload = writeMockPickupRequests(sampleFilePath);
      pickupRequests = payload.requests;
    }
    if (!pickupRequests.length) {
      pickupRequests = generateMockPickupRequests(120);
    }

    const result = buildStopSuggestions(pickupRequests, { k: k || undefined });
    const io = req.app.get('io');
    io.to('admins').emit('stops:suggestions', result.suggestions);
    io.to('students').emit('stops:suggestions', result.suggestions);
    io.to('drivers').emit('stops:suggestions', result.suggestions);

    await MLRun.create({
      algorithm: 'stop-suggestions',
      status: 'success',
      inputSummary: { requests: pickupRequests.length, k: result.k },
      outputSummary: { suggestedStops: result.suggestions.length },
      metrics: { kUsed: result.k, pythonService: false },
      triggeredBy: req.user?.id,
      triggeredByRole: req.user?.role,
    });

    res.json({ success: true, ...result });
  } catch (error) {
    await MLRun.create({
      algorithm: 'stop-suggestions',
      status: 'failed',
      error: error.message,
      triggeredBy: req.user?.id,
      triggeredByRole: req.user?.role,
    });
    res.status(500).json({ message: 'Stop suggestion failed', error: error.message });
  }
});

router.post('/ml/routes/optimize', aiAuth, async (req, res) => {
  try {
    // Try Python ML service first
    try {
      const pythonResult = await callPythonService('/api/optimize-routes', {
        date: req.body?.date || new Date().toISOString().split('T')[0],
        num_buses: req.body?.num_buses || 5,
        bus_capacities: req.body?.bus_capacities || [40, 40, 35, 35, 30]
      }, 60000);
      
      if (pythonResult.success) {
        // Emit socket events
        const io = req.app.get('io');
        io.to('admins').emit('route:optimized', pythonResult);
        io.to('drivers').emit('route:optimized', pythonResult);
        io.to('students').emit('route:optimized', pythonResult);

        await MLRun.create({
          algorithm: 'route-optimization',
          status: 'success',
          inputSummary: {
            date: pythonResult.routes[0]?.date,
            num_buses: pythonResult.routes.length,
          },
          outputSummary: {
            total_distance: pythonResult.total_distance,
            optimization_time: pythonResult.optimization_time,
          },
          metrics: { pythonService: true },
          triggeredBy: req.user?.id,
          triggeredByRole: req.user?.role,
        });

        return res.json({ success: true, ...pythonResult });
      }
    } catch (pythonError) {
      console.log('Python ML service unavailable, falling back to local implementation');
    }

    // Fallback to local Node.js implementation
    const routeId = req.body?.routeId;
    const maxRideMinutes = Number(req.body?.maxRideMinutes || 75);
    const driverShiftLimitMinutes = Number(req.body?.driverShiftLimitMinutes || 480);
    if (!routeId) return res.status(400).json({ message: 'routeId is required' });

    const route = await Route.findById(routeId);
    if (!route) return res.status(404).json({ message: 'Route not found' });

    let stops = await RouteStop.find({ routeId }).sort({ seq: 1 });
    if (!stops.length && req.body?.useDataset !== false) {
      const routeRows = parseCsv(datasetPath('route_stop_coordinates.csv'));
      const routeStops = routeRows
        .filter((r) => r.route_id === route.code || r.route_id === route.name || r.route_name === route.name)
        .sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0))
        .map((r) => ({
          _id: r.stop_id,
          stopName: r.stop_name,
          location: { coordinates: [Number(r.lng || 0), Number(r.lat || 0)] },
        }));
      stops = routeStops;
    }
    if (stops.length < 2) {
      return res.status(400).json({ message: 'At least 2 route stops are required for optimization' });
    }

    const normalizedStops = stops.map((s) => ({
      id: String(s._id),
      stopName: s.stopName,
      lng: s.location?.coordinates?.[0] || 0,
      lat: s.location?.coordinates?.[1] || 0,
    }));

    const timeWindows = req.body?.timeWindows || [];
    const capacities = req.body?.capacities || [];
    const pickupDemands = req.body?.pickupDemands || new Array(stops.length).fill(1);
    const optimized = await optimizeRoutePlan(normalizedStops, {
      capacities,
      pickupDemands,
      timeWindows,
      maxRideMinutes,
      driverShiftLimitMinutes,
    });

    const io = req.app.get('io');
    const payload = {
      routeId: route._id,
      routeCode: route.code,
      routeName: route.name,
      ...optimized,
    };
    io.to('admins').emit('route:optimized', payload);
    io.to('drivers').emit('route:optimized', payload);
    io.to('students').emit('route:optimized', payload);

    await MLRun.create({
      algorithm: 'route-optimization',
      status: 'success',
      inputSummary: {
        routeId,
        stops: stops.length,
        maxRideMinutes,
        driverShiftLimitMinutes,
      },
      outputSummary: {
        solver: optimized.solver,
        estimatedTotalMinutes: optimized.estimatedTotalMinutes,
      },
      metrics: {
        optimizedStops: optimized.orderedStops.length,
        pythonService: false,
      },
      triggeredBy: req.user?.id,
      triggeredByRole: req.user?.role,
    });

    res.json({ success: true, ...payload });
  } catch (error) {
    await MLRun.create({
      algorithm: 'route-optimization',
      status: 'failed',
      error: error.message,
      triggeredBy: req.user?.id,
      triggeredByRole: req.user?.role,
    });
    res.status(500).json({ message: 'Route optimization failed', error: error.message });
  }
});

router.get('/ml/runs', aiAuth, async (req, res) => {
  try {
    const limit = Math.min(200, Number(req.query?.limit || 50));
    const runs = await MLRun.find({}).sort({ runAt: -1 }).limit(limit);
    res.json({ success: true, count: runs.length, runs });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch ML run history', error: error.message });
  }
});

module.exports = router;
