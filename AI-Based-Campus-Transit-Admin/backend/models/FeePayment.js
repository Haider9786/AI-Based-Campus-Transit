const mongoose = require('mongoose');

const feePaymentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    feePlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'FeePlan' },
    receiptUrl: String,
    receiptImage: { type: String, required: false }, // Base64 encoded image
    amountPaid: Number,
    amount: { type: Number, required: true },
    method: { type: String, enum: ['easypaisa', 'jazzcash', 'bank', 'cash'], required: true },
    transactionId: { type: String, required: true, unique: true },
    transferNumber: { type: String, required: false }, // Account number used for transfer
    submittedAt: { type: Date, default: Date.now },
    verifiedAt: Date,
    verified: { type: Boolean, default: false },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    verificationNotes: String,
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    notes: String,
  },
  { timestamps: true }
);

feePaymentSchema.index({ status: 1, verifiedAt: -1 });
feePaymentSchema.index({ studentId: 1, status: 1 });
feePaymentSchema.index({ transactionId: 1 });

module.exports = mongoose.model('FeePayment', feePaymentSchema);