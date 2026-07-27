const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const driverSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    phone: String,
    email: String,
    licenseNo: String,
    licenseExpiry: Date,
    shift: { type: String, enum: ['morning', 'evening'], default: 'morning' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    hireDate: Date,
    baseSalary: { type: Number, default: 40000 },
    passwordHash: String, // For mobile app authentication
    assignedBusId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
    isTracking: { type: Boolean, default: false }, // Whether driver has started tracking
  },
  { timestamps: true }
);

// Compare password method for login
driverSchema.methods.comparePassword = async function(password) {
  if (!this.passwordHash) {
    // Default: use licenseNo as password for first login
    return password === this.licenseNo;
  }
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('Driver', driverSchema);