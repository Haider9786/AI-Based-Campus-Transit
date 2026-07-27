const express = require('express');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const MaintenanceAction = require('../models/MaintenanceAction');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/maintenance/requests - list maintenance requests
router.get('/requests', auth, async (req, res) => {
  try {
    const requests = await MaintenanceRequest.find()
      .populate('busId', 'code numberPlate status mileageKm lastServiceAt nextServiceDueAt')
      .populate('reportedBy', 'name email')
      .sort({ reportedAt: -1 });

    res.json(requests);
  } catch (err) {
    console.error('List maintenance requests error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/maintenance/requests/:id - update request status/priority
router.put('/requests/:id', auth, async (req, res) => {
  try {
    const allowed = ['status', 'priority', 'predictedDueAt', 'issue', 'mileageKm'];
    const update = {};

    for (const key of allowed) {
      if (typeof req.body?.[key] !== 'undefined') update[key] = req.body[key];
    }

    const request = await MaintenanceRequest.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('busId', 'code numberPlate status mileageKm lastServiceAt nextServiceDueAt')
      .populate('reportedBy', 'name email');

    if (!request) return res.status(404).json({ message: 'Maintenance request not found' });
    res.json(request);
  } catch (err) {
    console.error('Update maintenance request error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/maintenance/requests/:id/actions - list actions for a request
router.get('/requests/:id/actions', auth, async (req, res) => {
  try {
    const actions = await MaintenanceAction.find({ requestId: req.params.id }).sort({ performedAt: -1 });
    res.json(actions);
  } catch (err) {
    console.error('List maintenance actions error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/maintenance/requests/:id/actions - add action
router.post('/requests/:id/actions', auth, async (req, res) => {
  try {
    const { action, cost, performedAt, performedBy, notes } = req.body;
    if (!action) return res.status(400).json({ message: 'action is required' });

    const created = await MaintenanceAction.create({
      requestId: req.params.id,
      action,
      cost,
      performedAt,
      performedBy,
      notes,
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('Create maintenance action error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/maintenance/statistics - get real-time maintenance statistics (last 24 hours only)
router.get('/statistics', auth, async (req, res) => {
  try {
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
    
    // Get active maintenance requests from last 24 hours
    const activeRequests = await MaintenanceRequest.find({
      status: { $in: ['pending', 'in-progress'] },
      createdAt: { $gte: twentyFourHoursAgo }
    })
      .populate('busId', 'code status')
      .sort({ createdAt: -1 });
    
    // Get maintenance actions from last 24 hours
    const recentActions = await MaintenanceAction.find({
      performedAt: { $gte: twentyFourHoursAgo }
    }).sort({ performedAt: -1 });
    
    // Calculate total cost from last 24 hours
    const totalCost = recentActions.reduce((sum, a) => sum + (a.cost || 0), 0);
    
    res.json({
      activeRequestsCount: activeRequests.length,
      recentActionsCount: recentActions.length,
      totalCostLast24h: totalCost,
      activeRequests,
      recentActions
    });
  } catch (err) {
    console.error('Get maintenance statistics error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
