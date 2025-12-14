const mongoose = require('mongoose');

const feePaymentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    feePlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'FeePlan', required: true },
    receiptUrl: String,
    amountPaid: Number,
    submittedAt: { type: Date, default: Date.now },
    verifiedAt: Date,
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

feePaymentSchema.index({ status: 1, verifiedAt: -1 });

module.exports = mongoose.model('FeePayment', feePaymentSchema);