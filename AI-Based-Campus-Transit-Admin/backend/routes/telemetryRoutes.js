const express = require('express');
const Telemetry = require('../models/Telemetry');
const Bus = require('../models/Bus');
const RouteAssignment = require('../models/RouteAssignment');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/telemetry/latest - get latest telemetry per active bus
router.get('/latest', auth, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const now = new Date();

    const buses = await Bus.find({ status: 'active' }).sort({ createdAt: -1 }).limit(limit);

    const items = [];
    for (const bus of buses) {
      const telemetry = await Telemetry.findOne({ busId: bus._id }).sort({ recordedAt: -1 });

      const assignment = await RouteAssignment.findOne({
        busId: bus._id,
        effectiveFrom: { $lte: now },
        $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
      })
        .populate('routeId', 'code name')
        .populate('driverId', 'code name phone')
        .sort({ effectiveFrom: -1 });

      // Only include buses with assigned routes
      if (assignment && assignment.routeId) {
        // Use telemetry location if available, otherwise fall back to bus.lastLocation
        const location = telemetry?.location || bus.lastLocation;
        const recordedAt = telemetry?.recordedAt || bus.updatedAt;
        
        items.push({
          bus,
          telemetry: telemetry ? {
            ...telemetry,
            location: location,
            recordedAt: recordedAt,
          } : location ? {
            location: location,
            recordedAt: recordedAt,
          } : null,
          assignment,
        });
      }
    }

    res.json(items);
  } catch (err) {
    console.error('Latest telemetry error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
