const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
    // String fields for display when ObjectIds not available
    driverName: { type: String },
    busNumber: { type: String },
    route: { type: String },
    category: String,
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    description: String,
    status: { type: String, enum: ['pending', 'in-progress', 'resolved'], default: 'pending' },
    submittedAt: { type: Date, default: Date.now },
    resolvedAt: Date,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, priority: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);