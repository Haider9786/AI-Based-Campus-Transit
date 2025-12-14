const mongoose = require('mongoose');

const sosActionSchema = new mongoose.Schema(
  {
    sosId: { type: mongoose.Schema.Types.ObjectId, ref: 'SOSAlert', required: true },
    action: { type: String, required: true },
    actorType: { type: String, enum: ['admin', 'driver'], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SOSAction', sosActionSchema);