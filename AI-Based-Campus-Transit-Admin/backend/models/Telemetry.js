const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema(
  {
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    recordedAt: { type: Date, default: Date.now, index: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' },
    },
    speedKph: Number,
    heading: Number,
    fuelLevelPct: Number,
    odometerKm: Number,
  },
  { timestamps: true }
);

telemetrySchema.index({ busId: 1, recordedAt: -1 });

module.exports = mongoose.model('Telemetry', telemetrySchema);