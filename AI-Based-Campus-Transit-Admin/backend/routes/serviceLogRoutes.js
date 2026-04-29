const express = require('express');
const ServiceLog = require('../models/ServiceLog');
const Bus = require('../models/Bus');
const mobileAuth = require('../middleware/mobileAuth');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/service-logs - create service log (driver)
router.post('/', mobileAuth, async (req, res) => {
  try {
    const { busId, serviceType, description, mileageAtService, cost, notes } = req.body;
    
    if (!busId || !serviceType || !mileageAtService) {
      return res.status(400).json({ message: 'busId, serviceType, and mileageAtService are required' });
    }

    // Verify bus exists
    const bus = await Bus.findById(busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    // Create service log
    const serviceLog = await ServiceLog.create({
      busId,
      driverId: req.user._id,
      serviceType,
      description,
      mileageAtService,
      cost,
      notes,
    });

    // Update bus lastServiceAt, nextServiceDueAt, mileageKmAtLastService, and service intervals
    const nextServiceDue = new Date();
    nextServiceDue.setMonth(nextServiceDue.getMonth() + 3); // Next service in 3 months

    const updateData = {
      lastServiceAt: new Date(),
      nextServiceDueAt: nextServiceDue,
      mileageKmAtLastService: mileageAtService
    };

    // Update specific service interval based on service type
    const serviceTypeMap = {
      'oil_change': 'oilChange',
      'brake_service': 'brakeService',
      'tire_change': 'tireChange',
      'engine_repair': 'engineService',
    };

    if (serviceTypeMap[serviceType]) {
      updateData[`serviceIntervals.${serviceTypeMap[serviceType]}`] = 0;
      updateData[`lastServiceDates.${serviceTypeMap[serviceType]}`] = new Date();
    }

    await Bus.findByIdAndUpdate(busId, updateData);

    // Real-time notification to admins
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('service:logged', serviceLog);
      io.to('admins').emit('dashboard:update', { type: 'service', action: 'logged', data: serviceLog });
    }

    res.status(201).json({ success: true, serviceLog });
  } catch (err) {
    console.error('Create service log error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/service-logs/bus/:busId - get service logs for a bus (admin)
router.get('/bus/:busId', auth, async (req, res) => {
  try {
    const { busId } = req.params;
    const serviceLogs = await ServiceLog.find({ busId })
      .populate('driverId', 'name email')
      .sort({ serviceDate: -1 });
    
    res.json(serviceLogs);
  } catch (err) {
    console.error('Get service logs error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/service-logs/my - get driver's service logs (driver)
router.get('/my', mobileAuth, async (req, res) => {
  try {
    const serviceLogs = await ServiceLog.find({ driverId: req.user._id })
      .populate('busId', 'code numberPlate')
      .sort({ serviceDate: -1 });
    
    res.json(serviceLogs);
  } catch (err) {
    console.error('Get my service logs error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
