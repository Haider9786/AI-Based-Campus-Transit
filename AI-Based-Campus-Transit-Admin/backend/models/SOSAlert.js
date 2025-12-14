const mongoose = require('mongoose');

const sosAlertSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true, index: '2dsphere' },
    },
    addressText: String,
    raisedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'responding', 'resolved'], default: 'pending' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'high' },
    resolvedAt: Date,
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true }
);

sosAlertSchema.index({ status: 1, priority: 1 });

module.exports = mongoose.model('SOSAlert', sosAlertSchema);