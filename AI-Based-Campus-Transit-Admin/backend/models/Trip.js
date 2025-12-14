const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema(
  {
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    serviceDate: { type: Date, required: true },
    shift: { type: String, enum: ['morning', 'evening'], default: 'morning' },
    status: {
      type: String,
      enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    startedAt: Date,
    endedAt: Date,
    onTimePct: Number,
  },
  { timestamps: true }
);

tripSchema.index({ serviceDate: 1, routeId: 1 });

module.exports = mongoose.model('Trip', tripSchema);