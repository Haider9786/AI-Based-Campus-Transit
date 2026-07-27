const express = require('express');
const Route = require('../models/Route');
const RouteStop = require('../models/RouteStop');
const RouteAssignment = require('../models/RouteAssignment');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /api/routes - list routes (with stop counts)
router.get('/', auth, async (req, res) => {
  try {
    const routes = await Route.find().sort({ createdAt: -1 });
    res.json(routes);
  } catch (err) {
    console.error('List routes error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/routes - create route
router.post('/', auth, async (req, res) => {
  try {
    const { code, name, description, distanceKm, isActive } = req.body;
    if (!code || !name) return res.status(400).json({ message: 'code and name are required' });

    const exists = await Route.findOne({ code });
    if (exists) return res.status(400).json({ message: 'Route code already exists' });

    const route = await Route.create({ code, name, description, distanceKm, isActive });

    // Real-time: notify all clients about new route
    const io = req.app.get('io');
    if (io) {
      io.emit('route:created', route);
      io.to('admins').emit('dashboard:update', { type: 'route', action: 'created', data: route });
      io.to('students').emit('route:created', route);
      io.to('drivers').emit('route:created', route);
    }

    res.status(201).json(route);
  } catch (err) {
    console.error('Create route error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/routes/:id/stops - list stops by seq
router.get('/:id/stops', auth, async (req, res) => {
  try {
    const stops = await RouteStop.find({ routeId: req.params.id }).sort({ seq: 1 });
    res.json(stops);
  } catch (err) {
    console.error('List route stops error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/routes/:id/stops - add stop
router.post('/:id/stops', auth, async (req, res) => {
  try {
    const { seq, stopName, coordinates, plannedTime } = req.body;
    if (typeof seq !== 'number' || !stopName) {
      return res.status(400).json({ message: 'seq (number) and stopName are required' });
    }

    const stop = await RouteStop.create({
      routeId: req.params.id,
      seq,
      stopName,
      location: coordinates ? { type: 'Point', coordinates } : undefined,
      plannedTime,
    });

    // Real-time: notify about route stop update
    const io = req.app.get('io');
    if (io) {
      io.emit('route:stop:added', stop);
      io.to('admins').emit('dashboard:update', { type: 'route_stop', action: 'created', data: stop });
      io.to('students').emit('route:updated', { routeId: req.params.id });
      io.to('drivers').emit('route:updated', { routeId: req.params.id });
    }

    res.status(201).json(stop);
  } catch (err) {
    console.error('Create route stop error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/routes/:id/assignments - list assignments
router.get('/:id/assignments', auth, async (req, res) => {
  try {
    const assignments = await RouteAssignment.find({ routeId: req.params.id })
      .populate('busId driverId')
      .sort({ effectiveFrom: -1 });
    res.json(assignments);
  } catch (err) {
    console.error('List assignments error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/routes/:id/assignments - create assignment
router.post('/:id/assignments', auth, async (req, res) => {
  try {
    const { busId, driverId, effectiveFrom, effectiveTo, isPrimary } = req.body;
    console.log('[Assignment Creation] Request body:', { busId, driverId, effectiveFrom, effectiveTo, isPrimary });
    console.log('[Assignment Creation] Route ID:', req.params.id);

    if (!busId || !driverId || !effectiveFrom) {
      return res.status(400).json({ message: 'busId, driverId, and effectiveFrom are required' });
    }

    // Validate that route exists
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    // Validate that bus exists
    const Bus = require('../models/Bus');
    const bus = await Bus.findById(busId);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    // Validate that driver exists
    const Driver = require('../models/Driver');
    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Expire all existing primary assignments for this driver before creating new one
    const yesterday = new Date(effectiveFrom);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999);
    
    const expiredResult = await RouteAssignment.updateMany(
      { 
        driverId: driverId, 
        isPrimary: true,
        effectiveTo: { $exists: false }
      },
      { 
        $set: { 
          isPrimary: false,
          effectiveTo: yesterday 
        } 
      }
    );
    console.log('[Assignment Creation] Expired', expiredResult.modifiedCount, 'old assignments for driver:', driverId);

    const assignment = await RouteAssignment.create({
      routeId: req.params.id,
      busId,
      driverId,
      effectiveFrom,
      effectiveTo,
      isPrimary,
    });

    console.log('[Assignment Creation] Assignment created:', assignment);

    // Automatically create trips for the assignment date
    const Trip = require('../models/Trip');
    const effectiveFromDate = new Date(effectiveFrom);
    // Use UTC midnight to avoid timezone issues
    const year = effectiveFromDate.getUTCFullYear();
    const month = effectiveFromDate.getUTCMonth();
    const day = effectiveFromDate.getUTCDate();
    const startOfDay = new Date(Date.UTC(year, month, day, 0, 0, 0));
    const endOfDay = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));

    // Create morning and evening trips
    for (const shift of ['morning', 'evening']) {
      await Trip.create({
        routeId: req.params.id,
        busId,
        driverId,
        serviceDate: startOfDay,
        shift,
        status: 'scheduled'
      });
      console.log('[Assignment Creation] Created', shift, 'trip for', startOfDay.toISOString());
    }

    // Real-time: notify about new assignment
    const io = req.app.get('io');
    if (io) {
      const populated = await RouteAssignment.findById(assignment._id).populate('busId driverId routeId');
      console.log('[Assignment Creation] Populated assignment:', populated);
      io.emit('assignment:created', populated || assignment); // Fixed event name to match frontend
      io.emit('route:assignment:created', populated || assignment); // Keep old name for compatibility
      io.to('admins').emit('dashboard:update', { type: 'assignment', action: 'created', data: populated || assignment });
      io.to(`driver:${driverId}`).emit('driver:assigned', populated || assignment);
      io.to('students').emit('route:updated', { routeId: req.params.id });
    }

    res.status(201).json(assignment);
  } catch (err) {
    console.error('[Assignment Creation] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/routes/:id/assignments/:assignmentId - delete assignment
router.delete('/:id/assignments/:assignmentId', auth, async (req, res) => {
  try {
    const { assignmentId } = req.params;
    console.log('[Assignment Deletion] Deleting assignment:', assignmentId);

    const assignment = await RouteAssignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const driverId = assignment.driverId;

    await RouteAssignment.findByIdAndDelete(assignmentId);

    console.log('[Assignment Deletion] Assignment deleted:', assignmentId);

    // Real-time: notify about assignment deletion
    const io = req.app.get('io');
    if (io) {
      io.emit('assignment:deleted', { _id: assignmentId, driverId });
      io.to('admins').emit('dashboard:update', { type: 'assignment', action: 'deleted', data: { _id: assignmentId, driverId } });
      io.to(`driver:${driverId}`).emit('driver:unassigned', { _id: assignmentId });
    }

    res.json({ message: 'Assignment deleted successfully' });
  } catch (err) {
    console.error('[Assignment Deletion] Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;