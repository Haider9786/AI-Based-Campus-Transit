// backend/routes/mobileAuthRoutes.js
// Authentication routes for Mobile Apps (Student & Driver)

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const Driver = require('../models/Driver');

const router = express.Router();

// Generate JWT token for mobile users
const generateMobileToken = (user, userType) => {
  return jwt.sign(
    {
      id: user._id,
      name: user.name,
      email: user.email,
      userType: userType, // 'student' or 'driver'
    },
    process.env.JWT_SECRET,
    { expiresIn: '30d' } // Longer expiry for mobile apps
  );
};

// ========================
// STUDENT AUTHENTICATION
// ========================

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

    // Check password using the model method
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
        defaultRouteId: student.defaultRouteId,
        pickupStop: student.pickupStop,
        dropoffStop: student.dropoffStop,
        feeStatus: student.feeStatus,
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

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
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

    // Check password using model method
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

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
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

module.exports = router;
