const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const Driver = require('../models/Driver');

// Mobile auth middleware for students and drivers
module.exports = async function mobileAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[MobileAuth] Token payload:', { id: payload.id, role: payload.role, userType: payload.userType });

    // Check if user is student or driver based on role in token
    let user;
    if (payload.role === 'student' || payload.userType === 'student') {
      // Try to find by _id first (direct student ID)
      user = await Student.findById(payload.id);
      if (!user) {
        // Fallback: try to find by email
        user = await Student.findOne({ email: payload.email });
      }
    } else if (payload.role === 'driver' || payload.userType === 'driver') {
      // Try to find by _id first (direct driver ID)
      user = await Driver.findById(payload.id);
      if (!user) {
        // Fallback: try to find by email
        user = await Driver.findOne({ email: payload.email });
      }
    } else {
      return res.status(401).json({ message: 'Invalid user type' });
    }

    if (!user) {
      console.log('[MobileAuth] User not found for payload:', payload);
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = { ...payload, _id: user._id };
    req.userType = payload.userType || payload.role;
    console.log('[MobileAuth] User authenticated:', { _id: user._id, name: user.name, role: req.userType });
    next();
  } catch (err) {
    console.error('Mobile auth error:', err.message);
    return res.status(401).json({ message: 'Unauthorized' });
  }
};
