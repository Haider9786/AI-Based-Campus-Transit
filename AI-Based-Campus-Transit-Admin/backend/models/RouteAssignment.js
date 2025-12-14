const mongoose = require('mongoose');

const routeAssignmentSchema = new mongoose.Schema(
  {
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    effectiveFrom: { type: Date, required: true },
    effectiveTo: Date,
    isPrimary: { type: Boolean, default: true },
  },
  { timestamps: true }
);

routeAssignmentSchema.index({ routeId: 1, effectiveFrom: -1 });

module.exports = mongoose.model('RouteAssignment', routeAssignmentSchema);