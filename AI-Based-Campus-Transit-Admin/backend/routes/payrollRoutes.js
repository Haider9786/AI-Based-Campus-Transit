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

function buildSlipPayload({ month, year, run, driver, payout, status }) {
  const base = Number(driver?.baseSalary) || 40000;
  const daysPresent = payout?.daysPresent ?? 0;
  const ta = payout?.ta ?? Math.round(base * 0.05);
  const da = payout?.da ?? 0;
  const gross = payout?.gross ?? (base + ta + da);

  return {
    month,
    year,
    monthLabel: new Date(Date.UTC(year, month - 1, 1)).toLocaleString('default', { month: 'long', year: 'numeric' }),
    run,
    driver: {
      _id: String(driver?._id || payout?.driverId || ''),
      code: driver?.code || '',
      name: driver?.name || 'Unknown',
      phone: driver?.phone || '',
      baseSalary: base,
    },
    payroll: {
      daysPresent,
      basicSalary: base,
      ta,
      da,
      gross,
      status: status || payout?.status || 'pending',
      payslipUrl: payout?.payslipUrl || '',
    },
  };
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

    // Always fetch all drivers for name lookup
    const allDrivers = await Driver.find().sort({ createdAt: -1 });
    const driverMap = new Map(allDrivers.map(d => [String(d._id), d]));

    const run = await PayrollRun.findOne({ month, year }).sort({ createdAt: -1 });
    if (run) {
      const rawPayouts = await DriverPayout.find({ payrollRunId: run._id }).sort({ createdAt: -1 });
      const payouts = rawPayouts.map(p => {
        const drv = driverMap.get(String(p.driverId));
        const base = Number(drv?.baseSalary) || 40000;
        return {
          driverId: {
            _id: p.driverId,
            code: drv?.code || '',
            name: drv?.name || 'Unknown',
            phone: drv?.phone || '',
            baseSalary: drv?.baseSalary || base,
          },
          daysPresent: p.daysPresent ?? 0,
          ta: p.ta ?? Math.round(base * 0.05),
          da: p.da ?? 0,
          gross: p.gross ?? (base + Math.round(base * 0.05)),
          status: p.status || 'pending',
          payslipUrl: p.payslipUrl || '',
        };
      });
      return res.json({ month, year, run, payouts, mode: 'existing' });
    }

    const { start, end } = getMonthWindow(month, year);
    const daysPresentMap = await computeDaysPresentByDriver(start, end);

    const payouts = allDrivers.map((d) => {
      const daysPresent = daysPresentMap.get(String(d._id)) || 0;
      const base = Number(d.baseSalary) || 40000;
      const ta = Math.round(base * 0.05);
      const da = Math.round(base * 0.00);
      const gross = base + ta + da;

      return {
        driverId: {
          _id: d._id,
          code: d.code,
          name: d.name,
          phone: d.phone,
          baseSalary: d.baseSalary,
        },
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

// GET /api/payroll/slip?month=&year=&driverId=
router.get('/slip', auth, async (req, res) => {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getUTCMonth() + 1;
    const year = Number(req.query.year) || now.getUTCFullYear();
    const driverId = req.query.driverId;

    if (!driverId) {
      return res.status(400).json({ message: 'driverId is required' });
    }

    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    const run = await PayrollRun.findOne({ month, year }).sort({ createdAt: -1 });
    if (run) {
      const payout = await DriverPayout.findOne({ payrollRunId: run._id, driverId: driver._id });
      if (!payout) {
        return res.status(404).json({ message: 'Payroll record not found for this driver' });
      }

      return res.json(
        buildSlipPayload({
          month,
          year,
          run,
          driver,
          payout,
          status: payout.status,
        })
      );
    }

    const { start, end } = getMonthWindow(month, year);
    const daysPresentMap = await computeDaysPresentByDriver(start, end);
    const base = Number(driver.baseSalary) || 40000;
    const daysPresent = daysPresentMap.get(String(driver._id)) || 0;
    const ta = Math.round(base * 0.05);
    const da = Math.round(base * 0.00);
    const gross = base + ta + da;

    return res.json(
      buildSlipPayload({
        month,
        year,
        run: null,
        driver,
        payout: {
          driverId: driver._id,
          daysPresent,
          ta,
          da,
          gross,
          status: 'preview',
          payslipUrl: '',
        },
        status: 'preview',
      })
    );
  } catch (err) {
    console.error('Payroll slip error:', err.message);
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
      const base = Number(d.baseSalary) || 40000;
      const ta = Math.round(base * 0.05);
      const da = Math.round(base * 0.00);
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
