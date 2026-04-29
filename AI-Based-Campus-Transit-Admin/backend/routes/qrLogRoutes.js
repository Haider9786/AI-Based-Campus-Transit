const express = require('express');
const QRLog = require('../models/QRLog');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/qr-logs - list all QR logs
router.get('/', auth, async (req, res) => {
  try {
    console.log('[QR Logs API] Fetching logs with query:', req.query);
    const { limit = 50, skip = 0, studentId, driverId, busId, status, date } = req.query;

    const filter = {};
    if (studentId) filter.studentId = studentId;
    if (driverId) filter.driverId = driverId;
    if (busId) filter.busId = busId;
    if (status) filter.status = status;
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      filter.scanDate = { $gte: startDate, $lte: endDate };
    }

    console.log('[QR Logs API] Filter:', filter);

    const logs = await QRLog.find(filter)
      .populate('studentId', 'name email rollNo')
      .populate('driverId', 'name email')
      .populate('busId', 'code numberPlate')
      .populate('routeId', 'name code')
      .sort({ scanDate: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await QRLog.countDocuments(filter);

    console.log('[QR Logs API] Found', logs.length, 'logs, total:', total);
    console.log('[QR Logs API] Sample log:', logs.length > 0 ? JSON.stringify(logs[0]) : 'none');

    res.json({ logs, total });
  } catch (err) {
    console.error('[QR Logs API] List QR logs error:', err.message);
    console.error('[QR Logs API] Error stack:', err.stack);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/qr-logs/:id - get single QR log
router.get('/:id', auth, async (req, res) => {
  try {
    const log = await QRLog.findById(req.params.id)
      .populate('studentId', 'name email rollNo')
      .populate('driverId', 'name email')
      .populate('busId', 'code numberPlate')
      .populate('routeId', 'name code');

    if (!log) {
      return res.status(404).json({ message: 'QR log not found' });
    }

    res.json(log);
  } catch (err) {
    console.error('Get QR log error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/qr-logs/:id - delete QR log
router.delete('/:id', auth, async (req, res) => {
  try {
    const log = await QRLog.findByIdAndDelete(req.params.id);
    if (!log) {
      return res.status(404).json({ message: 'QR log not found' });
    }
    res.json({ message: 'QR log deleted successfully' });
  } catch (err) {
    console.error('Delete QR log error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
