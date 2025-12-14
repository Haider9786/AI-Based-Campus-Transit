const express = require('express');
const Route = require('../models/Route');
const RouteStop = require('../models/RouteStop');
const RouteAssignment = require('../models/RouteAssignment');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/routes - list routes (with stop counts)
router.get('/', auth, async (req, res) => {
  try {
    const routes = await Route.find().sort({ createdAt: -1 });
    res.json(routes);
  } catch (err) {
    console.error('List routes error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/routes - create route
router.post('/', auth, async (req, res) => {
  try {
    const { code, name, description, distanceKm, isActive } = req.body;
    if (!code || !name) return res.status(400).json({ message: 'code and name are required' });

    const exists = await Route.findOne({ code });
    if (exists) return res.status(400).json({ message: 'Route code already exists' });

    const route = await Route.create({ code, name, description, distanceKm, isActive });
    res.status(201).json(route);
  } catch (err) {
    console.error('Create route error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/routes/:id/stops - list stops by seq
router.get('/:id/stops', auth, async (req, res) => {
  try {
    const stops = await RouteStop.find({ routeId: req.params.id }).sort({ seq: 1 });
    res.json(stops);
  } catch (err) {
    console.error('List route stops error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/routes/:id/stops - add stop
router.post('/:id/stops', auth, async (req, res) => {
  try {
    const { seq, stopName, coordinates, plannedTime } = req.body;
    if (typeof seq !== 'number' || !stopName) {
      return res.status(400).json({ message: 'seq (number) and stopName are required' });
    }

    const stop = await RouteStop.create({
      routeId: req.params.id,
      seq,
      stopName,
      location: coordinates ? { type: 'Point', coordinates } : undefined,
      plannedTime,
    });
    res.status(201).json(stop);
  } catch (err) {
    console.error('Create route stop error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/routes/:id/assignments - list assignments
router.get('/:id/assignments', auth, async (req, res) => {
  try {
    const assignments = await RouteAssignment.find({ routeId: req.params.id })
      .populate('busId driverId')
      .sort({ effectiveFrom: -1 });
    res.json(assignments);
  } catch (err) {
    console.error('List assignments error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/routes/:id/assignments - create assignment
router.post('/:id/assignments', auth, async (req, res) => {
  try {
    const { busId, driverId, effectiveFrom, effectiveTo, isPrimary } = req.body;
    if (!busId || !driverId || !effectiveFrom) {
      return res.status(400).json({ message: 'busId, driverId, and effectiveFrom are required' });
    }

    const assignment = await RouteAssignment.create({
      routeId: req.params.id,
      busId,
      driverId,
      effectiveFrom,
      effectiveTo,
      isPrimary,
    });
    res.status(201).json(assignment);
  } catch (err) {
    console.error('Create assignment error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;