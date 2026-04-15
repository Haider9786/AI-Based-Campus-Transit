const express = require('express');
const Complaint = require('../models/Complaint');
const Student = require('../models/Student');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/complaints - list complaints with populated student info
router.get('/', auth, async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate('studentId', 'name code')
      .populate('busId', 'code')
      .populate('routeId', 'name')
      .sort({ submittedAt: -1 });
    res.json(complaints);
  } catch (err) {
    console.error('List complaints error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/complaints/:id - update complaint (status, priority, category, description)
router.put('/:id', auth, async (req, res) => {
  try {
    const allowed = ['status', 'priority', 'category', 'description'];
    const update = {};

    for (const key of allowed) {
      if (typeof req.body?.[key] !== 'undefined') update[key] = req.body[key];
    }

    if (update.status === 'resolved') {
      update.resolvedAt = new Date();
      update.resolvedBy = req.admin?._id;
    }

    const complaint = await Complaint.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('studentId', 'name code')
      .populate('busId', 'code')
      .populate('routeId', 'name');

    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });
    res.json(complaint);
  } catch (err) {
    console.error('Update complaint error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
