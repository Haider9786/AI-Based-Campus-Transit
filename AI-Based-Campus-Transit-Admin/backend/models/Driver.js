const mongoose = require('mongoose');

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
    baseSalary: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);