const mongoose = require('mongoose');

const driverPayoutSchema = new mongoose.Schema(
  {
    payrollRunId: { type: mongoose.Schema.Types.ObjectId, ref: 'PayrollRun', required: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    daysPresent: Number,
    ta: Number,
    da: Number,
    gross: Number,
    status: { type: String, enum: ['pending', 'processed', 'paid'], default: 'pending' },
    payslipUrl: String,
  },
  { timestamps: true }
);

driverPayoutSchema.index({ payrollRunId: 1, driverId: 1 }, { unique: true });

module.exports = mongoose.model('DriverPayout', driverPayoutSchema);