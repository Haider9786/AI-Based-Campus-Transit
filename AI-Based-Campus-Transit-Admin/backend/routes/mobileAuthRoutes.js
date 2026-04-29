// backend/routes/mobileAuthRoutes.js
// Authentication routes for Mobile Apps (Student & Driver)

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Student = require('../models/Student');
const Driver = require('../models/Driver');
const QRLog = require('../models/QRLog');
const RouteAssignment = require('../models/RouteAssignment');

const router = express.Router();

// Check if database is connected
const isDBConnected = () => mongoose.connection.readyState === 1;

// Reverse geocoding function to get location name from coordinates
const getLocationName = async (latitude, longitude) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      console.log('[Location] Google Maps API key not found, using coordinates');
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`
    );
    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      // Get the formatted address
      const address = data.results[0].formatted_address;
      console.log('[Location] Reverse geocoding successful:', address);
      return address;
    } else {
      console.log('[Location] Reverse geocoding failed, using coordinates');
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }
  } catch (error) {
    console.error('[Location] Error in reverse geocoding:', error);
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
  }
};

// Generate JWT token for mobile users
const generateMobileToken = (user, userType) => {
  console.log('Generating token for user:', { _id: user._id, name: user.name, userType });
  const secret = process.env.JWT_SECRET;
  console.log('Using JWT secret:', secret ? 'from ENV' : 'MISSING');
  if (!secret) {
    throw new Error('JWT_SECRET is not configured on the server');
  }
  const token = jwt.sign(
    {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: userType, // align with socket/server auth expectations
      userType: userType, // keep for backward compatibility with existing mobile API checks
    },
    secret,
    { expiresIn: '30d' }
  );
  console.log('Token generated, payload should contain id');
  return token;
};

// ========================
// STUDENT AUTHENTICATION
// ========================

// Verify student by QR code (for driver app)
router.post('/verify-student', async (req, res) => {
  try {
    const { studentId, studentName, studentEmail, location } = req.body;

    console.log('[Verify Student] QR code data:', { studentId, studentName, studentEmail, location });

    if (!studentId) {
      return res.status(400).json({ message: 'Student ID is required' });
    }

    // Find student by ID
    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Verify the QR code data matches the student record
    if (studentName && student.name !== studentName) {
      return res.status(400).json({ message: 'Student name mismatch' });
    }

    if (studentEmail && student.email !== studentEmail) {
      return res.status(400).json({ message: 'Student email mismatch' });
    }

    // Check if student is active and payment verified
    if (student.status !== 'active') {
      return res.status(403).json({ message: 'Student account is not active' });
    }

    console.log('[Verify Student] Student verified:', student.name);

    // Create QR log entry
    try {
      // Get driver from token (if authenticated)
      const authHeader = req.headers.authorization;
      let driverId = null;
      let driverName = 'Unknown';

      if (authHeader) {
        const token = authHeader.split(' ')[1];
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET || 'defaultsecret');
          if (decoded.userType === 'driver') {
            driverId = decoded.id;
            const driver = await Driver.findById(driverId);
            driverName = driver?.name || 'Unknown';

            // Get driver's assignment
            const assignment = await RouteAssignment.findOne({
              driverId: driverId,
              effectiveFrom: { $lte: new Date() },
              $or: [
                { effectiveTo: { $gte: new Date() } },
                { effectiveTo: { $exists: false } }
              ]
            }).populate('busId routeId');

            // Get readable location name from coordinates
            let locationName = 'Unknown';
            if (location && location.latitude && location.longitude) {
              locationName = await getLocationName(location.latitude, location.longitude);
            }

            const qrLogData = {
              studentId: student._id,
              studentName: student.name,
              studentEmail: student.email,
              driverId: driverId,
              driverName: driverName,
              busId: assignment?.busId?._id || null,
              busCode: assignment?.busId?.code || 'Unknown',
              routeId: assignment?.routeId?._id || null,
              routeName: assignment?.routeId?.name || null,
              location: location && location.latitude && location.longitude ? {
                type: 'Point',
                coordinates: [location.longitude, location.latitude]
              } : undefined,
              locationName: locationName,
              status: 'verified',
              scanDate: new Date(),
              scanTime: new Date().toLocaleTimeString()
            };
            console.log('[QR Log] Creating log with data:', qrLogData);

            const qrLog = await QRLog.create(qrLogData);
            console.log('[QR Log] QR log created successfully with ID:', qrLog._id);

            // Emit socket event for real-time updates
            const io = req.app.get('io');
            if (io) {
              io.to('admins').emit('qr-log-created', qrLog);
              console.log('[QR Log] Emitted qr-log-created event to admins');
            }
          }
        } catch (tokenError) {
          console.log('[QR Log] Token verification failed, creating log without driver info');
        }
      }

      // If no driver info, still create a log with available info
      if (!driverId) {
        // Get readable location name from coordinates
        let locationName = 'Unknown';
        if (location && location.latitude && location.longitude) {
          locationName = await getLocationName(location.latitude, location.longitude);
        }

        const qrLogData = {
          studentId: student._id,
          studentName: student.name,
          studentEmail: student.email,
          driverId: null,
          driverName: 'Unknown',
          busId: null,
          busCode: 'Unknown',
          routeId: null,
          routeName: null,
          location: location && location.latitude && location.longitude ? {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          } : undefined,
          locationName: locationName,
          status: 'verified',
          scanDate: new Date(),
          scanTime: new Date().toLocaleTimeString()
        };
        console.log('[QR Log] Creating log without driver info:', qrLogData);
        const qrLog = await QRLog.create(qrLogData);
        console.log('[QR Log] QR log created successfully with ID:', qrLog._id);

        // Emit socket event for real-time updates
        const io = req.app.get('io');
        if (io) {
          io.to('admins').emit('qr-log-created', qrLog);
          console.log('[QR Log] Emitted qr-log-created event to admins');
        }
      }
    } catch (logError) {
      console.error('[QR Log] Error creating QR log:', logError);
      // Don't fail the request if logging fails
    }

    res.json({
      success: true,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNo: student.rollNo,
        code: student.code,
        paymentVerified: student.paymentVerified,
        feeStatus: student.feeStatus,
        status: student.status,
      },
    });
  } catch (err) {
    console.error('[Verify Student] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// Student Registration (signup) - Students can signup freely
router.post('/student/register', async (req, res) => {
  try {
    const { name, rollNo, email, phone, department, confirmPassword } = req.body;

    if (!name || !rollNo || !email || !confirmPassword) {
      return res.status(400).json({ message: 'Name, Roll No, Email and Password are required' });
    }

    // Check if student already exists
    let student = await Student.findOne({ 
      $or: [{ rollNo }, { email }] 
    });

    if (student && student.passwordHash) {
      return res.status(400).json({ message: 'Account already exists. Please login.' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(confirmPassword, 10);

    let isNewActivation = false;
    
    if (student) {
      // Student exists (pre-created by admin) - activate by setting password
      if (student.status !== 'active') {
        return res.status(403).json({ message: 'Student account is not active' });
      }
      
      // Validate fields match pre-registered data
      if (email && student.email !== email) {
        return res.status(400).json({ message: 'Email does not match records' });
      }
      if (phone && student.phone !== phone) {
        return res.status(400).json({ message: 'Phone number does not match records' });
      }
      if (department && student.department !== department) {
        return res.status(400).json({ message: 'Department does not match records' });
      }
      
      student.passwordHash = passwordHash;
      await student.save();
      isNewActivation = true;
    } else {
      // Create new student - generate code from rollNo
      const year = rollNo.substring(0, 4) || '2024';
      const id = rollNo.substring(5) || Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      const code = `STU-${year}-${id}`;
      
      student = new Student({
        code,
        name,
        rollNo,
        email,
        phone: phone || '',
        department: department || '',
        passwordHash,
        status: 'active',
        feeStatus: 'unpaid'
      });
      await student.save();
      isNewActivation = true;
    }

    if (isNewActivation) {
      const io = req.app.get('io');
      if (io) {
        io.to('admins').emit('student:activated', {
          studentId: student._id,
          code: student.code,
          name: student.name,
          email: student.email,
          activatedAt: new Date(),
        });
        io.to('admins').emit('dashboard:update', {
          type: 'student',
          action: 'activated',
          data: { studentId: student._id, name: student.name },
        });
      }
    }

    const token = generateMobileToken(student, 'student');

    res.json({
      success: true,
      token,
      user: {
        id: student._id,
        code: student.code,
        rollNo: student.rollNo,
        name: student.name,
        email: student.email,
        phone: student.phone,
        department: student.department,
        defaultRouteId: student.defaultRouteId?.toString(),
        pickupStop: student.pickupStop,
        dropoffStop: student.dropoffStop,
        feeStatus: student.feeStatus,
        paymentVerified: student.paymentVerified,
      }
    });
  } catch (err) {
    console.error('Student registration error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Student Login
router.post('/student/login', async (req, res) => {
  try {
    const { email, password, rollNo } = req.body;

    // Find student by email or rollNo
    let student;
    if (email) {
      student = await Student.findOne({ email });
    } else if (rollNo) {
      student = await Student.findOne({ rollNo });
    }

    if (!student) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password using MongoDB model method
    const isMatch = await student.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (student.status !== 'active') {
      return res.status(403).json({ message: 'Student account is not active' });
    }

    const token = generateMobileToken(student, 'student');

    res.json({
      success: true,
      token,
      user: {
        id: student._id,
        code: student.code,
        rollNo: student.rollNo,
        name: student.name,
        email: student.email,
        phone: student.phone,
        department: student.department,
        defaultRouteId: student.defaultRouteId?.toString(),
        pickupStop: student.pickupStop,
        dropoffStop: student.dropoffStop,
        feeStatus: student.feeStatus,
        paymentVerified: student.paymentVerified,
      }
    });
  } catch (err) {
    console.error('Student login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Student set password (first time or reset)
router.post('/student/set-password', async (req, res) => {
  try {
    const { rollNo, currentPassword, newPassword } = req.body;

    const student = await Student.findOne({ rollNo });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Verify current password (rollNo for first time)
    const isMatch = await student.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid current password' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    student.passwordHash = passwordHash;
    await student.save();

    res.json({ success: true, message: 'Password set successfully' });
  } catch (err) {
    console.error('Set password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Student Profile (protected)
router.get('/student/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'defaultsecret');
    if (decoded.userType !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const student = await Student.findById(decoded.id)
      .select('-passwordHash')
      .populate('defaultRouteId');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({ success: true, student });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// ========================
// DRIVER AUTHENTICATION
// ========================

// Driver Registration (signup)
router.post('/driver/register', async (req, res) => {
  try {
    const { email, phone, licenseNo, confirmPassword } = req.body;

    // Check if driver exists in database (pre-created by admin)
    const driver = await Driver.findOne({ 
      $or: [{ email }, { phone }, { licenseNo }] 
    });

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found. Please contact admin to register your account.' });
    }

    if (driver.status !== 'active') {
      return res.status(403).json({ message: 'Driver account is not active' });
    }

    // Validate required fields match existing driver
    if (email && driver.email !== email) {
      return res.status(400).json({ message: 'Email does not match records' });
    }

    if (phone && driver.phone !== phone) {
      return res.status(400).json({ message: 'Phone number does not match records' });
    }

    if (licenseNo && driver.licenseNo !== licenseNo) {
      return res.status(400).json({ message: 'License number does not match records' });
    }

    // Set password if not already set (first-time activation)
    let isNewActivation = false;
    if (!driver.passwordHash) {
      if (!confirmPassword) {
        return res.status(400).json({ message: 'Password is required for first-time registration' });
      }
      const passwordHash = await bcrypt.hash(confirmPassword, 10);
      driver.passwordHash = passwordHash;
      await driver.save();
      isNewActivation = true;
    }

    // Notify admins if this was a new account activation
    if (isNewActivation) {
      const io = req.app.get('io');
      if (io) {
        io.to('admins').emit('driver:activated', {
          driverId: driver._id,
          code: driver.code,
          name: driver.name,
          email: driver.email,
          licenseNo: driver.licenseNo,
          activatedAt: new Date(),
        });
        io.to('admins').emit('dashboard:update', {
          type: 'driver',
          action: 'activated',
          data: { driverId: driver._id, name: driver.name },
        });
      }
    }

    const token = generateMobileToken(driver, 'driver');

    res.json({
      success: true,
      token,
      user: {
        id: driver._id,
        code: driver.code,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        licenseNo: driver.licenseNo,
        assignedBusId: driver.assignedBusId,
        status: driver.status,
        shift: driver.shift,
      }
    });
  } catch (err) {
    console.error('Driver registration error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Driver Login
router.post('/driver/login', async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    // Find driver by email or phone
    let driver;
    if (email) {
      driver = await Driver.findOne({ email });
    } else if (phone) {
      driver = await Driver.findOne({ phone });
    }

    if (!driver) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password using MongoDB model method
    const isMatch = await driver.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (driver.status !== 'active') {
      return res.status(403).json({ message: 'Driver account is not active' });
    }

    const token = generateMobileToken(driver, 'driver');

    res.json({
      success: true,
      token,
      user: {
        id: driver._id,
        code: driver.code,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        licenseNo: driver.licenseNo,
        assignedBusId: driver.assignedBusId,
        status: driver.status,
        shift: driver.shift,
      }
    });
  } catch (err) {
    console.error('Driver login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Driver Profile (protected)
router.get('/driver/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'defaultsecret');
    if (decoded.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driver = await Driver.findById(decoded.id)
      .select('-passwordHash')
      .populate('assignedBusId');

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    res.json({ success: true, driver });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Driver set password (first time or reset)
router.post('/driver/set-password', async (req, res) => {
  try {
    const { email, licenseNo, newPassword } = req.body;

    const driver = await Driver.findOne({ email, licenseNo });
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    driver.passwordHash = passwordHash;
    await driver.save();

    res.json({ success: true, message: 'Password set successfully' });
  } catch (err) {
    console.error('Set password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Driver Profile (protected)
router.get('/driver/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'defaultsecret');
    if (decoded.userType !== 'driver') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const driver = await Driver.findById(decoded.id)
      .select('-passwordHash')
      .populate('assignedBusId');

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    res.json({ success: true, driver });
  } catch (err) {
    console.error('Driver profile error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
});

module.exports = router;
