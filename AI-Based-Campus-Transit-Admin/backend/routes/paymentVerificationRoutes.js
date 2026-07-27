// backend/routes/paymentVerificationRoutes.js
// Payment verification routes for Admin Dashboard

const express = require('express');
const mongoose = require('mongoose');
const Student = require('../models/Student');
const FeePayment = require('../models/FeePayment');
const Route = require('../models/Route');
const { normalizeStopName } = require('../config/khewalStops');

const router = express.Router();

// Get all pending payment verifications
router.get('/pending', async (req, res) => {
  try {
    const pendingPayments = await FeePayment.find({ 
      status: 'pending',
      verified: false 
    })
    .populate('studentId', 'name email rollNo code')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      payments: pendingPayments
    });
  } catch (err) {
    console.error('Get pending payments error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get payment details with receipt
router.get('/payment/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;
    
    const payment = await FeePayment.findById(paymentId)
      .populate('studentId', 'name email rollNo code');
    
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    res.json({
      success: true,
      payment
    });
  } catch (err) {
    console.error('Get payment details error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify a payment
router.post('/verify/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { verified, notes } = req.body;

    const payment = await FeePayment.findById(paymentId).populate('studentId');
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Update payment status
    payment.verified = verified;
    payment.verifiedAt = verified ? new Date() : null;
    payment.verificationNotes = notes || '';
    payment.verifiedBy = req.user?.id || 'admin'; // Would come from auth middleware
    payment.status = verified ? 'verified' : 'rejected';
    await payment.save();

    // Update student fee status if verified
    if (verified && payment.studentId) {
      await Student.findByIdAndUpdate(payment.studentId._id, {
        feeStatus: 'paid',
        paymentVerified: true,
        paymentVerifiedAt: new Date()
      });
    }

    // Emit real-time update to student
    const io = req.app.get('io');
    if (io && payment.studentId) {
      io.to(`student:${payment.studentId._id}`).emit('payment:verified', {
        paymentId: payment._id,
        verified,
        status: payment.status,
        notes: payment.verificationNotes,
        verifiedAt: payment.verifiedAt
      });
    }

    res.json({
      success: true,
      payment: {
        ...payment.toJSON(),
        studentId: payment.studentId
      }
    });
  } catch (err) {
    console.error('Payment verification error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all payment history
router.get('/history', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, studentId } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (studentId) filter.studentId = studentId;

    const payments = await FeePayment.find(filter)
      .populate('studentId', 'name email rollNo code')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await FeePayment.countDocuments(filter);

    res.json({
      success: true,
      payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('Get payment history error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Student payment submission
router.post('/submit', async (req, res) => {
  try {
    const { 
      studentId, 
      amount, 
      method, 
      transactionId, 
      transferNumber, 
      receiptImage,
      enrollmentData 
    } = req.body;

    // Find or create student
    // Build query - only search by _id if studentId looks like a valid ObjectId
    const query = { $or: [] };
    if (studentId && /^[0-9a-fA-F]{24}$/.test(studentId)) {
      query.$or.push({ _id: studentId });
    }
    if (studentId) {
      query.$or.push({ email: studentId });
      query.$or.push({ rollNo: studentId });
    }
    if (enrollmentData?.email) {
      query.$or.push({ email: enrollmentData.email });
    }
    // Ensure at least one condition
    if (query.$or.length === 0) {
      return res.status(400).json({ success: false, message: 'No student identifier provided' });
    }

    let student = await Student.findOne(query);

    if (!student) {
      // Create new student from enrollment data
      const rollNo = enrollmentData.rollNo || `STU${Date.now()}`;
      const year = new Date().getFullYear().toString();
      const code = `STU-${year}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

      student = new Student({
        code,
        rollNo,
        name: enrollmentData.fullName,
        email: enrollmentData.email,
        phone: enrollmentData.contactNumber,
        department: enrollmentData.department || 'Computer Science',
        fatherName: enrollmentData.fatherName,
        cnic: enrollmentData.cnic,
        homeAddress: enrollmentData.homeAddress,
        emergencyContact: enrollmentData.emergencyContact,
        route: enrollmentData.route,
        stop: normalizeStopName(enrollmentData.stop),
        status: 'active',
        feeStatus: 'unpaid'
      });
      await student.save();
    }

    // Create payment record
    const payment = new FeePayment({
      studentId: student._id,
      amount,
      method,
      transactionId,
      transferNumber,
      receiptImage,
      status: 'pending',
      verified: false,
      notes: `Payment submitted via mobile app - ${method}`,
      createdAt: new Date()
    });

    await payment.save();

    // Find route by name to set defaultRouteId
    let defaultRouteId = student.defaultRouteId;
    if (enrollmentData?.route && !student.defaultRouteId) {
      const route = await Route.findOne({ 
        $or: [
          { name: enrollmentData.route },
          { routeName: enrollmentData.route },
          { code: enrollmentData.route }
        ]
      });
      if (route) {
        defaultRouteId = route._id;
      }
    }

    // Update student fee status, stop, and route
    await Student.findByIdAndUpdate(student._id, {
      feeStatus: 'pending',
      phone: enrollmentData?.contactNumber || student.phone,
      email: enrollmentData?.email || student.email,
      name: enrollmentData?.fullName || student.name,
      route: enrollmentData?.route || student.route,
      stop: normalizeStopName(enrollmentData?.stop || student.stop),
      pickupStop: normalizeStopName(enrollmentData?.stop || student.pickupStop || student.stop),
      defaultRouteId: defaultRouteId
    });

    // Emit real-time update to admins
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('payment:submitted', {
        paymentId: payment._id,
        studentId: payment.studentId,
        studentName: student.name,
        studentEmail: student.email,
        amount: payment.amount,
        method: payment.method,
        status: payment.status,
        receiptImage: payment.receiptImage,
        createdAt: payment.createdAt
      });
    }

    res.json({
      success: true,
      payment: {
        ...payment.toJSON(),
        studentId: student
      },
      message: 'Payment submitted successfully. Please wait for admin verification.'
    });
  } catch (err) {
    console.error('Submit payment error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Create payment record (for testing)
router.post('/create', async (req, res) => {
  try {
    const { studentId, amount, method, transactionId, notes } = req.body;

    // Find student
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Create payment record
    const payment = new FeePayment({
      studentId,
      amount,
      method,
      transactionId,
      status: 'pending',
      verified: false,
      notes: notes || '',
      createdAt: new Date()
    });

    await payment.save();

    // Emit real-time update to admins
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('payment:created', {
        paymentId: payment._id,
        studentId: payment.studentId,
        amount: payment.amount,
        method: payment.method,
        status: payment.status,
        createdAt: payment.createdAt
      });
    }

    res.json({
      success: true,
      payment
    });
  } catch (err) {
    console.error('Create payment error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
