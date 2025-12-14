const mongoose = require('mongoose');

const boardingSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    routeStopId: { type: mongoose.Schema.Types.ObjectId, ref: 'RouteStop' },
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
    scannedAt: { type: Date, default: Date.now },
    result: { type: String, enum: ['success', 'expired', 'invalid'], required: true },
    qrToken: String,
  },
  { timestamps: true }
);

boardingSchema.index({ tripId: 1, studentId: 1, scannedAt: -1 });

module.exports = mongoose.model('Boarding', boardingSchema);