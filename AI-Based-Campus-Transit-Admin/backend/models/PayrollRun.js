const mongoose = require('mongoose');

const payrollRunSchema = new mongoose.Schema(
  {
    month: { type: Number, min: 1, max: 12, required: true },
    year: { type: Number, required: true },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

payrollRunSchema.index({ year: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('PayrollRun', payrollRunSchema);