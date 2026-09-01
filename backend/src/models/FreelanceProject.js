const mongoose = require('mongoose');
const { Schema } = mongoose;

const freelanceProjectSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    clientName: { type: String, required: true },
    budget: { type: String, default: '' },
    timeline: { type: String, default: '' },
    skills: { type: [String], default: [] },
    description: { type: String, required: true },
    status: { type: String, enum: ['draft', 'open', 'paused', 'closed'], default: 'open' },
  },
  { timestamps: true }
);

freelanceProjectSchema.index({
  title: 'text',
  clientName: 'text',
  description: 'text',
  skills: 'text',
});

module.exports = mongoose.models.FreelanceProject || mongoose.model('FreelanceProject', freelanceProjectSchema);
