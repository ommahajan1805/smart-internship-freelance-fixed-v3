const mongoose = require('mongoose');
const { Schema } = mongoose;

const careerChatMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

careerChatMessageSchema.index({ userId: 1, createdAt: 1 });

module.exports = mongoose.models.CareerChatMessage || mongoose.model('CareerChatMessage', careerChatMessageSchema);
