const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const studentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    rollNo: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    department: String,
    phone: String,
    email: String,
    photoUrl: String,
    passwordHash: String, // For mobile app authentication
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
    defaultRouteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
    pickupStop: String,
    dropoffStop: String,
    feeStatus: { 
      type: String, 
      enum: ['paid', 'unpaid', 'partial'], 
      default: 'unpaid' 
    },
  },
  { timestamps: true }
);

// Compare password method for login
studentSchema.methods.comparePassword = async function(password) {
  if (!this.passwordHash) {
    // Default: use rollNo as password for first login
    return password === this.rollNo;
  }
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('Student', studentSchema);