const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    rollNo: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    department: String,
    phone: String,
    email: String,
    photoUrl: String,
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
    defaultRouteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);