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
    mileageKm: Number,
    lastServiceAt: Date,
    nextServiceDueAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bus', busSchema);