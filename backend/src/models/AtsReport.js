const mongoose = require('mongoose');
const { Schema } = mongoose;

// Every nested shape below is owned by backend/src/ats/index.js
// (analyzeResumeAgainstJob's return value). Kept as Mixed here rather
// than duplicated as rigid sub-schemas, matching how this model already
// treated flexible analyzer output before this v2 analyzer existed.
const atsReportSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalFileName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    sizeBytes: { type: Number, default: 0 },
    jobTitle: { type: String, default: '' },
    jobDescriptionText: { type: String, required: true },
    resumeText: { type: String, required: true },

    atsScore: { type: Number, required: true },
    scoreLabel: { type: String, default: '' },
    scoreExplanation: { type: String, default: '' },
    categoryScores: { type: Schema.Types.Mixed, default: () => ({}) },
    weights: { type: Schema.Types.Mixed, default: () => ({}) },

    resumeData: { type: Schema.Types.Mixed, default: () => ({}) },
    jobDescriptionData: { type: Schema.Types.Mixed, default: () => ({}) },

    requiredSkills: { type: Schema.Types.Mixed, default: () => ({}) },
    preferredSkills: { type: Schema.Types.Mixed, default: () => ({}) },

    experienceMatch: { type: Schema.Types.Mixed, default: () => ({}) },
    responsibilityMatch: { type: Schema.Types.Mixed, default: () => ({}) },
    formatAnalysis: { type: Schema.Types.Mixed, default: () => ({}) },
    missingSections: { type: [String], default: [] },
    achievementQuality: { type: Schema.Types.Mixed, default: () => ({}) },
    weakVerbsFound: { type: [String], default: [] },
    redFlags: { type: [Schema.Types.Mixed], default: [] },
    recommendations: { type: [Schema.Types.Mixed], default: [] },
    fixTheseFirst: { type: [Schema.Types.Mixed], default: [] },
    potentialImprovement: { type: Schema.Types.Mixed, default: () => ({}) },
    disclaimer: { type: String, default: '' },
  },
  { timestamps: true }
);

atsReportSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.models.AtsReport || mongoose.model('AtsReport', atsReportSchema);
