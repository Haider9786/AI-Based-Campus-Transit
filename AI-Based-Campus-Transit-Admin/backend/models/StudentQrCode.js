const mongoose = require('mongoose');

const studentQrCodeSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    qrToken: { type: String, required: true },
    expiresAt: Date,
    revokedAt: Date,
    issuedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

studentQrCodeSchema.index({ studentId: 1, isActive: 1 });

module.exports = mongoose.model('StudentQrCode', studentQrCodeSchema);