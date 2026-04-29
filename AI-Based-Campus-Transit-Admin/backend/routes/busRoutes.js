const express = require('express');
const Bus = require('../models/Bus');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/buses - list buses
router.get('/', auth, async (req, res) => {
  try {
    const buses = await Bus.find().sort({ createdAt: -1 });
    res.json(buses);
  } catch (err) {
    console.error('List buses error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/buses/:id - get single bus
router.get('/:id', auth, async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ message: 'Bus not found' });
    res.json(bus);
  } catch (err) {
    console.error('Get bus error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/buses - create bus
router.post('/', auth, async (req, res) => {
  try {
    const { code, numberPlate, model, capacity, vin, purchaseDate, status, mileageKm, lastServiceAt, nextServiceDueAt } = req.body;
    if (!code || !numberPlate) return res.status(400).json({ message: 'code and numberPlate are required' });

    const exists = await Bus.findOne({ $or: [{ code }, { numberPlate }] });
    if (exists) return res.status(400).json({ message: 'Bus code or number plate already exists' });

    const bus = await Bus.create({ code, numberPlate, model, capacity, vin, purchaseDate, status, mileageKm, lastServiceAt, nextServiceDueAt });

    // Real-time: notify all clients about new bus
    const io = req.app.get('io');
    if (io) {
      io.emit('bus:created', bus);
      io.to('admins').emit('dashboard:update', { type: 'bus', action: 'created', data: bus });
    }

    res.status(201).json(bus);
  } catch (err) {
    console.error('Create bus error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/buses/:id - update bus
router.put('/:id', auth, async (req, res) => {
  try {
    const bus = await Bus.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!bus) return res.status(404).json({ message: 'Bus not found' });

    // Real-time: notify all clients about updated bus
    const io = req.app.get('io');
    if (io) {
      io.emit('bus:updated', bus);
      io.to('admins').emit('dashboard:update', { type: 'bus', action: 'updated', data: bus });
      io.to(`bus:${bus._id}`).emit('bus:status', bus);
    }

    res.json(bus);
  } catch (err) {
    console.error('Update bus error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/buses/:id - delete bus
router.delete('/:id', auth, async (req, res) => {
  try {
    const bus = await Bus.findByIdAndDelete(req.params.id);
    if (!bus) return res.status(404).json({ message: 'Bus not found' });

    // Real-time: notify all clients about deleted bus
    const io = req.app.get('io');
    if (io) {
      io.emit('bus:deleted', { _id: bus._id });
      io.to('admins').emit('dashboard:update', { type: 'bus', action: 'deleted', data: { _id: bus._id } });
    }

    res.json({ message: 'Bus deleted' });
  } catch (err) {
    console.error('Delete bus error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;