const mongoose = require('mongoose');
const { Schema } = mongoose;

const recruiterChatMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

recruiterChatMessageSchema.index({ userId: 1, createdAt: 1 });

module.exports =
  mongoose.models.RecruiterChatMessage || mongoose.model('RecruiterChatMessage', recruiterChatMessageSchema);
