const mongoose = require('mongoose');

const qrLogSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  studentName: {
    type: String,
    required: true
  },
  studentEmail: {
    type: String,
    required: true
  },
  driverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    required: true
  },
  driverName: {
    type: String,
    required: true
  },
  busId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bus',
    required: false
  },
  busCode: {
    type: String,
    required: false
  },
  routeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Route'
  },
  routeName: {
    type: String
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: false
    },
    coordinates: {
      type: [Number],
      required: false
    }
  },
  locationName: {
    type: String
  },
  status: {
    type: String,
    enum: ['verified', 'failed', 'invalid'],
    default: 'verified'
  },
  scanDate: {
    type: Date,
    default: Date.now
  },
  scanTime: {
    type: String,
    default: () => new Date().toLocaleTimeString()
  }
}, {
  timestamps: true
});

// Index for faster queries
qrLogSchema.index({ scanDate: -1 });
qrLogSchema.index({ studentId: 1 });
qrLogSchema.index({ driverId: 1 });
qrLogSchema.index({ busId: 1 });

module.exports = mongoose.model('QRLog', qrLogSchema);
