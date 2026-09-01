const mongoose = require('mongoose');
const { Schema } = mongoose;

const freelancerChatMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

freelancerChatMessageSchema.index({ userId: 1, createdAt: 1 });

module.exports =
  mongoose.models.FreelancerChatMessage || mongoose.model('FreelancerChatMessage', freelancerChatMessageSchema);
