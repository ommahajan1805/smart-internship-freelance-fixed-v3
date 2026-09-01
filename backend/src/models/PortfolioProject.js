const mongoose = require('mongoose');
const { Schema } = mongoose;

const portfolioProjectSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    category: { type: String, default: '' },
    description: { type: String, default: '' },
    problem: { type: String, default: '' },
    solution: { type: String, default: '' },
    role: { type: String, default: '' },
    results: { type: String, default: '' },
    technologies: { type: [String], default: [] },
    screenshots: { type: [String], default: [] },
    githubUrl: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    highlighted: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

portfolioProjectSchema.index({ ownerId: 1, order: 1 });

module.exports = mongoose.models.PortfolioProject || mongoose.model('PortfolioProject', portfolioProjectSchema);
