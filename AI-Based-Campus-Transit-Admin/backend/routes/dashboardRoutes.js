const express = require('express');
const Student = require('../models/Student');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const Complaint = require('../models/Complaint');
const FeePayment = require('../models/FeePayment');
const SOSAlert = require('../models/SOSAlert');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/stats - get dashboard statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const [
      totalStudents,
      totalDrivers,
      totalBuses,
      todayComplaints,
      pendingFees,
      verifiedFees,
      activeSOS
    ] = await Promise.all([
      Student.countDocuments({ status: 'active' }),
      Driver.countDocuments({ status: 'active' }),
      Bus.countDocuments({ status: 'active' }),
      Complaint.countDocuments({
        submittedAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }),
      FeePayment.countDocuments({ status: 'pending' }),
      FeePayment.countDocuments({ status: 'verified' }),
      SOSAlert.countDocuments({ status: { $in: ['pending', 'responding'] } })
    ]);

    res.json({
      totalStudents,
      totalDrivers,
      totalBuses,
      todayComplaints,
      pendingFees,
      verifiedFees,
      activeSOS
    });
  } catch (err) {
    console.error('Dashboard stats error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
