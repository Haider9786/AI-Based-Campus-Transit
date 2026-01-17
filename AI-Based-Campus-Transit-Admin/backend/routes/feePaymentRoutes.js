const express = require('express');
const FeePayment = require('../models/FeePayment');
const Student = require('../models/Student');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/fee-payments - list fee payments with populated student info
router.get('/', auth, async (req, res) => {
  try {
    const payments = await FeePayment.find()
      .populate('studentId', 'name code')
      .populate('feePlanId', 'name amount')
      .sort({ submittedAt: -1 });
    res.json(payments);
  } catch (err) {
    console.error('List fee payments error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
