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

module.exports = router;
