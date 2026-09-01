const mongoose = require('mongoose');
const { Schema } = mongoose;

const internshipSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    companyName: { type: String, required: true },
    location: { type: String, default: '' },
    mode: { type: String, enum: ['Remote', 'Onsite', 'Hybrid'], default: 'Remote' },
    stipend: { type: String, default: '' },
    duration: { type: String, default: '' },
    skills: { type: [String], default: [] },
    category: { type: String, default: 'General' },
    description: { type: String, required: true },
    status: { type: String, enum: ['draft', 'open', 'paused', 'closed'], default: 'open' },
    deadlineAt: { type: Date, default: null },
  },
  { timestamps: true }
);

internshipSchema.index({
  title: 'text',
  companyName: 'text',
  description: 'text',
  category: 'text',
  location: 'text',
  skills: 'text',
});

module.exports = mongoose.models.Internship || mongoose.model('Internship', internshipSchema);
