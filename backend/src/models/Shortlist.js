const mongoose = require('mongoose');
const { Schema } = mongoose;

const shortlistEntrySchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notes: { type: String, default: '' },
    rating: { type: Number, min: 0, max: 5, default: null },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shortlistSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    entries: { type: [shortlistEntrySchema], default: [] },
  },
  { timestamps: true }
);

shortlistSchema.index({ companyId: 1 });

module.exports = mongoose.models.Shortlist || mongoose.model('Shortlist', shortlistSchema);
