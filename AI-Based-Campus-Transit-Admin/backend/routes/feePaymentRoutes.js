const express = require('express');
const FeePayment = require('../models/FeePayment');
const Student = require('../models/Student');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/fee-payments - list fee payments with populated student info
router.get('/', auth, async (req, res) => {
  try {
    const payments = await FeePayment.find()
      .populate('studentId', 'name code email phone rollNo')
      .populate('feePlanId', 'name amount')
      .sort({ createdAt: -1 });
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
      update.verified = true;
    }
    if (update.status === 'rejected') {
      update.verifiedAt = undefined;
      update.verified = false;
    }

    const payment = await FeePayment.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('studentId', 'name code email phone rollNo')
      .populate('feePlanId', 'name amount');

    if (!payment) return res.status(404).json({ message: 'Fee payment not found' });

    // Update student fee status if verified
    if (update.status === 'verified' && payment.studentId) {
      const studentId = payment.studentId._id || payment.studentId;
      console.log('[Payment Verify] Updating student:', studentId);
      await Student.findByIdAndUpdate(studentId, {
        feeStatus: 'paid',
        paymentVerified: true,
        paymentVerifiedAt: new Date()
      });
      console.log('[Payment Verify] Student updated successfully');
    } else if (update.status === 'rejected' && payment.studentId) {
      const studentId = payment.studentId._id || payment.studentId;
      await Student.findByIdAndUpdate(studentId, {
        feeStatus: 'unpaid',
        paymentVerified: false
      });
    }

    // Real-time: notify about fee payment update
    const io = req.app.get('io');
    if (io) {
      console.log('[Payment Verify] Emitting fee:updated event');
      io.emit('fee:updated', payment);
      io.to('admins').emit('dashboard:update', { type: 'fee', action: 'updated', data: payment });
      // Notify the specific student
      const studentId = payment.studentId?._id || payment.studentId;
      if (studentId) {
        const roomName = `student:${studentId}`;
        console.log('[Payment Verify] Emitting payment:verified to room:', roomName);
        console.log('[Payment Verify] Room members:', io.sockets.adapter.rooms.get(roomName)?.size || 0);
        io.to(roomName).emit('payment:verified', {
          paymentId: payment._id,
          verified: update.status === 'verified',
          status: payment.status,
          verifiedAt: payment.verifiedAt
        });
        console.log('[Payment Verify] Event emitted to student');
      } else {
        console.log('[Payment Verify] No studentId found, cannot emit to student');
      }
    } else {
      console.log('[Payment Verify] No io instance found');
    }

    res.json(payment);
  } catch (err) {
    console.error('Update fee payment error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
