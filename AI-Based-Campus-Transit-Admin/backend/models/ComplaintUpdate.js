const mongoose = require('mongoose');

const complaintUpdateSchema = new mongoose.Schema(
  {
    complaintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    note: String,
    status: { type: String, enum: ['pending', 'in-progress', 'resolved'], default: 'pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ComplaintUpdate', complaintUpdateSchema);