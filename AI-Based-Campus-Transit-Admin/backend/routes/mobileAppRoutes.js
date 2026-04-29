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
    console.log('[Driver Assignment] Today:', today);
    console.log('[Driver Assignment] Looking for assignments for driver ID:', driverId);
    
    // Find current assignment for this driver
    const assignment = await RouteAssignment.findOne({
      driverId: driverId,
      effectiveFrom: { $lte: today },
      $or: [
        { effectiveTo: { $gte: today } },
        { effectiveTo: { $exists: false } }
      ]
    }).populate('routeId busId');

    console.log('[Driver Assignment] Assignment found:', assignment);
    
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

// GET /api/active-buses - fetch all buses with active assignments or ongoing trips
router.get('/active-buses', async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    console.log('[Active Buses] Querying trips between:', startOfDay, 'and', endOfDay);

    // Find ongoing trips for today
    const trips = await Trip.find({
      serviceDate: { $gte: startOfDay, $lt: endOfDay },
      status: 'ongoing'
    }).populate('routeId busId driverId');

    console.log('[Active Buses] Found ongoing trips:', trips.length);

    // Also find buses with active route assignments for today
    const RouteAssignment = require('../models/RouteAssignment');
    const now = new Date();
    const assignments = await RouteAssignment.find({
      effectiveFrom: { $lte: now },
      $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
    })
      .populate('routeId busId driverId')
      .sort({ effectiveFrom: -1 });

    console.log('[Active Buses] Found active assignments:', assignments.length);

    // Combine trips and assignments, deduplicating by busId
    const busMap = new Map();

    // Add buses from ongoing trips
    trips.forEach(trip => {
      const busId = trip.busId._id.toString();
      busMap.set(busId, {
        id: busId,
        number: trip.busId.code,
        route: trip.routeId.name,
        driver: trip.driverId.name,
        phone: trip.driverId.phone || 'N/A',
        location: trip.busId.lastLocation ? `${trip.busId.lastLocation.coordinates[1]}, ${trip.busId.lastLocation.coordinates[0]}` : '32.9351, 72.8614',
        eta: new Date().toLocaleTimeString(),
        passengers: '0',
        status: 'on-route',
        lat: trip.busId.lastLocation ? trip.busId.lastLocation.coordinates[1] : 32.9351,
        lng: trip.busId.lastLocation ? trip.busId.lastLocation.coordinates[0] : 72.8614,
      });
    });

    // Add buses from active assignments (if not already added from trips)
    assignments.forEach(assignment => {
      const busId = assignment.busId._id.toString();
      if (!busMap.has(busId)) {
        busMap.set(busId, {
          id: busId,
          number: assignment.busId.code,
          route: assignment.routeId.name,
          driver: assignment.driverId.name,
          phone: assignment.driverId.phone || 'N/A',
          location: assignment.busId.lastLocation ? `${assignment.busId.lastLocation.coordinates[1]}, ${assignment.busId.lastLocation.coordinates[0]}` : '32.9351, 72.8614',
          eta: new Date().toLocaleTimeString(),
          passengers: '0',
          status: 'assigned',
          lat: assignment.busId.lastLocation ? assignment.busId.lastLocation.coordinates[1] : 32.9351,
          lng: assignment.busId.lastLocation ? assignment.busId.lastLocation.coordinates[0] : 72.8614,
        });
      }
    });

    const activeBuses = Array.from(busMap.values());
    console.log('[Active Buses] Total active buses:', activeBuses.length);

    res.json({ success: true, buses: activeBuses });
  } catch (err) {
    console.error('[Active Buses] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/active-students/:routeId - fetch active students for a route with verified payment
router.get('/active-students/:routeId', async (req, res) => {
  try {
    const { routeId } = req.params;

    // Find students with verified payment on this route
    const students = await Student.find({
      defaultRouteId: routeId,
      paymentVerified: true,
      status: 'active'
    }).select('name code rollNo defaultRouteId lastLocation lastLocationUpdatedAt');

    const activeStudents = students.map(student => ({
      id: student._id.toString(),
      name: student.name,
      code: student.code,
      rollNo: student.rollNo,
      routeId: student.defaultRouteId?.toString(),
      lat: student.lastLocation ? student.lastLocation.coordinates[1] : null,
      lng: student.lastLocation ? student.lastLocation.coordinates[0] : null,
      lastLocationUpdatedAt: student.lastLocationUpdatedAt,
    }));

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

    // Update student last location
    await Student.findByIdAndUpdate(req.user.id, {
      lastLocation: {
        type: 'Point',
        coordinates: [location.longitude, location.latitude]
      },
      lastLocationUpdatedAt: new Date()
    });

    // Real-time broadcast
    const io = req.app.get('io');
    if (io) {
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

// Update location (real-time tracking)
router.post('/driver/location', verifyMobileToken, async (req, res) => {
  try {
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { busId, location, speedKph, heading, fuelLevelPct, odometerKm } = req.body;
    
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

    // Real-time broadcast to admins and students
    const io = req.app.get('io');
    if (io) {
      const locationData = {
        busId,
        driverId: req.user.id,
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

module.exports = router;
