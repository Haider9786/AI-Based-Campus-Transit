const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    numberPlate: { type: String, required: true, unique: true },
    model: String,
    capacity: Number,
    vin: String,
    purchaseDate: Date,
    status: {
      type: String,
      enum: ['active', 'maintenance', 'reserve'],
      default: 'active',
    },
    mileageKm: { type: Number, default: 0 },
    mileageKmAtLastService: Number,
    fuelLevelPct: { type: Number, default: 100 },
    lastServiceAt: Date,
    nextServiceDueAt: Date,
    // Service intervals tracking
    serviceIntervals: {
      oilChange: { type: Number, default: 0 }, // km since last oil change
      brakeService: { type: Number, default: 0 }, // km since last brake service
      tireChange: { type: Number, default: 0 }, // km since last tire change
      engineService: { type: Number, default: 0 }, // km since last engine service
    },
    lastServiceDates: {
      oilChange: Date,
      brakeService: Date,
      tireChange: Date,
      engineService: Date,
    },
    // Monthly tracking
    monthlyMileage: {
      year: Number,
      month: Number,
      mileage: { type: Number, default: 0 },
      tripsCompleted: { type: Number, default: 0 },
    },
    // Real-time location tracking
    lastLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bus', busSchema);