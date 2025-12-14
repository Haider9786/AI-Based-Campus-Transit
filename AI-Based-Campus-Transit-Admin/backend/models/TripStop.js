const mongoose = require('mongoose');

const tripStopSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    routeStopId: { type: mongoose.Schema.Types.ObjectId, ref: 'RouteStop', required: true },
    actualTime: Date,
    status: { type: String, enum: ['on-time', 'delayed', 'skipped'], default: 'on-time' },
  },
  { timestamps: true }
);

tripStopSchema.index({ tripId: 1, routeStopId: 1 }, { unique: true });

module.exports = mongoose.model('TripStop', tripStopSchema);