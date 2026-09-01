const mongoose = require('mongoose');
const { Schema } = mongoose;

const applicationSchema = new Schema(
  {
    internshipId: { type: Schema.Types.ObjectId, ref: 'Internship', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    portfolio: { type: String, default: '' },
    status: {
      type: String,
      enum: [
        'submitted',
        'applied',
        'reviewing',
        'assessment',
        'shortlisted',
        'interview',
        'offer',
        'hired',
        'rejected',
        'withdrawn',
      ],
      default: 'applied',
    },
    notes: { type: String, default: '' },
    followUpAt: { type: String, default: '' },
    recruiterRating: { type: Number, min: 0, max: 5, default: null },
  },
  { timestamps: true }
);

applicationSchema.index({ internshipId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.models.Application || mongoose.model('Application', applicationSchema);
