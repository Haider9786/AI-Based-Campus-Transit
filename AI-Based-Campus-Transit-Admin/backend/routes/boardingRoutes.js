const express = require('express');
const Boarding = require('../models/Boarding');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/boarding - list latest boarding/QR scans
router.get('/', auth, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);

    const logs = await Boarding.find()
      .populate('studentId', 'name code')
      .populate('busId', 'code numberPlate')
      .populate('tripId', 'serviceDate shift status')
      .populate('routeStopId', 'stopName seq')
      .sort({ scannedAt: -1 })
      .limit(limit);

    res.json(logs);
  } catch (err) {
    console.error('List boarding logs error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
