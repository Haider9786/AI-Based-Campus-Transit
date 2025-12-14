const mongoose = require('mongoose');

const maintenanceActionSchema = new mongoose.Schema(
  {
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRequest', required: true },
    action: { type: String, required: true },
    cost: Number,
    performedAt: { type: Date, default: Date.now },
    performedBy: String,
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('MaintenanceAction', maintenanceActionSchema);