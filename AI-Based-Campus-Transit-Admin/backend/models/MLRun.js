const mongoose = require('mongoose');

const mlRunSchema = new mongoose.Schema(
  {
    algorithm: {
      type: String,
      enum: ['maintenance', 'stop-suggestions', 'route-optimization'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['success', 'failed'],
      required: true,
      default: 'success',
    },
    inputSummary: { type: Object, default: {} },
    outputSummary: { type: Object, default: {} },
    metrics: { type: Object, default: {} },
    error: String,
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    triggeredByRole: String,
    runAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MLRun', mlRunSchema);
