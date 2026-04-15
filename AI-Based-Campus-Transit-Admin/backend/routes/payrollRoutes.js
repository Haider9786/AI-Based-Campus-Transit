const express = require('express');
const auth = require('../middleware/auth');

const Driver = require('../models/Driver');
const DriverAttendance = require('../models/DriverAttendance');
const PayrollRun = require('../models/PayrollRun');
const DriverPayout = require('../models/DriverPayout');

const router = express.Router();

function getMonthWindow(month, year) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

async function computeDaysPresentByDriver(start, end) {
  const rows = await DriverAttendance.aggregate([
    {
      $match: {
        attendanceDate: { $gte: start, $lt: end },
        status: 'present',
      },
    },
    {
      $group: {
        _id: '$driverId',
        daysPresent: { $sum: 1 },
      },
    },
  ]);

  const map = new Map();
  for (const r of rows) map.set(String(r._id), r.daysPresent);
  return map;
}

// GET /api/payroll/attendance/weekly - stats for last 7 days
router.get('/attendance/weekly', auth, async (req, res) => {
  try {
    const today = new Date();
    const days = [];

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i, 0, 0, 0));
      const next = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i + 1, 0, 0, 0));

      const [present, absent] = await Promise.all([
        DriverAttendance.countDocuments({ attendanceDate: { $gte: d, $lt: next }, status: 'present' }),
        DriverAttendance.countDocuments({ attendanceDate: { $gte: d, $lt: next }, status: { $in: ['absent', 'leave'] } }),
      ]);

      days.push({
        day: d.toLocaleDateString(undefined, { weekday: 'short' }),
        present,
        absent,
      });
    }

    res.json(days);
  } catch (err) {
    console.error('Weekly attendance error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/payroll/summary?month=&year=
router.get('/summary', auth, async (req, res) => {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getUTCMonth() + 1;
    const year = Number(req.query.year) || now.getUTCFullYear();

    const run = await PayrollRun.findOne({ month, year }).sort({ createdAt: -1 });
    if (run) {
      const payouts = await DriverPayout.find({ payrollRunId: run._id })
        .populate('driverId', 'code name phone baseSalary')
        .sort({ createdAt: -1 });
      return res.json({ month, year, run, payouts, mode: 'existing' });
    }

    const { start, end } = getMonthWindow(month, year);
    const daysPresentMap = await computeDaysPresentByDriver(start, end);

    const drivers = await Driver.find().sort({ createdAt: -1 });

    const payouts = drivers.map((d) => {
      const daysPresent = daysPresentMap.get(String(d._id)) || 0;
      const base = Number(d.baseSalary) || 0;
      const ta = Math.round(base * 0.08);
      const da = Math.round(base * 0.06);
      const gross = base + ta + da;

      return {
        driverId: d,
        daysPresent,
        ta,
        da,
        gross,
        status: 'pending',
        payslipUrl: '',
      };
    });

    return res.json({ month, year, run: null, payouts, mode: 'preview' });
  } catch (err) {
    console.error('Payroll summary error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/payroll/process {month, year}
router.post('/process', auth, async (req, res) => {
  try {
    const now = new Date();
    const month = Number(req.body?.month) || now.getUTCMonth() + 1;
    const year = Number(req.body?.year) || now.getUTCFullYear();

    const existing = await PayrollRun.findOne({ month, year });
    if (existing) {
      return res.status(400).json({ message: 'Payroll already processed for this month/year' });
    }

    const { start, end } = getMonthWindow(month, year);
    const daysPresentMap = await computeDaysPresentByDriver(start, end);

    const run = await PayrollRun.create({
      month,
      year,
      processedBy: req.admin?._id,
      processedAt: new Date(),
    });

    const drivers = await Driver.find().sort({ createdAt: -1 });

    const docs = drivers.map((d) => {
      const daysPresent = daysPresentMap.get(String(d._id)) || 0;
      const base = Number(d.baseSalary) || 0;
      const ta = Math.round(base * 0.08);
      const da = Math.round(base * 0.06);
      const gross = base + ta + da;

      return {
        payrollRunId: run._id,
        driverId: d._id,
        daysPresent,
        ta,
        da,
        gross,
        status: 'processed',
      };
    });

    await DriverPayout.insertMany(docs);

    const payouts = await DriverPayout.find({ payrollRunId: run._id })
      .populate('driverId', 'code name phone baseSalary')
      .sort({ createdAt: -1 });

    res.status(201).json({ month, year, run, payouts, mode: 'processed' });
  } catch (err) {
    console.error('Process payroll error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
