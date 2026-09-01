const mongoose = require('mongoose');
const { Schema } = mongoose;

const interviewSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['internship', 'project'], required: true },
    internshipId: { type: Schema.Types.ObjectId, ref: 'Internship', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'FreelanceProject', default: null },
    scheduledAt: { type: Date, required: true },
    interviewType: { type: String, enum: ['phone', 'video', 'onsite', 'technical', 'other'], default: 'video' },
    interviewers: { type: [String], default: [] },
    meetingLink: { type: String, default: '' },
    note: { type: String, default: '' },
    status: { type: String, enum: ['scheduled', 'completed', 'rescheduled', 'cancelled'], default: 'scheduled' },
  },
  { timestamps: true }
);

interviewSchema.index({ companyId: 1, scheduledAt: 1 });
interviewSchema.index({ studentId: 1, scheduledAt: 1 });

module.exports = mongoose.models.Interview || mongoose.model('Interview', interviewSchema);
