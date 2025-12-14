const mongoose = require('mongoose');

const feePlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    semester: { type: String, required: true },
    amount: { type: Number, required: true },
    dueDate: Date,
    lateFee: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model('FeePlan', feePlanSchema);