const express = require('express');
const Driver = require('../models/Driver');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/drivers - list all drivers
router.get('/', auth, async (req, res) => {
  try {
    const drivers = await Driver.find().sort({ createdAt: -1 });
    res.json(drivers);
  } catch (err) {
    console.error('List drivers error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/drivers - create driver
router.post('/', auth, async (req, res) => {
  try {
    const { code, name, phone, email, licenseNo, licenseExpiry, shift, status, hireDate, baseSalary } = req.body;
    if (!code || !name) return res.status(400).json({ message: 'code and name are required' });

    const existing = await Driver.findOne({ code });
    if (existing) return res.status(400).json({ message: 'Driver code already exists' });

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
    });
    res.status(201).json(driver);
  } catch (err) {
    console.error('Create driver error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/drivers/:id - update driver
router.put('/:id', auth, async (req, res) => {
  try {
    const driver = await Driver.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!driver) return res.status(404).json({ message: 'Driver not found' });
    res.json(driver);
  } catch (err) {
    console.error('Update driver error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/drivers/:id - remove driver
router.delete('/:id', auth, async (req, res) => {
  try {
    const driver = await Driver.findByIdAndDelete(req.params.id);
    if (!driver) return res.status(404).json({ message: 'Driver not found' });
    res.json({ message: 'Driver deleted' });
  } catch (err) {
    console.error('Delete driver error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;