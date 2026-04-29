const express = require('express');
const Complaint = require('../models/Complaint');
const Student = require('../models/Student');
const auth = require('../middleware/auth');
const mobileAuth = require('../middleware/mobileAuth');

const router = express.Router();

// POST /api/complaints - create complaint (mobile auth for students/drivers)
router.post('/', mobileAuth, async (req, res) => {
  try {
    const { category, driverName, busNumber, route, description } = req.body;

    if (!category || !description) {
      return res.status(400).json({ message: 'Category and description are required' });
    }

    // mobileAuth already authenticated the student and set req.user._id to the student's _id
    const studentId = req.user._id;
    console.log('[Complaint] Creating complaint for student:', studentId);

    // Generate unique complaint code
    const code = `CMP-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

    const complaint = await Complaint.create({
      code,
      studentId,
      category,
      driverName,
      busNumber,
      route,
      description,
      status: 'pending',
      priority: 'medium',
      submittedAt: new Date(),
    });

    // Real-time: notify admins about new complaint
    const io = req.app.get('io');
    if (io) {
      io.emit('complaint:created', complaint);
      io.to('admins').emit('dashboard:update', { type: 'complaint', action: 'created', data: complaint });
    }

    res.status(201).json(complaint);
  } catch (err) {
    console.error('Create complaint error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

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

    // Real-time: notify about complaint update
    const io = req.app.get('io');
    if (io) {
      io.emit('complaint:updated', complaint);
      io.to('admins').emit('dashboard:update', { type: 'complaint', action: 'updated', data: complaint });
      io.to(`student:${complaint.studentId}`).emit('complaint:status', complaint);
    }

    res.json(complaint);
  } catch (err) {
    console.error('Update complaint error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
