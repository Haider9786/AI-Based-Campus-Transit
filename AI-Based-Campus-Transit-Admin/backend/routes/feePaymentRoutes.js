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

// PUT /api/fee-payments/:id - update fee payment status (approve/reject)
router.put('/:id', auth, async (req, res) => {
  try {
    const allowed = ['status', 'receiptUrl', 'amountPaid'];
    const update = {};

    for (const key of allowed) {
      if (typeof req.body?.[key] !== 'undefined') update[key] = req.body[key];
    }

    if (update.status === 'verified') {
      update.verifiedAt = new Date();
    }
    if (update.status === 'rejected') {
      update.verifiedAt = undefined;
    }

    const payment = await FeePayment.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('studentId', 'name code')
      .populate('feePlanId', 'name amount');

    if (!payment) return res.status(404).json({ message: 'Fee payment not found' });
    res.json(payment);
  } catch (err) {
    console.error('Update fee payment error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
