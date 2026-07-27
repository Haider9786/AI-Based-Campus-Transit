// backend/routes/mobileAppRoutes.js
// API endpoints for Mobile Apps (Student & Driver) - Real-time functionality

const express = require('express');
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const Driver = require('../models/Driver');
const Route = require('../models/Route');
const Bus = require('../models/Bus');
const RouteAssignment = require('../models/RouteAssignment');
const StudentQrCode = require('../models/StudentQrCode');
const Boarding = require('../models/Boarding');
const Telemetry = require('../models/Telemetry');
const SOSAlert = require('../models/SOSAlert');
const Complaint = require('../models/Complaint');
const StudentAbsence = require('../models/StudentAbsence');
const Trip = require('../models/Trip');
const QRLog = require('../models/QRLog');
const Admin = require('../models/Admin');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const DriverAttendance = require('../models/DriverAttendance');
const {
  getActiveMapBuses,
  getActiveMapStudents,
  isStudentActiveForToday,
  isDriverOnActiveShift,
} = require('../utils/mapVisibility');

const router = express.Router();

// Middleware to verify mobile token
const verifyMobileToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    console.log('[Auth] Authorization header exists:', !!authHeader);
    
    const token = authHeader?.split(' ')[1];
    if (!token) {
      console.log('[Auth] No token found in Authorization header');
      return res.status(401).json({ message: 'No token provided' });
    }

    console.log('[Auth] Token received, verifying with secret:', process.env.JWT_SECRET ? 'ENV set' : 'Using default');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'defaultsecret');
    console.log('[Auth] Token decoded:', decoded);
    
    // Ensure user has required fields
    if (!decoded.id && !decoded._id) {
      console.log('[Auth] Token missing user ID:', decoded);
      return res.status(401).json({ message: 'Invalid token - missing user ID' });
    }
    
    req.user = decoded;
    next();
  } catch (err) {
    console.error('[Auth] Token verification error:', err.message);
    res.status(401).json({ message: 'Invalid token' });
  }
};

// ========================
// STUDENT MOBILE APIS
// ========================

