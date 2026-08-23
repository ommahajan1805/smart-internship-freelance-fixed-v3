const mongoose = require('mongoose');
const { Schema } = mongoose;

const bidSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'FreelanceProject', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ['submitted', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn'],
      default: 'applied',
    },
    notes: { type: String, default: '' },
    followUpAt: { type: String, default: '' },
  },
  { timestamps: true }
);

bidSchema.index({ projectId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.models.Bid || mongoose.model('Bid', bidSchema);
