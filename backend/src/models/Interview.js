const mongoose = require('mongoose');
const { Schema } = mongoose;

const interviewSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledAt: { type: Date, required: true },
    meetingLink: { type: String, default: '' },
    note: { type: String, default: '' },
    status: { type: String, default: 'scheduled' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Interview || mongoose.model('Interview', interviewSchema);
