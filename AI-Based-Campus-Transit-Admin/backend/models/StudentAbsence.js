const mongoose = require('mongoose');

const studentAbsenceSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    date: { type: Date, required: true },
    shift: { type: String, enum: ['morning', 'evening'], required: true },
    reason: { type: String, enum: ['personal', 'holiday', 'exam', 'other'], default: 'personal' },
    note: String,
    markedAt: { type: Date, default: Date.now },
    markedVia: { type: String, enum: ['mobile', 'admin'], default: 'mobile' },
  },
  { timestamps: true }
);

// One student can only mark one absence per route per date per shift
studentAbsenceSchema.index({ studentId: 1, routeId: 1, date: 1, shift: 1 }, { unique: true });

// Efficient query: find all absences for a route on a date
studentAbsenceSchema.index({ routeId: 1, date: 1, shift: 1 });

module.exports = mongoose.model('StudentAbsence', studentAbsenceSchema);
