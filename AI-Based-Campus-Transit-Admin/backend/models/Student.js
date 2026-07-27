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
    fatherName: String,
    cnic: String,
    homeAddress: String,
    emergencyContact: String,
    route: String,
    stop: String, // Selected bus stop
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
      enum: ['paid', 'unpaid', 'partial', 'pending'], 
      default: 'unpaid' 
    },
    paymentVerified: { type: Boolean, default: false },
    paymentVerifiedAt: Date,
    // Real-time location tracking
    lastLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },
    lastLocationUpdatedAt: Date,
    // Student schedule (opt-out days)
    schedule: [{
      date: Date,
      active: { type: Boolean, default: true }
    }],
  },
  { timestamps: true }
);

// Pre-save hook to auto-generate code if not provided
studentSchema.pre('save', async function(next) {
  if (!this.code && this.rollNo) {
    // Generate code from rollNo (e.g., STU-2024-001234)
    const year = this.rollNo.substring(0, 4) || '2024';
    const id = this.rollNo.substring(5) || Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.code = `STU-${year}-${id}`;
  }
  next();
});

// Compare password method for login
studentSchema.methods.comparePassword = async function(password) {
  if (!this.passwordHash) {
    // Default: use rollNo as password for first login
    return password === this.rollNo;
  }
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('Student', studentSchema);