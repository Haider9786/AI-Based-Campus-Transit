const express = require('express');
const SOSAlert = require('../models/SOSAlert');
const Student = require('../models/Student');
const Bus = require('../models/Bus');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/sos - list SOS alerts with populated student and bus info
router.get('/', auth, async (req, res) => {
  try {
    const alerts = await SOSAlert.find()
      .populate('studentId', 'name code phone')
      .populate('busId', 'code numberPlate')
      .sort({ raisedAt: -1 });
    res.json(alerts);
  } catch (err) {
    console.error('List SOS alerts error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/sos/:id - update SOS alert status
router.put('/:id', auth, async (req, res) => {
  try {
    const alert = await SOSAlert.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true }
    ).populate('studentId', 'name code phone').populate('busId', 'code numberPlate');
    if (!alert) return res.status(404).json({ message: 'SOS alert not found' });

    // Real-time: notify about SOS status change
    const io = req.app.get('io');
    if (io) {
      io.emit('sos:updated', alert);
      io.to('admins').emit('dashboard:update', { type: 'sos', action: 'updated', data: alert });
      io.to(`student:${alert.studentId}`).emit('sos:status', alert);
    }

    res.json(alert);
  } catch (err) {
    console.error('Update SOS alert error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
