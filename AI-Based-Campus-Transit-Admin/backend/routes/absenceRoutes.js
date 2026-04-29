// backend/routes/absenceRoutes.js
// API endpoints for student absence marking and management

const express = require('express');
const StudentAbsence = require('../models/StudentAbsence');
const Student = require('../models/Student');
const Route = require('../models/Route');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/absences - student marks absence
router.post('/', auth, async (req, res) => {
  try {
    const { routeId, date, shift, reason, note } = req.body;
    
    if (!routeId || !date || !shift) {
      return res.status(400).json({ message: 'routeId, date, and shift are required' });
    }

    // Check if student already marked absence for this route/date/shift
    const existing = await StudentAbsence.findOne({
      studentId: req.user.id,
      routeId,
      date: new Date(date),
      shift
    });

    if (existing) {
      return res.status(400).json({ message: 'Absence already marked for this route and shift' });
    }

    const absence = await StudentAbsence.create({
      studentId: req.user.id,
      routeId,
      date: new Date(date),
      shift,
      reason: reason || 'personal',
      note,
      markedVia: 'mobile'
    });

    // Check if this route now has 0 active students (for driver notification)
    await checkAndNotifyDriver(routeId, date, shift);

    res.status(201).json(absence);
  } catch (err) {
    console.error('Mark absence error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/absences - get absences for current student
router.get('/', auth, async (req, res) => {
  try {
    const { startDate, endDate, limit = 50 } = req.query;
    
    const query = { studentId: req.user.id };
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const absences = await StudentAbsence.find(query)
      .populate('routeId', 'code name')
      .sort({ date: -1 })
      .limit(parseInt(limit));

    res.json(absences);
  } catch (err) {
    console.error('Get absences error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/absences/admin - admin view all absences
router.get('/admin', auth, async (req, res) => {
  try {
    const { startDate, endDate, routeId, studentId, limit = 100 } = req.query;
    
    const query = {};
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    if (routeId) query.routeId = routeId;
    if (studentId) query.studentId = studentId;

    const absences = await StudentAbsence.find(query)
      .populate('studentId', 'name rollNo email')
      .populate('routeId', 'code name')
      .sort({ date: -1 })
      .limit(parseInt(limit));

    res.json(absences);
  } catch (err) {
    console.error('Get admin absences error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to check active students and notify driver if needed
async function checkAndNotifyDriver(routeId, date, shift, io) {
  try {
    // Count total students assigned to this route
    const totalStudents = await Student.countDocuments({ 
      defaultRouteId: routeId, 
      status: 'active' 
    });

    // Count absences for this route/date/shift
    const absentStudents = await StudentAbsence.countDocuments({
      routeId,
      date: new Date(date),
      shift
    });

    const activeStudents = totalStudents - absentStudents;

    // If 0 active students, notify driver via Socket.io
    if (activeStudents === 0) {
      // Find drivers assigned to this route
        const RouteAssignment = require('../models/RouteAssignment');
        const assignments = await RouteAssignment.find({
          routeId,
          effectiveFrom: { $lte: new Date() },
          $or: [
            { effectiveTo: { $gte: new Date() } },
            { effectiveTo: { $exists: false } }
          ]
        }).populate('driverId');

        // Notify all assigned drivers
        assignments.forEach(assignment => {
          io.to(`driver:${assignment.driverId._id}`).emit('route:empty', {
            routeId,
            date,
            shift,
            message: `Route has 0 active students for ${shift} shift. Consider skipping to save fuel.`,
            timestamp: new Date()
          });
        });

        console.log(`Notified ${assignments.length} drivers about empty route ${routeId} for ${shift} shift`);
    }
  } catch (err) {
    console.error('Error checking route occupancy:', err.message);
  }
}

module.exports = router;
