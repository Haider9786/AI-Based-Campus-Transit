const express = require('express');
const Student = require('../models/Student');
const FeePayment = require('../models/FeePayment');
const Complaint = require('../models/Complaint');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const QRLog = require('../models/QRLog');

const router = express.Router();

// Get comprehensive analytics data
router.get('/overview', async (req, res) => {
  try {
    console.log('[Analytics] Fetching overview data');

    // Total Revenue - sum of verified payments
    const revenueResult = await FeePayment.aggregate([
      { $match: { status: 'verified' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalRevenue = revenueResult[0]?.total || 0;

    // Pending payments
    const pendingPayments = await FeePayment.countDocuments({ status: 'pending' });

    // Total Students
    const totalStudents = await Student.countDocuments({ status: 'active' });

    // Total QR scans (ridership)
    const totalRidership = await QRLog.countDocuments({ status: 'verified' });

    // Total Buses
    const totalBuses = await Bus.countDocuments({ status: 'active' });

    // Total Routes
    const totalRoutes = await Route.countDocuments({ isActive: true });

    // Complaints by status
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });
    const resolvedComplaints = await Complaint.countDocuments({ status: 'resolved' });
    const totalComplaints = await Complaint.countDocuments();

    // Satisfaction rate (based on resolved complaints vs total)
    const satisfactionRate = totalComplaints > 0 
      ? ((resolvedComplaints / totalComplaints) * 100).toFixed(1) 
      : 100;

    // Fleet efficiency (active buses / total buses)
    const allBuses = await Bus.countDocuments();
    const activeBuses = await Bus.countDocuments({ status: 'active' });
    const fleetEfficiency = allBuses > 0 
      ? ((activeBuses / allBuses) * 100).toFixed(1) 
      : 0;

    res.json({
      revenue: {
        total: totalRevenue,
        pending: pendingPayments,
        currency: 'PKR'
      },
      ridership: {
        total: totalRidership,
        students: totalStudents
      },
      fleet: {
        total: totalBuses,
        active: activeBuses,
        efficiency: parseFloat(fleetEfficiency)
      },
      routes: {
        total: totalRoutes
      },
      complaints: {
        total: totalComplaints,
        pending: pendingComplaints,
        resolved: resolvedComplaints,
        satisfactionRate: parseFloat(satisfactionRate)
      }
    });
  } catch (error) {
    console.error('[Analytics] Error fetching overview:', error);
    res.status(500).json({ message: 'Error fetching analytics data' });
  }
});

// Get ridership trends (last 6 months)
router.get('/ridership-trends', async (req, res) => {
  try {
    console.log('[Analytics] Fetching ridership trends');

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const trends = await QRLog.aggregate([
      {
        $match: {
          scanDate: { $gte: sixMonthsAgo },
          status: 'verified'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$scanDate' },
            month: { $month: '$scanDate' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedData = trends.map(t => ({
      month: monthNames[t._id.month - 1],
      riders: t.count
    }));

    res.json(formattedData);
  } catch (error) {
    console.error('[Analytics] Error fetching ridership trends:', error);
    res.status(500).json({ message: 'Error fetching ridership trends' });
  }
});

// Get bus efficiency data
router.get('/bus-efficiency', async (req, res) => {
  try {
    console.log('[Analytics] Fetching bus efficiency');

    // Get QR logs grouped by bus
    const busUsage = await QRLog.aggregate([
      {
        $match: { status: 'verified', busId: { $ne: null } }
      },
      {
        $group: {
          _id: '$busId',
          scanCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'buses',
          localField: '_id',
          foreignField: '_id',
          as: 'bus'
        }
      },
      {
        $unwind: '$bus'
      },
      {
        $project: {
          bus: `$bus.code`,
          efficiency: { $multiply: ['$scanCount', 10] } // Simple efficiency calculation
        }
      }
    ]);

    // If no data, return empty array
    if (busUsage.length === 0) {
      return res.json([]);
    }

    // Normalize efficiency to percentage
    const maxEfficiency = Math.max(...busUsage.map(b => b.efficiency));
    const normalizedData = busUsage.map(b => ({
      bus: b.bus,
      efficiency: Math.min(100, Math.round((b.efficiency / maxEfficiency) * 100))
    }));

    res.json(normalizedData);
  } catch (error) {
    console.error('[Analytics] Error fetching bus efficiency:', error);
    res.status(500).json({ message: 'Error fetching bus efficiency' });
  }
});

// Get complaint categories distribution
router.get('/complaint-categories', async (req, res) => {
  try {
    console.log('[Analytics] Fetching complaint categories');

    const categories = await Complaint.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    // Generate unique colors for each category - highly contrasting
    const colorPalette = [
      '#DC2626', // bright red
      '#7C3AED', // deep purple
      '#059669', // emerald green
      '#D97706', // amber
      '#0891B2', // cyan
      '#DB2777', // pink
      '#4F46E5', // indigo
      '#EA580C', // orange
      '#16A34A', // green
      '#9333EA', // violet
    ];

    const formattedData = categories.map((c, index) => ({
      name: c._id || 'Other',
      value: c.count,
      color: colorPalette[index % colorPalette.length]
    }));

    res.json(formattedData);
  } catch (error) {
    console.error('[Analytics] Error fetching complaint categories:', error);
    res.status(500).json({ message: 'Error fetching complaint categories' });
  }
});

// Get revenue summary
router.get('/revenue-summary', async (req, res) => {
  try {
    console.log('[Analytics] Fetching revenue summary');

    const verifiedPayments = await FeePayment.aggregate([
      { $match: { status: 'verified' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const verifiedTotal = verifiedPayments[0]?.total || 0;

    const pendingPayments = await FeePayment.aggregate([
      { $match: { status: 'pending' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const pendingTotal = pendingPayments[0]?.total || 0;

    const data = [
      { name: 'Verified Payments', value: verifiedTotal, color: '#10b981' },
      { name: 'Pending', value: pendingTotal, color: '#eab308' }
    ];

    res.json(data);
  } catch (error) {
    console.error('[Analytics] Error fetching revenue summary:', error);
    res.status(500).json({ message: 'Error fetching revenue summary' });
  }
});

// Get route usage statistics
router.get('/route-usage', async (req, res) => {
  try {
    console.log('[Analytics] Fetching route usage');

    // Get students grouped by route
    const routeUsage = await Student.aggregate([
      {
        $match: { 
          status: 'active',
          defaultRouteId: { $ne: null }
        }
      },
      {
        $group: {
          _id: '$defaultRouteId',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'routes',
          localField: '_id',
          foreignField: '_id',
          as: 'route'
        }
      },
      {
        $unwind: '$route'
      },
      {
        $project: {
          route: `$route.name`,
          usage: '$count'
        }
      }
    ]);

    // If no data, return empty array
    if (routeUsage.length === 0) {
      return res.json([]);
    }

    res.json(routeUsage);
  } catch (error) {
    console.error('[Analytics] Error fetching route usage:', error);
    res.status(500).json({ message: 'Error fetching route usage' });
  }
});

module.exports = router;
