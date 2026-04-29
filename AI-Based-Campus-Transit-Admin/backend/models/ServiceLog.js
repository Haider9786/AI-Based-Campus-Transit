const mongoose = require('mongoose');

const serviceLogSchema = new mongoose.Schema(
  {
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
    serviceType: {
      type: String,
      enum: ['routine', 'oil_change', 'tire_change', 'brake_service', 'engine_repair', 'other'],
      required: true
    },
    description: String,
    mileageAtService: { type: Number, required: true },
    cost: Number,
    serviceDate: { type: Date, default: Date.now },
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceLog', serviceLogSchema);
