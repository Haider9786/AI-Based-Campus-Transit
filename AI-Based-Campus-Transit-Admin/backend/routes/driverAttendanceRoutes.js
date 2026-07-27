const express = require('express');
const Driver = require('../models/Driver');
const DriverAttendance = require('../models/DriverAttendance');
const mobileAuth = require('../middleware/mobileAuth');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/driver-attendance/mark - mark attendance for today
router.post('/mark', mobileAuth, async (req, res) => {
  try {
    const driverId = req.user._id;
    
    // Get today's date in UTC
    const today = new Date();
    const startOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0));
    const endOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1, 0, 0, 0));

    console.log('[Driver Attendance] Marking attendance for driver:', driverId);
    console.log('[Driver Attendance] Date range:', { startOfDay, endOfDay });

    // Check if attendance already marked for today
    const existingAttendance = await DriverAttendance.findOne({
      driverId,
      attendanceDate: { $gte: startOfDay, $lt: endOfDay }
    });

    if (existingAttendance) {
      return res.status(400).json({ 
        message: 'Attendance already marked for today',
        attendance: existingAttendance
      });
    }

    // Create new attendance record
    const attendance = await DriverAttendance.create({
      driverId,
      attendanceDate: new Date(),
      status: 'present',
      checkInAt: new Date(),
      via: 'manual'
    });

    // Real-time: notify admins about new attendance
    const io = req.app.get('io');
    if (io) {
      io.emit('attendance:marked', attendance);
      io.to('admins').emit('dashboard:update', { type: 'attendance', action: 'marked', data: attendance });
    }

    res.status(201).json({ 
      message: 'Attendance marked successfully',
      attendance
    });
  } catch (err) {
    console.error('Mark attendance error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver-attendance/today - check if attendance is marked for today
router.get('/today', mobileAuth, async (req, res) => {
  try {
    const driverId = req.user._id;

    const today = new Date();
    const startOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0));
    const endOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1, 0, 0, 0));

    const attendance = await DriverAttendance.findOne({
      driverId,
      attendanceDate: { $gte: startOfDay, $lt: endOfDay }
    });

    res.json({
      marked: !!attendance,
      attendance
    });
  } catch (err) {
    console.error('Check attendance error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/driver-attendance/start-trip - start trip for today
router.post('/start-trip', mobileAuth, async (req, res) => {
  try {
    const driverId = req.user._id;

    const today = new Date();
    const startOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0));
    const endOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1, 0, 0, 0));

    console.log('[Driver Attendance] Starting trip for driver:', driverId);

    const attendance = await DriverAttendance.findOne({
      driverId,
      attendanceDate: { $gte: startOfDay, $lt: endOfDay }
    });

    if (!attendance) {
      return res.status(400).json({ message: 'Please mark attendance first' });
    }

    if (attendance.tripStartAt) {
      return res.status(400).json({ message: 'Trip already started' });
    }

    attendance.tripStartAt = new Date();
    await attendance.save();

    await Driver.findByIdAndUpdate(driverId, { isTracking: true });

    // Update today's trip status to ongoing
    const Trip = require('../models/Trip');
    const todayLocal = new Date();
    const localStartOfDay = new Date(todayLocal.setHours(0, 0, 0, 0));
    const localEndOfDay = new Date(todayLocal.setHours(23, 59, 59, 999));

    console.log('[Start Trip] Looking for trip for driver:', driverId);
    const trip = await Trip.findOne({
      driverId,
      serviceDate: { $gte: localStartOfDay, $lt: localEndOfDay },
      status: { $in: ['scheduled', 'ongoing'] }
    });

    if (trip) {
      await Trip.findByIdAndUpdate(trip._id, {
        status: 'ongoing',
        startedAt: new Date()
      });
      console.log('[Start Trip] Updated trip status to ongoing');
    } else {
      console.log('[Start Trip] No trip found to update');
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('trip:started', attendance);
      io.to('admins').emit('dashboard:update', { type: 'trip', action: 'started', data: attendance });
    }

    res.json({ message: 'Trip started successfully', attendance });
  } catch (err) {
    console.error('Start trip error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/driver-attendance/end-trip - end trip for today
router.post('/end-trip', mobileAuth, async (req, res) => {
  try {
    const driverId = req.user._id;

    const today = new Date();
    const startOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0));
    const endOfDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1, 0, 0, 0));

    console.log('[Driver Attendance] Ending trip for driver:', driverId);

    const attendance = await DriverAttendance.findOne({
      driverId,
      attendanceDate: { $gte: startOfDay, $lt: endOfDay }
    });

    if (!attendance) {
      return res.status(400).json({ message: 'Attendance not found' });
    }

    if (!attendance.tripStartAt) {
      return res.status(400).json({ message: 'Trip not started yet' });
    }

    if (attendance.tripEndAt) {
      return res.status(400).json({ message: 'Trip already ended' });
    }

    attendance.tripEndAt = new Date();
    await attendance.save();

    await Driver.findByIdAndUpdate(driverId, { isTracking: false });

    // Update today's trip status to completed and add mileage
    const Trip = require('../models/Trip');
    const Bus = require('../models/Bus');
    const Route = require('../models/Route');

    const todayLocal = new Date();
    const localStartOfDay = new Date(todayLocal.setHours(0, 0, 0, 0));
    const localEndOfDay = new Date(todayLocal.setHours(23, 59, 59, 999));

    console.log('[End Trip] Looking for trip for driver:', driverId);
    console.log('[End Trip] Date range:', localStartOfDay, 'to', localEndOfDay);

    const trip = await Trip.findOne({
      driverId,
      serviceDate: { $gte: localStartOfDay, $lt: localEndOfDay },
      status: { $in: ['ongoing', 'scheduled'] }
    }).populate('routeId busId');

    console.log('[End Trip] Found trip:', trip ? trip._id : 'none');
    if (trip) {
      console.log('[End Trip] Trip status:', trip.status);
      console.log('[End Trip] Route:', trip.routeId?.name, 'Distance:', trip.routeId?.distanceKm);
      console.log('[End Trip] Bus:', trip.busId?.code);
    }

    if (trip && trip.routeId && trip.routeId.distanceKm) {
      const distance = trip.routeId.distanceKm;
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();

      // Update trip status to completed
      await Trip.findByIdAndUpdate(trip._id, {
        status: 'completed',
        endedAt: new Date()
      });
      console.log('[End Trip] Updated trip status to completed');

      // Add mileage to bus and service intervals
      const busUpdate = await Bus.findByIdAndUpdate(
        trip.busId._id,
        {
          $inc: {
            mileageKm: distance,
            'serviceIntervals.oilChange': distance,
            'serviceIntervals.brakeService': distance,
            'serviceIntervals.tireChange': distance,
            'serviceIntervals.engineService': distance,
            'monthlyMileage.mileage': distance,
            'monthlyMileage.tripsCompleted': 1,
          },
          $set: {
            'monthlyMileage.year': currentYear,
            'monthlyMileage.month': currentMonth,
          }
        },
        { new: true }
      );
      console.log('[End Trip] Added', distance, 'km to bus', trip.busId.code);
      console.log('[End Trip] New mileage:', busUpdate.mileageKm);
      console.log('[End Trip] Monthly mileage:', busUpdate.monthlyMileage);
    } else {
      console.log('[End Trip] No valid trip found to update mileage');
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('trip:ended', attendance);
      io.to('admins').emit('dashboard:update', { type: 'trip', action: 'ended', data: attendance });
      io.to(`driver:${driverId}`).emit('bpm:update', { busId: trip?.busId?._id });
      
      // Broadcast bus removal to all clients to remove marker from maps
      if (trip && trip.busId) {
        io.emit('bus:removed', { busId: trip.busId._id.toString() });
        console.log('[End Trip] Broadcasting bus removal for bus:', trip.busId._id);
      }
    }

    res.json({ message: 'Trip ended successfully', attendance });
  } catch (err) {
    console.error('End trip error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver-attendance/stats/monthly - get monthly attendance statistics (admin only)
router.get('/stats/monthly', auth, async (req, res) => {
  try {
    const now = new Date();
    const months = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Get last 6 months of data
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1, 0, 0, 0));
      const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0));
      const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0));
      
      // Count total drivers
      const totalDrivers = await Driver.countDocuments({ status: 'active' });
      
      // Count present days for this month
      const presentCount = await DriverAttendance.countDocuments({
        attendanceDate: { $gte: start, $lt: end },
        status: 'present'
      });
      
      // Calculate attendance rate (present / (total drivers * working days in month))
      // Assuming 26 working days per month
      const workingDays = 26;
      const expectedAttendance = totalDrivers * workingDays;
      const attendanceRate = expectedAttendance > 0 
        ? Math.round((presentCount / expectedAttendance) * 100) 
        : 0;
      
      months.push({
        month: monthNames[d.getUTCMonth()],
        attendance: attendanceRate
      });
    }
    
    res.json(months);
  } catch (err) {
    console.error('Monthly attendance stats error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver-attendance/stats/levels - get attendance level distribution (admin only)
router.get('/stats/levels', auth, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
    const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 0, 0));

    // Get all active drivers
    const drivers = await Driver.find({ status: 'active' });

    let excellent = 0;
    let good = 0;
    let belowAvg = 0;

    // Calculate attendance rate for each driver this month
    for (const driver of drivers) {
      const presentDays = await DriverAttendance.countDocuments({
        driverId: driver._id,
        attendanceDate: { $gte: startOfMonth, $lt: endOfMonth },
        status: 'present'
      });

      // Assuming 26 working days per month
      const attendanceRate = (presentDays / 26) * 100;

      if (attendanceRate > 90) {
        excellent++;
      } else if (attendanceRate >= 80) {
        good++;
      } else {
        belowAvg++;
      }
    }

    res.json({
      excellent,
      good,
      belowAvg,
      total: drivers.length
    });
  } catch (err) {
    console.error('Attendance levels stats error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver-attendance/all - get all driver attendance records (admin only)
router.get('/all', auth, async (req, res) => {
  try {
    const { date } = req.query;
    let dateFilter = {};

    if (date) {
      const targetDate = new Date(date);
      const startOfDay = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 0, 0, 0));
      const endOfDay = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate() + 1, 0, 0, 0));
      dateFilter = { attendanceDate: { $gte: startOfDay, $lt: endOfDay } };
    }

    const attendanceRecords = await DriverAttendance.find(dateFilter)
      .populate('driverId', 'name email code')
      .sort({ attendanceDate: -1 });

    res.json(attendanceRecords);
  } catch (err) {
    console.error('Get all attendance error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
