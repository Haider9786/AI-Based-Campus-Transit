// backend/routes/aiRoutes.js
// API endpoints for AI/ML services integration

const express = require('express');
const jwt = require('jsonwebtoken');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const Telemetry = require('../models/Telemetry');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Boarding = require('../models/Boarding');
const Student = require('../models/Student');

const router = express.Router();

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

module.exports = router;
