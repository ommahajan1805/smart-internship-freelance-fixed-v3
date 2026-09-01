const mongoose = require('mongoose');
const { Schema } = mongoose;

const mockInterviewMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    text: { type: String, required: true },
    source: { type: String, enum: ['ai', 'bank'], default: 'ai' },
  },
  { timestamps: true }
);

mockInterviewMessageSchema.index({ userId: 1, createdAt: 1 });

module.exports = mongoose.models.MockInterviewMessage || mongoose.model('MockInterviewMessage', mockInterviewMessageSchema);
