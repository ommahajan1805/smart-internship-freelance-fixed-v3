const mongoose = require('mongoose');
const { Schema } = mongoose;
const { DEFAULT_SECTION_ORDER } = require('../utils/resumeSections');

const contactSchema = new Schema(
  {
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    portfolio: { type: String, default: '' },
    github: { type: String, default: '' },
    linkedin: { type: String, default: '' },
  },
  { _id: false }
);

const educationEntrySchema = new Schema(
  {
    school: { type: String, required: true },
    degree: { type: String, default: '' },
    fieldOfStudy: { type: String, default: '' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
  },
  { timestamps: false }
);

const experienceEntrySchema = new Schema(
  {
    company: { type: String, required: true },
    title: { type: String, required: true },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    current: { type: Boolean, default: false },
    bullets: { type: [String], default: [] },
  },
  { timestamps: false }
);

const projectEntrySchema = new Schema(
  {
    title: { type: String, required: true },
    link: { type: String, default: '' },
    skills: { type: [String], default: [] },
    bullets: { type: [String], default: [] },
  },
  { timestamps: false }
);

const certificationEntrySchema = new Schema(
  {
    name: { type: String, required: true },
    issuer: { type: String, default: '' },
    issueDate: { type: String, default: '' },
  },
  { timestamps: false }
);

const achievementEntrySchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
  },
  { timestamps: false }
);

const languageEntrySchema = new Schema(
  {
    name: { type: String, required: true },
    proficiency: {
      type: String,
      enum: ['basic', 'conversational', 'professional', 'fluent', 'native'],
      default: 'conversational',
    },
  },
  { timestamps: false }
);

const linkEntrySchema = new Schema(
  {
    label: { type: String, required: true },
    url: { type: String, required: true },
  },
  { timestamps: false }
);

const customSectionSchema = new Schema(
  {
    title: { type: String, required: true },
    items: { type: [String], default: [] },
  },
  { timestamps: false }
);

const resumeSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, default: 'Untitled resume' },
    templateId: { type: String, enum: ['modern', 'classic', 'minimal'], default: 'modern' },
    tailoredForJobKind: { type: String, enum: ['internship', 'project', null], default: null },
    tailoredForJobId: { type: Schema.Types.ObjectId, default: null },
    tailoredForJobTitle: { type: String, default: '' },
    contact: { type: contactSchema, default: () => ({}) },
    summary: { type: String, default: '' },
    skills: { type: [String], default: [] },
    education: { type: [educationEntrySchema], default: [] },
    experience: { type: [experienceEntrySchema], default: [] },
    projects: { type: [projectEntrySchema], default: [] },
    certifications: { type: [certificationEntrySchema], default: [] },
    achievements: { type: [achievementEntrySchema], default: [] },
    languages: { type: [languageEntrySchema], default: [] },
    links: { type: [linkEntrySchema], default: [] },
    customSections: { type: [customSectionSchema], default: [] },
    sectionOrder: { type: [String], default: DEFAULT_SECTION_ORDER },
  },
  { timestamps: true }
);

resumeSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
module.exports.DEFAULT_SECTION_ORDER = DEFAULT_SECTION_ORDER;
