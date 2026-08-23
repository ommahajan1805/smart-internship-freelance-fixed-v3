const mongoose = require('mongoose');
const { Schema } = mongoose;

const ratingReviewSchema = new Schema(
  {
    kind: { type: String, required: true },
    fromUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    toUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'FreelanceProject', default: null },
    rating: { type: Number, required: true },
    review: { type: String, default: '' },
  },
  { timestamps: true }
);

ratingReviewSchema.index({ kind: 1, fromUserId: 1, toUserId: 1, projectId: 1 }, { unique: true });

module.exports = mongoose.models.RatingReview || mongoose.model('RatingReview', ratingReviewSchema);
