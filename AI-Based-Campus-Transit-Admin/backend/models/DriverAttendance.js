const mongoose = require('mongoose');

const driverAttendanceSchema = new mongoose.Schema(
  {
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    attendanceDate: { type: Date, required: true },
    status: { type: String, enum: ['present', 'absent', 'leave'], default: 'present' },
    checkInAt: Date,
    checkOutAt: Date,
    tripStartAt: Date,
    tripEndAt: Date,
    via: { type: String, enum: ['gps', 'manual'], default: 'manual' },
  },
  { timestamps: true }
);

driverAttendanceSchema.index({ driverId: 1, attendanceDate: 1 }, { unique: true });

module.exports = mongoose.model('DriverAttendance', driverAttendanceSchema);