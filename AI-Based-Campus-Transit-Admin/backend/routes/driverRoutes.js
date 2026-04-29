const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Driver = require('../models/Driver');
const auth = require('../middleware/auth');

const router = express.Router();

// Generate a random password
const generatePassword = () => {
  // Generate 8-character alphanumeric password
  return crypto.randomBytes(4).toString('hex').toUpperCase();
};

// GET /api/drivers - list all drivers
router.get('/', auth, async (req, res) => {
  try {
    const drivers = await Driver.find().select('-passwordHash').sort({ createdAt: -1 });
    res.json(drivers);
  } catch (err) {
    console.error('List drivers error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/drivers - create driver with auto-generated credentials
router.post('/', auth, async (req, res) => {
  try {
    const { code, name, phone, email, licenseNo, licenseExpiry, shift, status, hireDate, baseSalary } = req.body;
    if (!code || !name) return res.status(400).json({ message: 'code and name are required' });

    const existing = await Driver.findOne({ $or: [{ code }, { email }] });
    if (existing) return res.status(400).json({ message: 'Driver with this code or email already exists' });

    // Auto-generate password for driver login
    const generatedPassword = generatePassword();
    const passwordHash = await bcrypt.hash(generatedPassword, 10);

    const driver = await Driver.create({
      code,
      name,
      phone,
      email,
      licenseNo,
      licenseExpiry,
      shift,
      status,
      hireDate,
      baseSalary,
      passwordHash,
    });

    // Real-time: notify all clients about new driver
    const io = req.app.get('io');
    if (io) {
      const driverData = driver.toObject();
      delete driverData.passwordHash;
      io.emit('driver:created', driverData);
      io.to('admins').emit('dashboard:update', { type: 'driver', action: 'created', data: driverData });
      io.to('drivers').emit('driver:created', driverData);
    }

    // Return driver data WITH the generated password (only shown once at creation)
    res.status(201).json({
      driver: {
        _id: driver._id,
        code: driver.code,
        name: driver.name,
        phone: driver.phone,
        email: driver.email,
        licenseNo: driver.licenseNo,
        licenseExpiry: driver.licenseExpiry,
        shift: driver.shift,
        status: driver.status,
        hireDate: driver.hireDate,
        baseSalary: driver.baseSalary,
        createdAt: driver.createdAt,
      },
      credentials: {
        email: driver.email,
        phone: driver.phone,
        password: generatedPassword, // Plain text password - show to admin ONCE
        note: 'Save these credentials! Password cannot be retrieved again.'
      }
    });
  } catch (err) {
    console.error('Create driver error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/drivers/:id - update driver
router.put('/:id', auth, async (req, res) => {
  try {
    // Don't allow password update through this route
    const { passwordHash, ...updateData } = req.body;
    
    const driver = await Driver.findByIdAndUpdate(req.params.id, updateData, { new: true }).select('-passwordHash');
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    // Real-time: notify all clients about updated driver
    const io = req.app.get('io');
    if (io) {
      io.emit('driver:updated', driver);
      io.to('admins').emit('dashboard:update', { type: 'driver', action: 'updated', data: driver });
      io.to(`driver:${driver._id}`).emit('driver:profile', driver);
      io.to('drivers').emit('driver:updated', driver);
    }

    res.json(driver);
  } catch (err) {
    console.error('Update driver error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/drivers/:id/reset-password - reset driver password (Admin only)
router.post('/:id/reset-password', auth, async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    // Generate new password
    const newPassword = generatePassword();
    const passwordHash = await bcrypt.hash(newPassword, 10);

    driver.passwordHash = passwordHash;
    await driver.save();

    res.json({
      message: 'Password reset successful',
      credentials: {
        email: driver.email,
        phone: driver.phone,
        password: newPassword,
        note: 'Save this password! It cannot be retrieved again.'
      }
    });
  } catch (err) {
    console.error('Reset password error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/drivers/:id - remove driver
router.delete('/:id', auth, async (req, res) => {
  try {
    const driver = await Driver.findByIdAndDelete(req.params.id);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });

    // Real-time: notify all clients about deleted driver
    const io = req.app.get('io');
    if (io) {
      io.emit('driver:deleted', { _id: driver._id });
      io.to('admins').emit('dashboard:update', { type: 'driver', action: 'deleted', data: { _id: driver._id } });
      io.to(`driver:${driver._id}`).emit('driver:removed');
      io.to('drivers').emit('driver:deleted', { _id: driver._id });
    }

    res.json({ message: 'Driver deleted' });
  } catch (err) {
    console.error('Delete driver error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;