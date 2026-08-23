const mongoose = require('mongoose');
const { Schema } = mongoose;

const questionSchema = new Schema(
  {
    prompt: { type: String, required: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true },
  },
  { _id: false }
);

const assessmentTestSchema = new Schema(
  {
    title: { type: String, required: true },
    category: { type: String, default: 'general' },
    difficulty: { type: String, default: 'easy' },
    questions: { type: [questionSchema], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.AssessmentTest || mongoose.model('AssessmentTest', assessmentTestSchema);
