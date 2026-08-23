const mongoose = require('mongoose');
const { Schema } = mongoose;

const chatThreadSchema = new Schema(
  {
    // Holds the requesting user's id (a student or freelancer) — named
    // studentId for historical reasons; not necessarily role "student".
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, default: '' },
    internshipId: { type: Schema.Types.ObjectId, ref: 'Internship', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'FreelanceProject', default: null },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

chatThreadSchema.index(
  { studentId: 1, companyId: 1, internshipId: 1, projectId: 1 },
  { unique: true }
);

module.exports = mongoose.models.ChatThread || mongoose.model('ChatThread', chatThreadSchema);
