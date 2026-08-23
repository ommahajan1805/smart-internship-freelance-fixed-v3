const mongoose = require('mongoose');
const { Schema } = mongoose;

const matchResultSchema = new Schema(
  {
    matched: { type: [String], default: [] },
    missing: { type: [String], default: [] },
    matchPercent: { type: Number, default: 0 },
  },
  { _id: false }
);

const suggestionSchema = new Schema(
  {
    type: { type: String, required: true },
    category: { type: String, default: '' },
    severity: { type: String, default: '' },
    message: { type: String, required: true },
    before: { type: String, default: '' },
    after: { type: String, default: '' },
  },
  { _id: false }
);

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
    // Six named category scores (keyword/skills/experience/structure/
    // achievement/readability) — shape is owned by utils/atsAnalyze.js, kept
    // as Mixed here rather than duplicated as a rigid sub-schema.
    categories: { type: Schema.Types.Mixed, default: () => ({}) },
    keywordMatch: { type: matchResultSchema, default: () => ({}) },
    skillsMatch: { type: matchResultSchema, default: () => ({}) },
    experienceMatch: {
      resumeYearsFound: { type: Number, default: null },
      jdYearsRequired: { type: Number, default: null },
      note: { type: String, default: '' },
    },
    titleAlignment: { type: Schema.Types.Mixed, default: () => ({}) },
    achievementQuality: { type: Schema.Types.Mixed, default: () => ({}) },
    sectionsDetected: { type: [String], default: [] },
    formattingWarnings: { type: [String], default: [] },
    suggestions: { type: [suggestionSchema], default: [] },
    fixTheseFirst: { type: [suggestionSchema], default: [] },
  },
  { timestamps: true }
);

atsReportSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.models.AtsReport || mongoose.model('AtsReport', atsReportSchema);
