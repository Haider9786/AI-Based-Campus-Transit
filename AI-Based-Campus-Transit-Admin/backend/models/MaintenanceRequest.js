const mongoose = require('mongoose');

const maintenanceRequestSchema = new mongoose.Schema(
  {
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    issue: { type: String, required: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'low' },
    reportedAt: { type: Date, default: Date.now },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    status: { type: String, enum: ['open', 'in-progress', 'resolved'], default: 'open' },
    predictedDueAt: Date,
    mileageKm: Number,
  },
  { timestamps: true }
);

maintenanceRequestSchema.index({ status: 1, priority: 1 });

module.exports = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);