// Get student's QR code
router.get('/student/qr-code', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const qrCode = await StudentQrCode.findOne({ 
      studentId: req.user.id, 
      isActive: true 
    });

    if (!qrCode) {
      // Generate new QR code if none exists
      const crypto = require('crypto');
      const newQrCode = await StudentQrCode.create({
        studentId: req.user.id,
        qrToken: `QR_${Date.now()}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      });
      return res.json({ success: true, qrCode: newQrCode });
    }

    res.json({ success: true, qrCode });
  } catch (err) {
    console.error('Get QR code error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get student's routes and schedule
router.get('/student/routes', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const student = await Student.findById(req.user.id).populate('defaultRouteId');
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // If no default route assigned, return empty but successful
    if (!student.defaultRouteId) {
      return res.json({ 
        success: true, 
        route: null,
        trips: [],
        pickupStop: null,
        dropoffStop: null,
        message: 'No route assigned to student'
      });
    }
    
    // Get today's trips for student's route
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const trips = await Trip.find({
      routeId: student.defaultRouteId._id,
      serviceDate: {
        $gte: today,
        $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
      }
    }).populate('busId driverId');

    res.json({ 
      success: true, 
      route: student.defaultRouteId,
      trips,
      pickupStop: student.pickupStop,
      dropoffStop: student.dropoffStop
    });
  } catch (err) {
    console.error('Get student routes error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update student schedule (opt-out days)
router.post('/student/schedule', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { schedule } = req.body;
    
    if (!Array.isArray(schedule)) {
      return res.status(400).json({ message: 'Invalid schedule data' });
    }

    const student = await Student.findById(req.user.id);
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Save schedule to student document
    student.schedule = schedule.map(item => ({
      date: new Date(item.date),
      active: item.active
    }));
    await student.save();

    // Notify driver if student has opted out for upcoming days
    const io = req.app.get('io');
    if (io) {
      io.emit('student:schedule:updated', {
        studentId: student._id,
        routeId: student.defaultRouteId,
        schedule,
      });
    }

    if (io && student.defaultRouteId) {
      // Find the driver assigned to this route
      const RouteAssignment = require('../models/RouteAssignment');
      const activeAssignment = await RouteAssignment.findOne({
        routeId: student.defaultRouteId,
        isPrimary: true,
        effectiveFrom: { $lte: new Date() },
        $or: [
          { effectiveTo: { $gte: new Date() } },
          { effectiveTo: { $exists: false } }
        ]
      }).populate('driverId');

      if (activeAssignment && activeAssignment.driverId) {
        // Find opted out days
        const optedOutDays = schedule.filter(item => !item.active);
        
        if (optedOutDays.length > 0) {
          io.to(`driver:${activeAssignment.driverId._id}`).emit('student:schedule:updated', {
            studentId: student._id,
            studentName: student.name,
            routeId: student.defaultRouteId,
            optedOutDays: optedOutDays.map(d => ({
              date: d.date,
              active: d.active
            }))
          });
          
          console.log(`[Schedule] Notified driver ${activeAssignment.driverId._id} about student ${student.name} opt-out`);
        }
        
        // Also emit real-time student:status:updated event
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const isOptedOutToday = optedOutDays.some(d => new Date(d.date).toDateString() === today.toDateString());
        
        if (isOptedOutToday) {
          io.to(`driver:${activeAssignment.driverId._id}`).emit('student:status:updated', {
            studentId: student._id,
            studentName: student.name,
            status: 'opted-out',
            routeId: student.defaultRouteId
          });
        }
      }
    }

    res.json({ success: true, message: 'Schedule updated successfully' });
  } catch (err) {
    console.error('Update student schedule error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark absence (mobile version)
router.post('/student/absence', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { routeId, date, shift, reason, note } = req.body;
    
    const absence = await StudentAbsence.create({
      studentId: req.user.id,
      routeId,
      date: new Date(date),
      shift,
      reason: reason || 'personal',
      note,
      markedVia: 'mobile'
    });

    // Check for driver notification
    const io = req.app.get('io');
    if (io) {
      const Student = require('../models/Student');
      const totalStudents = await Student.countDocuments({ 
        defaultRouteId: routeId, 
        status: 'active' 
      });

      const absentStudents = await StudentAbsence.countDocuments({
        routeId,
        date: new Date(date),
        shift
      });

      const activeStudents = totalStudents - absentStudents;

      if (activeStudents === 0) {
        const RouteAssignment = require('../models/RouteAssignment');
        const assignments = await RouteAssignment.find({
          routeId,
          effectiveFrom: { $lte: new Date() },
          $or: [
            { effectiveTo: { $gte: new Date() } },
            { effectiveTo: { $exists: false } }
          ]
        }).populate('driverId');

        assignments.forEach(assignment => {
          io.to(`driver:${assignment.driverId._id}`).emit('route:empty', {
            routeId,
            date,
            shift,
            message: `Route has 0 active students for ${shift} shift. Consider skipping to save fuel.`,
            timestamp: new Date()
          });
        });
      }
    }

    res.json({ success: true, absence });
  } catch (err) {
    console.error('Mark absence error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit SOS alert
router.post('/student/sos', verifyMobileToken, async (req, res) => {
  try {
    console.log('[SOS] Token user:', req.user);
    
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { busId, location, addressText } = req.body;
    
    // Validate location data
    if (!location || typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
      console.error('[SOS] validation error: Invalid location', req.body);
      return res.status(400).json({ message: 'Valid location (latitude, longitude) required' });
    }
    
    // Get student ID from token
    const studentId = req.user.id || req.user._id;
    console.log('[SOS] Student ID from token:', studentId);
    
    if (!studentId) {
      return res.status(400).json({ message: 'Invalid user token - no student ID found' });
    }
    
    // Only set busId if it's a valid MongoDB ObjectId (24 hex chars)
    const isValidObjectId = (id) => id && /^[0-9a-fA-F]{24}$/.test(id);
    
    console.log('[SOS] Creating SOS alert:', {
      code: `SOS_${Date.now()}`,
      studentId: studentId,
      busId: isValidObjectId(busId) ? busId : null,
      location: [location.longitude, location.latitude],
      addressText
    });
    
    const sosAlert = await SOSAlert.create({
      code: `SOS_${Date.now()}`,
      studentId: studentId,
      busId: isValidObjectId(busId) ? busId : null,
      location: {
        type: 'Point',
        coordinates: [location.longitude, location.latitude]
      },
      addressText: addressText || 'Location reported via GPS',
      priority: 'high',
      status: 'pending'
    });

    // Real-time notification to admins
    const io = req.app.get('io');
    if (io) {
      const adminSockets = io.sockets.adapter.rooms.get('admins');
      const adminRoomSize = adminSockets?.size || 0;
      console.log(`[SOS HTTP] Emitting SOS to 'admins' room. Connected admins: ${adminRoomSize}`);
      
      const sosData = {
        sosAlert: {
          ...sosAlert.toJSON(),
          studentId: req.user
        },
        timestamp: new Date()
      };
      
      io.to('admins').emit('sos:alert', sosData);
      console.log('[SOS HTTP] SOS emitted to admins room:', sosData.sosAlert.code);
    } else {
      console.log('[SOS HTTP] ERROR: io not available, SOS not emitted via socket');
    }

    res.json({ success: true, sosAlert });
  } catch (err) {
    console.error('SOS alert error:', err);
    console.error('Request body:', req.body);
    res.status(500).json({ message: err.message || 'Server error' });
  }
});

// Submit complaint
router.post('/student/complaint', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { busId, routeId, category, priority, description } = req.body;
    
    const complaint = await Complaint.create({
      code: `C_${Date.now()}`,
      studentId: req.user.id,
      busId,
      routeId,
      category,
      priority: priority || 'medium',
      description,
      status: 'pending'
    });

    // Real-time: notify admins about new complaint
    const io = req.app.get('io');
    if (io) {
      const populatedComplaint = await Complaint.findById(complaint._id)
        .populate('studentId', 'name code')
        .populate('busId', 'code')
        .populate('routeId', 'name');
      
      io.to('admins').emit('complaint:new', {
        complaint: populatedComplaint || complaint,
        timestamp: new Date()
      });
      io.to('admins').emit('dashboard:update', { 
        type: 'complaint', 
        action: 'created', 
        data: populatedComplaint || complaint 
      });
    }

    res.json({ success: true, complaint });
  } catch (err) {
    console.error('Submit complaint error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ========================
// DRIVER MOBILE APIS
// ========================

// Get driver's current assignment
router.get('/driver/assignment', verifyMobileToken, async (req, res) => {
  try {
    console.log('[Driver Assignment] Request received from user:', req.user);
    
    if (req.user.userType !== 'driver') {
      console.log('[Driver Assignment] Access denied - not a driver');
      return res.status(403).json({ message: 'Access denied' });
    }

    const driverId = req.user.id || req.user._id;
    const today = new Date();
    const todayStart = new Date(today);
    todayStart.setHours(0, 0, 0, 0);
    console.log('[Driver Assignment] Today:', today);
    console.log('[Driver Assignment] Today (start of day):', todayStart);
    console.log('[Driver Assignment] Looking for assignments for driver ID:', driverId);
    console.log('[Driver Assignment] Driver ID type:', typeof driverId);
    
    // Auto-expire any stale primary assignments (older than 30 days without effectiveTo)
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999);
    
    const autoExpiredResult = await RouteAssignment.updateMany(
      { 
        driverId: driverId, 
        $or: [
          { isPrimary: true },
          { isPrimary: { $exists: false } }
        ],
        effectiveTo: { $exists: false },
        effectiveFrom: { $lt: thirtyDaysAgo }
      },
      { 
        $set: { 
          isPrimary: false,
          effectiveTo: yesterday 
        } 
      }
    );
    if (autoExpiredResult.modifiedCount > 0) {
      console.log('[Driver Assignment] Auto-expired', autoExpiredResult.modifiedCount, 'stale assignments for driver:', driverId);
    }
    
    // Find current assignment for this driver (isPrimary defaults to true, so also match undefined)
    // Use start of today for effectiveFrom comparison and end of today for effectiveTo
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);
    
    const query = {
      driverId: driverId,
      $and: [
        { 
          $or: [
            { isPrimary: true },
            { isPrimary: { $exists: false } }
          ]
        },
        { effectiveFrom: { $lte: todayEnd } },
        { 
          $or: [
            { effectiveTo: { $gte: todayStart } },
            { effectiveTo: { $exists: false } }
          ]
        }
      ]
    };
    console.log('[Driver Assignment] Query:', JSON.stringify(query));
    console.log('[Driver Assignment] todayStart:', todayStart, 'todayEnd:', todayEnd);
    
    const assignment = await RouteAssignment.findOne(query).populate('routeId busId');

    console.log('[Driver Assignment] Assignment found:', assignment ? 'YES' : 'NO');
    if (assignment) {
      console.log('[Driver Assignment] Assignment details:', {
        _id: assignment._id,
        effectiveFrom: assignment.effectiveFrom,
        effectiveTo: assignment.effectiveTo,
        isPrimary: assignment.isPrimary,
        routeId: assignment.routeId?._id,
        busId: assignment.busId?._id
      });
    }
    
    // Also log all assignments for this driver for debugging
    const allAssignments = await RouteAssignment.find({ driverId: driverId }).populate('routeId busId');
    console.log('[Driver Assignment] All assignments for driver:', allAssignments.map(a => ({
      _id: a._id,
      driverId: a.driverId,
      routeId: a.routeId?._id,
      busId: a.busId?._id,
      effectiveFrom: a.effectiveFrom,
      effectiveTo: a.effectiveTo
    })));

    if (!assignment) {
      console.log('[Driver Assignment] No valid assignment found for today');
      return res.json({ success: true, assignment: null });
    }

    // Check if assignment has valid busId (routeId is optional for BPM)
    if (!assignment.busId) {
      console.log('[Driver Assignment] Assignment missing busId, returning null');
      return res.json({ success: true, assignment: null, trip: null, bus: null, route: null });
    }

    // Get today's trip (only if routeId exists)
    let trip = null;
    if (assignment.routeId) {
      trip = await Trip.findOne({
        routeId: assignment.routeId._id,
        busId: assignment.busId._id,
        driverId: req.user.id,
        serviceDate: {
          $gte: new Date(today.setHours(0, 0, 0, 0)),
          $lt: new Date(today.setHours(23, 59, 59, 999))
        }
      });
    }

    console.log('[Driver Assignment] Trip found:', trip ? trip._id : 'none');

    res.json({
      success: true,
      assignment,
      trip,
      bus: assignment.busId,
      route: assignment.routeId
    });
  } catch (err) {
    console.error('[Driver Assignment] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/mobile/active-buses - buses whose drivers started today's shift and haven't ended
router.get('/active-buses', async (req, res) => {
  try {
    const activeBuses = await getActiveMapBuses();
    console.log('[Active Buses] Visible on map:', activeBuses.length);
    res.json({ success: true, buses: activeBuses });
  } catch (err) {
    console.error('[Active Buses] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/mobile/active-students - students active for today's schedule
router.get('/active-students', async (req, res) => {
  try {
    const activeStudents = await getActiveMapStudents();
    res.json({ success: true, students: activeStudents });
  } catch (err) {
    console.error('[Active Students All] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/mobile/active-students/:routeId - active students for a route
router.get('/active-students/:routeId', async (req, res) => {
  try {
    const { routeId } = req.params;
    const activeStudents = await getActiveMapStudents(routeId);
    res.json({ success: true, students: activeStudents });
  } catch (err) {
    console.error('[Active Students] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/student/location - update student location
router.post('/student/location', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { location } = req.body;

    // Get student with schedule to check if opted out for today
    const student = await Student.findById(req.user.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check if student has opted out for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let isOptedOutToday = false;
    
    if (student.schedule && student.schedule.length > 0) {
      const todaySchedule = student.schedule.find(s => {
        if (!s.date) return false;
        const scheduleDate = new Date(s.date);
        const scheduleMidnight = new Date(scheduleDate);
        scheduleMidnight.setHours(0, 0, 0, 0);
        return scheduleMidnight.getTime() === today.getTime();
      });
      
      if (todaySchedule && todaySchedule.active === false) {
        isOptedOutToday = true;
        console.log(`[Student Location] Student ${student.name} opted out for today, skipping broadcast`);
      }
    }

    // Update student last location
    await Student.findByIdAndUpdate(req.user.id, {
      lastLocation: {
        type: 'Point',
        coordinates: [location.longitude, location.latitude]
      },
      lastLocationUpdatedAt: new Date()
    });

    // Real-time broadcast only if student is active for today
    const io = req.app.get('io');
    if (io && isStudentActiveForToday(student)) {
      const locationData = {
        studentId: req.user.id,
        name: req.user.name,
        rollNo: req.user.rollNo,
        code: req.user.code,
        location,
        lat: location.latitude,
        lng: location.longitude,
        timestamp: new Date()
      };

      // Broadcast to admins
      io.to('admins').emit('student:location', locationData);

      // Broadcast to students on same route
      io.emit('student:location', locationData);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('[Student Location] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Toggle driver tracking status
router.post('/driver/tracking/toggle', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { isTracking } = req.body;
    const Driver = require('../models/Driver');
    
    await Driver.findByIdAndUpdate(req.user.id, {
      isTracking: isTracking
    });

    console.log(`[Driver Tracking] Driver ${req.user.id} tracking status: ${isTracking}`);

    res.json({ success: true, isTracking });
  } catch (err) {
    console.error('[Driver Tracking Toggle] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update location (real-time tracking)
router.post('/driver/location', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { busId, location, speedKph, heading, fuelLevelPct, odometerKm } = req.body;
    
    // Check if driver is currently tracking (for logging only)
    const Driver = require('../models/Driver');
    const driver = await Driver.findById(req.user.id);
    const isTracking = driver ? driver.isTracking : false;
    console.log(`[Driver Location] Driver ${req.user.id} tracking status: ${isTracking}`);
    
    // Always save telemetry and broadcast location (removed tracking check)
    
    // Save telemetry data
    const telemetry = await Telemetry.create({
      busId,
      location: {
        type: 'Point',
        coordinates: [location.longitude, location.latitude]
      },
      speedKph,
      heading,
      fuelLevelPct,
      odometerKm
    });

    // Update bus last location
    await Bus.findByIdAndUpdate(busId, {
      lastLocation: {
        type: 'Point',
        coordinates: [location.longitude, location.latitude]
      }
    });

    // Real-time broadcast only while the driver shift is active
    const onActiveShift = await isDriverOnActiveShift(req.user.id);
    const io = req.app.get('io');
    if (io && onActiveShift) {
      // Fetch bus and driver details for display
      const bus = await Bus.findById(busId).select('code');
      const driverData = await Driver.findById(req.user.id).select('name phone');

      const locationData = {
        busId,
        busCode: bus?.code || 'Bus',
        driverId: req.user.id,
        driverName: driverData?.name || 'Unknown',
        driverPhone: driverData?.phone || '',
        location,
        lat: location.latitude,
        lng: location.longitude,
        speedKph,
        heading,
        timestamp: new Date()
      };

      // Broadcast to admins
      io.to('admins').emit('bus:location', locationData);

      // Broadcast to students tracking this bus
      io.to(`bus:${busId}`).emit('bus:location', locationData);

      // Broadcast to all for map updates
      io.emit('bus:location', locationData);
    }

    res.json({ success: true, telemetry });
  } catch (err) {
    console.error('Update location error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Scan QR code (boarding)
router.post('/driver/scan', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { qrToken, busId, routeStopId } = req.body;
    
    // Find QR code
    const qrCode = await StudentQrCode.findOne({ 
      qrToken, 
      isActive: true 
    }).populate('studentId');

    if (!qrCode) {
      return res.status(404).json({ message: 'Invalid QR code' });
    }

    // Check if expired
    if (qrCode.expiresAt && new Date() > qrCode.expiresAt) {
      return res.status(400).json({ message: 'QR code expired' });
    }

    // Find current trip
    const today = new Date();
    const trip = await Trip.findOne({
      busId,
      driverId: req.user.id,
      serviceDate: {
        $gte: new Date(today.setHours(0, 0, 0, 0)),
        $lt: new Date(today.setHours(23, 59, 59, 999))
      },
      status: { $in: ['scheduled', 'ongoing'] }
    });

    if (!trip) {
      return res.status(404).json({ message: 'No active trip found' });
    }

    // Create boarding record
    const boarding = await Boarding.create({
      tripId: trip._id,
      studentId: qrCode.studentId._id,
      routeStopId,
      busId,
      scannedAt: new Date(),
      result: 'success',
      qrToken
    });

    // Real-time update: notify driver that student is now onboard
    const io = req.app.get('io');
    if (io) {
      io.to(`driver:${req.user.id}`).emit('student:status:updated', {
        studentId: qrCode.studentId._id,
        studentName: qrCode.studentId.name,
        status: 'onboard',
        routeId: trip.routeId,
        tripId: trip._id,
        scannedAt: boarding.scannedAt
      });
    }

    res.json({ 
      success: true, 
      boarding,
      student: qrCode.studentId
    });
  } catch (err) {
    console.error('Scan QR error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get boarding history for current trip
router.get('/driver/boarding', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const today = new Date();
    const trip = await Trip.findOne({
      driverId: req.user.id,
      serviceDate: {
        $gte: new Date(today.setHours(0, 0, 0, 0)),
        $lt: new Date(today.setHours(23, 59, 59, 999))
      }
    });

    if (!trip) {
      return res.json({ success: true, boardings: [] });
    }

    const boardings = await Boarding.find({ tripId: trip._id })
      .populate('studentId', 'name rollNo')
      .populate('routeStopId', 'stopName')
      .sort({ scannedAt: -1 });

    res.json({ success: true, boardings });
  } catch (err) {
    console.error('Get boarding error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update trip status
router.put('/driver/trip/:tripId/status', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { status } = req.body;
    const tripId = req.params.tripId;

    const trip = await Trip.findOneAndUpdate(
      {
        _id: tripId,
        driverId: req.user.id
      },
      {
        status,
        ...(status === 'ongoing' && { startedAt: new Date() }),
        ...(status === 'completed' && { endedAt: new Date() })
      },
      { new: true }
    ).populate('routeId busId');

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // If trip is completed, add route distance to bus mileage and service intervals
    if (status === 'completed' && trip.routeId && trip.routeId.distanceKm) {
      const Bus = require('../models/Bus');
      const distance = trip.routeId.distanceKm;

      await Bus.findByIdAndUpdate(
        trip.busId._id,
        {
          $inc: {
            mileageKm: distance,
            'serviceIntervals.oilChange': distance,
            'serviceIntervals.brakeService': distance,
            'serviceIntervals.tireChange': distance,
            'serviceIntervals.engineService': distance,
          }
        }
      );
      console.log('[Trip Status] Added', distance, 'km to bus', trip.busId.code);
    }

    // Real-time notification to admins
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('trip:status_update', {
        tripId,
        status,
        driverId: req.user.id,
        timestamp: new Date()
      });
    }

    res.json({ success: true, trip });
  } catch (err) {
    console.error('Update trip status error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify student for QR scanning (without creating boarding record)
router.post('/verify-student', verifyMobileToken, async (req, res) => {
  try {
    console.log('[Verify Student] Request received');
    console.log('[Verify Student] Request body:', req.body);
    console.log('[Verify Student] Auth user:', req.user);
    
    const { studentId, studentName, studentEmail } = req.body;
    
    if (!studentId) {
      console.log('[Verify Student] Missing student ID');
      return res.status(400).json({ message: 'Student ID is required' });
    }

    console.log('[Verify Student] Looking for student with ID:', studentId);

    // Find student by ID
    const student = await Student.findById(studentId);
    
    if (!student) {
      console.log('[Verify Student] Student not found with ID:', studentId);
      return res.status(404).json({ message: 'Student not found' });
    }

    console.log('[Verify Student] Student found:', student.name, student._id);

    // Verify name and email match (optional security check)
    if (studentName && student.name !== studentName) {
      console.log('[Verify Student] Name mismatch:', studentName, 'vs', student.name);
    }
    if (studentEmail && student.email !== studentEmail) {
      console.log('[Verify Student] Email mismatch:', studentEmail, 'vs', student.email);
    }

    console.log('[Verify Student] Student verified successfully');
    console.log('[Verify Student] Returning student data:', {
      id: student._id,
      name: student.name,
      email: student.email,
      rollNo: student.rollNo,
      paymentVerified: student.paymentVerified,
      feeStatus: student.feeStatus,
      stop: student.stop,
      route: student.route
    });

    console.log('[Verify Student] About to create QR log...');

    // Get driver and bus information for logging
    console.log('[QR Log] Fetching driver info for ID:', req.user.id);
    const driver = await Driver.findById(req.user.id);
    console.log('[QR Log] Driver found:', driver ? driver.name : 'null');

    console.log('[QR Log] Fetching assignment for driver ID:', req.user.id);
    const assignment = await RouteAssignment.findOne({
      driverId: req.user.id,
      effectiveFrom: { $lte: new Date() },
      $or: [
        { effectiveTo: { $gte: new Date() } },
        { effectiveTo: { $exists: false } }
      ]
    }).populate('busId routeId');
    console.log('[QR Log] Assignment found:', assignment ? 'yes' : 'no');
    if (assignment) {
      console.log('[QR Log] Assignment bus:', assignment.busId?.code);
      console.log('[QR Log] Assignment route:', assignment.routeId?.name);
    }

    // Create QR log entry
    try {
      const qrLogData = {
        studentId: student._id,
        studentName: student.name,
        studentEmail: student.email,
        driverId: req.user.id,
        driverName: driver?.name || 'Unknown',
        busId: assignment?.busId?._id || null,
        busCode: assignment?.busId?.code || 'Unknown',
        routeId: assignment?.routeId?._id || null,
        routeName: assignment?.routeId?.name || null,
        status: 'verified',
        scanDate: new Date(),
        scanTime: new Date().toLocaleTimeString()
      };
      console.log('[QR Log] Creating log with data:', qrLogData);

      const qrLog = await QRLog.create(qrLogData);
      console.log('[QR Log] QR log created successfully with ID:', qrLog._id);
      console.log('[QR Log] Full log object:', JSON.stringify(qrLog));

      // Real-time notification to admins about new QR log
      const io = req.app.get('io');
      if (io) {
        const populatedLog = await QRLog.findById(qrLog._id)
          .populate('studentId', 'name email rollNo')
          .populate('driverId', 'name email')
          .populate('busId', 'code numberPlate')
          .populate('routeId', 'name code');
        
        io.to('admins').emit('qrlog:new', {
          qrLog: populatedLog || qrLog,
          timestamp: new Date()
        });
        io.to('admins').emit('dashboard:update', { 
          type: 'qrlog', 
          action: 'created', 
          data: populatedLog || qrLog 
        });
        console.log('[QR Log] Emitted QR log to admins');
      }
    } catch (logError) {
      console.error('[QR Log] Error creating QR log:', logError);
      console.error('[QR Log] Error details:', logError.message);
      console.error('[QR Log] Error stack:', logError.stack);
      // Don't fail the request if logging fails
    }

    res.json({
      success: true,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNo: student.rollNo,
        paymentVerified: student.paymentVerified || false,
        feeStatus: student.feeStatus || 'unpaid',
        stop: student.stop || null,
        route: student.route || null
      }
    });
  } catch (err) {
    console.error('[Verify Student] Error:', err);
    console.error('[Verify Student] Error stack:', err.stack);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================
// Driver Dynamic Data Routes
// ============================

// GET /api/driver/trips - Get driver's trip history
router.get('/driver/trips', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { limit = 30, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get trips where this driver was assigned
    const trips = await Trip.find({ driverId: req.user.id })
      .populate('routeId', 'name code')
      .populate('busId', 'code numberPlate model')
      .sort({ serviceDate: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    // Get total count for pagination
    const total = await Trip.countDocuments({ driverId: req.user.id });

    // Calculate stats from trips
    const completedTrips = trips.filter(t => t.status === 'completed').length;
    const ongoingTrips = trips.filter(t => t.status === 'ongoing').length;
    const scheduledTrips = trips.filter(t => t.status === 'scheduled').length;

    // Get QR logs to calculate boarded counts
    const QRLog = require('../models/QRLog');
    const tripIds = trips.map(t => t._id.toString());
    const qrLogs = await QRLog.find({ tripId: { $in: tripIds }, result: 'success' });
    const boardedCountByTrip = qrLogs.reduce((acc, log) => {
      acc[log.tripId.toString()] = (acc[log.tripId.toString()] || 0) + 1;
      return acc;
    }, {});

    // Helper to get scheduled times from shift
    const getScheduledTimes = (serviceDate, shift) => {
      const date = new Date(serviceDate);
      if (shift === 'morning') {
        date.setHours(7, 30, 0, 0);
        const end = new Date(date);
        end.setHours(9, 0, 0, 0);
        return { start: date, end };
      } else {
        date.setHours(16, 30, 0, 0);
        const end = new Date(date);
        end.setHours(18, 0, 0, 0);
        return { start: date, end };
      }
    };

    res.json({
      success: true,
      trips: trips.map(trip => {
        const scheduled = getScheduledTimes(trip.serviceDate, trip.shift);
        const boarded = boardedCountByTrip[trip._id.toString()] || 0;
        const isDelayed = trip.startedAt && trip.onTimePct !== undefined && trip.onTimePct < 95;
        
        return {
          _id: trip._id,
          route: trip.routeId,
          bus: trip.busId,
          status: trip.status,
          serviceDate: trip.serviceDate,
          shift: trip.shift,
          scheduledStartTime: scheduled.start,
          scheduledEndTime: scheduled.end,
          actualStartTime: trip.startedAt,
          actualEndTime: trip.endedAt,
          boardedCount: boarded,
          isDelayed: isDelayed
        };
      }),
      stats: {
        total,
        completed: completedTrips,
        ongoing: ongoingTrips,
        scheduled: scheduledTrips
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('[Driver Trips] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver/stats - Get driver performance statistics
router.get('/driver/stats', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driverId = req.user.id;
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    // Get all trips for calculations
    const [allTrips, monthTrips, yearTrips] = await Promise.all([
      Trip.find({ driverId }),
      Trip.find({ driverId, serviceDate: { $gte: startOfMonth } }),
      Trip.find({ driverId, serviceDate: { $gte: startOfYear } })
    ]);

    // Calculate statistics
    const completedTrips = allTrips.filter(t => t.status === 'completed');
    const completedThisMonth = monthTrips.filter(t => t.status === 'completed');
    
    // Get on-time percentage from trip data (already calculated) or compute
    const onTimePercentage = completedTrips.length > 0 
      ? Math.round(completedTrips.reduce((sum, t) => sum + (t.onTimePct || 100), 0) / completedTrips.length)
      : 0;

    // Calculate total students served from QR logs
    const QRLog = require('../models/QRLog');
    const tripIds = completedTrips.map(t => t._id.toString());
    const qrLogCount = await QRLog.countDocuments({ 
      tripId: { $in: tripIds }, 
      result: 'success' 
    });
    const totalStudentsServed = qrLogCount;

    // Get driver info for hire date
    const driver = await Driver.findById(driverId).select('hireDate licenseNo licenseExpiry');
    
    // Calculate experience in years
    const hireDate = driver?.hireDate ? new Date(driver.hireDate) : new Date();
    const experienceYears = Math.floor((today - hireDate) / (1000 * 60 * 60 * 24 * 365));

    res.json({
      success: true,
      stats: {
        totalTrips: allTrips.length,
        completedTrips: completedTrips.length,
        tripsThisMonth: completedThisMonth.length,
        totalStudentsServed,
        onTimePercentage,
        rating: null,
        experienceYears,
        licenseNo: driver?.licenseNo,
        licenseExpiry: driver?.licenseExpiry,
        hireDate: driver?.hireDate
      }
    });
  } catch (err) {
    console.error('[Driver Stats] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver/schedule - Get driver's weekly schedule
router.get('/driver/schedule', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driverId = req.user.id;

    const driver = await Driver.findById(driverId).select('shift');
    const driverShift = driver?.shift || null;
    
    // Get driver's current assignment
    const RouteAssignment = require('../models/RouteAssignment');
    const assignment = await RouteAssignment.findOne({
      driverId: driverId,
      effectiveFrom: { $lte: new Date() },
      $or: [
        { effectiveTo: { $gte: new Date() } },
        { effectiveTo: null }
      ]
    }).populate('routeId', 'name code stops schedule');

    if (!assignment || !assignment.routeId) {
      return res.json({
        success: true,
        schedule: null,
        message: 'No active route assignment found'
      });
    }

    const route = assignment.routeId;
    const today = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    // Generate weekly schedule based on route data
    const weekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weeklySchedule = weekDays.map((day, index) => {
      const isWeekday = index >= 1 && index <= 5;
      const isToday = index === today;
      
      return {
        day,
        dayIndex: index,
        isToday,
        isActive: isWeekday,
        shift: isWeekday ? driverShift : null,
        pickupTime: null,
        dropoffTime: null,
        pickupWindow: isWeekday && driverShift ? `${driverShift} shift` : null,
        dropoffWindow: null,
        status: isWeekday ? 'scheduled' : 'off'
      };
    });

    // Get today's specific trip if exists
    const todayTrip = await Trip.findOne({
      driverId,
      serviceDate: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lt: new Date(new Date().setHours(23, 59, 59, 999))
      }
    }).populate('routeId', 'name');

    res.json({
      success: true,
      schedule: {
        route: {
          _id: route._id,
          name: route.name,
          code: route.code
        },
        weeklySchedule,
        today: {
          hasTrip: !!todayTrip,
          trip: todayTrip ? {
            _id: todayTrip._id,
            status: todayTrip.status,
            shift: todayTrip.shift || driverShift,
            scheduledStartTime: todayTrip.startedAt || null,
            scheduledEndTime: todayTrip.endedAt || null,
            startedAt: todayTrip.startedAt,
            endedAt: todayTrip.endedAt,
            boardedCount: await Boarding.countDocuments({
              tripId: todayTrip._id,
              result: 'success'
            }),
            onTimePct: todayTrip.onTimePct
          } : null
        }
      }
    });
  } catch (err) {
    console.error('[Driver Schedule] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/driver/documents - Get driver's document status
router.get('/driver/documents', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driver = await Driver.findById(req.user.id).select('licenseNo licenseExpiry hireDate');
    
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    const today = new Date();
    const threeMonthsFromNow = new Date(today.getTime() + (90 * 24 * 60 * 60 * 1000));
    
    // Calculate document statuses
    const licenseExpiry = driver.licenseExpiry ? new Date(driver.licenseExpiry) : null;
    const isLicenseValid = licenseExpiry ? licenseExpiry > today : false;
    const isLicenseExpiringSoon = licenseExpiry ? licenseExpiry <= threeMonthsFromNow && licenseExpiry > today : false;

    const documents = [];

    if (driver.licenseNo || driver.licenseExpiry) {
      documents.push({
        type: 'license',
        name: 'Driving License',
        number: driver.licenseNo || null,
        expiryDate: driver.licenseExpiry || null,
        status: !licenseExpiry
          ? 'unknown'
          : isLicenseValid
            ? (isLicenseExpiringSoon ? 'expiring' : 'valid')
            : 'expired',
        daysUntilExpiry: licenseExpiry ? Math.ceil((licenseExpiry - today) / (1000 * 60 * 60 * 24)) : null
      });
    }

    res.json({
      success: true,
      documents
    });
  } catch (err) {
    console.error('[Driver Documents] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/mobile/driver/notifications - Recent driver activity alerts
router.get('/driver/notifications', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driverId = req.user.id;
    const notifications = [];

    const [driver, trips, assignment] = await Promise.all([
      Driver.findById(driverId).select('assignedBusId'),
      Trip.find({ driverId })
        .sort({ updatedAt: -1 })
        .limit(10)
        .populate('routeId', 'name code'),
      RouteAssignment.findOne({
        driverId,
        $and: [
          { $or: [{ isPrimary: true }, { isPrimary: { $exists: false } }] },
          { effectiveFrom: { $lte: new Date() } },
          { $or: [{ effectiveTo: { $gte: new Date() } }, { effectiveTo: { $exists: false } }] }
        ]
      }).populate('routeId busId')
    ]);

    trips.forEach((trip) => {
      notifications.push({
        id: `trip-${trip._id}`,
        type: 'trip',
        title: `Trip ${trip.status.charAt(0).toUpperCase()}${trip.status.slice(1)}`,
        message: `${trip.routeId?.name || trip.routeId?.code || 'Route'} · ${new Date(trip.serviceDate).toLocaleDateString()}`,
        time: trip.updatedAt || trip.createdAt,
        isRead: trip.status === 'completed' || trip.status === 'cancelled'
      });
    });

    if (assignment) {
      notifications.push({
        id: `assignment-${assignment._id}`,
        type: 'assignment',
        title: 'Current Assignment',
        message: `${assignment.busId?.code || 'Bus'} on ${assignment.routeId?.name || assignment.routeId?.code || 'route'}`,
        time: assignment.updatedAt || assignment.effectiveFrom,
        isRead: true
      });
    }

    const busId = assignment?.busId?._id || driver?.assignedBusId;
    if (busId) {
      const maintenance = await MaintenanceRequest.find({
        busId,
        status: { $ne: 'resolved' }
      })
        .sort({ reportedAt: -1 })
        .limit(5);

      maintenance.forEach((item) => {
        notifications.push({
          id: `maint-${item._id}`,
          type: 'maintenance',
          title: 'Maintenance Alert',
          message: item.issue,
          time: item.reportedAt || item.createdAt,
          priority: item.priority,
          isRead: false
        });
      });
    }

    notifications.sort((a, b) => new Date(b.time) - new Date(a.time));

    res.json({
      success: true,
      notifications: notifications.slice(0, 20),
      unreadCount: notifications.filter((item) => !item.isRead).length
    });
  } catch (err) {
    console.error('[Driver Notifications] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/mobile/driver/account-security - Account security summary
router.get('/driver/account-security', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driver = await Driver.findById(req.user.id)
      .select('code email phone status licenseNo licenseExpiry passwordHash isTracking assignedBusId hireDate createdAt updatedAt')
      .populate('assignedBusId', 'code numberPlate');

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    const today = new Date();
    const licenseExpiry = driver.licenseExpiry ? new Date(driver.licenseExpiry) : null;
    let licenseStatus = 'unknown';
    if (licenseExpiry) {
      if (licenseExpiry < today) licenseStatus = 'expired';
      else if (licenseExpiry <= new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000)) licenseStatus = 'expiring';
      else licenseStatus = 'valid';
    }

    res.json({
      success: true,
      security: {
        email: driver.email || null,
        code: driver.code || null,
        phone: driver.phone || null,
        status: driver.status || null,
        licenseNo: driver.licenseNo || null,
        licenseExpiry: driver.licenseExpiry || null,
        licenseStatus,
        hasPasswordSet: !!driver.passwordHash,
        isTracking: !!driver.isTracking,
        assignedBus: driver.assignedBusId
          ? {
              code: driver.assignedBusId.code || null,
              numberPlate: driver.assignedBusId.numberPlate || null
            }
          : null,
        hireDate: driver.hireDate || null,
        memberSince: driver.createdAt || null,
        lastUpdated: driver.updatedAt || null
      }
    });
  } catch (err) {
    console.error('[Driver Account Security] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/mobile/driver/support - Admin contact for driver support
router.get('/driver/support', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const admins = await Admin.find({
      role: { $in: ['admin', 'manager'] }
    })
      .select('name email phone department role')
      .sort({ role: 1, createdAt: 1 });

    const primary =
      admins.find((admin) => admin.department?.toLowerCase().includes('transport')) ||
      admins[0] ||
      null;

    res.json({
      success: true,
      support: {
        primary: primary
          ? {
              name: primary.name,
              email: primary.email,
              phone: primary.phone || null,
              department: primary.department || null,
              role: primary.role
            }
          : null,
        contacts: admins.map((admin) => ({
          name: admin.name,
          email: admin.email,
          phone: admin.phone || null,
          department: admin.department || null,
          role: admin.role
        }))
      }
    });
  } catch (err) {
    console.error('[Driver Support] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get students for driver's route with current status (waiting/onboard/opted-out)
router.get('/driver/route-students', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driverId = req.user.id || req.user._id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get driver's current assignment
    const assignment = await RouteAssignment.findOne({
      driverId: driverId,
      isPrimary: true,
      effectiveFrom: { $lte: today },
      $or: [
        { effectiveTo: { $gte: today } },
        { effectiveTo: { $exists: false } }
      ]
    });

    if (!assignment) {
      return res.json({ success: true, students: [], message: 'No active assignment found' });
    }

    const routeId = assignment.routeId;

    // Get today's trip for this driver
    const trip = await Trip.findOne({
      driverId: driverId,
      routeId: routeId,
      serviceDate: { $gte: today, $lt: tomorrow }
    });

    // Get all students assigned to this route who are active for today
    const Student = require('../models/Student');
    const allStudents = await Student.find({
      defaultRouteId: routeId,
      status: 'active'
    }).select('_id name rollNo code homeAddress pickupStop paymentVerified schedule');

    // Filter students who are active for today
    // - If no schedule entry for today: assume active (default behavior)
    // - If schedule entry exists: only include if active: true
    const students = allStudents.filter((student) => isStudentActiveForToday(student));

    // Get all boarded students for today's trip
    let boardedStudentIds = new Set();
    if (trip) {
      const boardings = await Boarding.find({
        tripId: trip._id,
        scannedAt: { $gte: today }
      }).select('studentId');
      boardedStudentIds = new Set(boardings.map(b => b.studentId.toString()));
    }

    // Check for student opt-outs for today
    const StudentAbsence = require('../models/StudentAbsence');
    const absences = await StudentAbsence.find({
      routeId: routeId,
      date: { $gte: today, $lt: tomorrow },
      status: 'approved'
    }).select('studentId');
    const optedOutIds = new Set(absences.map(a => a.studentId.toString()));

    // Map students with their current status
    const studentsWithStatus = students.map(student => {
      const studentId = student._id.toString();
      let status = 'waiting';
      
      if (optedOutIds.has(studentId)) {
        status = 'opted-out';
      } else if (boardedStudentIds.has(studentId)) {
        status = 'onboard';
      }

      return {
        _id: student._id,
        id: student._id,
        name: student.name,
        rollNo: student.rollNo,
        code: student.code,
        stop: student.pickupStop || 'Not selected',
        address: student.homeAddress || 'Unknown address',
        status: status,
        routeId: routeId
      };
    });

    res.json({
      success: true,
      students: studentsWithStatus,
      routeId: routeId,
      tripId: trip?._id || null,
      stats: {
        waiting: studentsWithStatus.filter(s => s.status === 'waiting').length,
        onboard: studentsWithStatus.filter(s => s.status === 'onboard').length,
        optedOut: studentsWithStatus.filter(s => s.status === 'opted-out').length
      }
    });
  } catch (err) {
    console.error('[Route Students] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get stops for a specific route
router.get('/route-stops/:routeId', verifyMobileToken, async (req, res) => {
  try {
    const { routeId } = req.params;
    
    console.log('[Route Stops] Fetching stops for route:', routeId);
    
    const RouteStop = require('../models/RouteStop');
    const stops = await RouteStop.find({ routeId: routeId })
      .sort({ seq: 1 })
      .select('_id seq stopName plannedTime location');
    
    console.log('[Route Stops] Found', stops.length, 'stops');
    
    res.json({
      success: true,
      stops: stops
    });
  } catch (err) {
    console.error('[Route Stops] Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
