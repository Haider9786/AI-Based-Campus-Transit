const mongoose = require('mongoose');

const routeStopSchema = new mongoose.Schema(
  {
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    seq: { type: Number, required: true },
    stopName: { type: String, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' }, // [lng, lat]
    },
    plannedTime: String,
  },
  { timestamps: true }
);

routeStopSchema.index({ routeId: 1, seq: 1 }, { unique: true });

module.exports = mongoose.model('RouteStop', routeStopSchema);