const mongoose = require('mongoose');
const { Schema } = mongoose;

const bidSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'FreelanceProject', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    message: { type: String, required: true },
    timeline: { type: String, default: '' },
    portfolioProjectIds: { type: [Schema.Types.ObjectId], ref: 'PortfolioProject', default: [] },
    aiGenerated: { type: Boolean, default: false },
    status: {
      // Legacy values ('submitted', 'applied', 'assessment', 'offer') kept in the
      // enum so old records stay valid; new proposals use the pipeline below.
      type: String,
      enum: [
        'submitted',
        'applied',
        'draft',
        'assessment',
        'viewed',
        'shortlisted',
        'interview',
        'accepted',
        'offer',
        'rejected',
        'withdrawn',
      ],
      default: 'submitted',
    },
    viewedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
    followUpAt: { type: String, default: '' },
    recruiterNotes: { type: String, default: '' },
    recruiterRating: { type: Number, min: 0, max: 5, default: null },
  },
  { timestamps: true }
);

bidSchema.index({ projectId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.models.Bid || mongoose.model('Bid', bidSchema);
