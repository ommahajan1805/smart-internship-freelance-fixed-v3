const mongoose = require('mongoose');
const { Schema } = mongoose;

const educationEntrySchema = new Schema(
  {
    school: { type: String, required: true },
    degree: { type: String, default: '' },
    fieldOfStudy: { type: String, default: '' },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    description: { type: String, default: '' },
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
    description: { type: String, default: '' },
  },
  { timestamps: false }
);

const projectEntrySchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    link: { type: String, default: '' },
    skills: { type: [String], default: [] },
  },
  { timestamps: false }
);

const certificationEntrySchema = new Schema(
  {
    name: { type: String, required: true },
    issuer: { type: String, default: '' },
    issueDate: { type: String, default: '' },
    credentialUrl: { type: String, default: '' },
  },
  { timestamps: false }
);

// Shared by student and freelancer roles.
const studentProfileSchema = new Schema(
  {
    headline: { type: String, default: '' },
    about: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    phone: { type: String, default: '' },
    skills: { type: [String], default: [] },
    location: { type: String, default: '' },
    portfolio: { type: String, default: '' },
    website: { type: String, default: '' },
    github: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    workMode: { type: String, enum: ['remote', 'onsite', 'hybrid', 'any'], default: 'any' },
    expectedCompensation: { type: String, default: '' },
    hourlyRate: { type: Number, default: null },
    pricingType: { type: String, enum: ['hourly', 'fixed', 'both', ''], default: '' },
    languages: { type: [String], default: [] },
    availability: { type: String, default: '' },
    preferredRoles: { type: [String], default: [] },
    preferredLocations: { type: [String], default: [] },
    preferredProjectTypes: { type: [String], default: [] },
    // Whether recruiters can find this person in Talent Search. Defaults to
    // true so the feature is useful out of the box, but the candidate can
    // opt out in Settings — Talent Search must only ever return profiles
    // that haven't opted out.
    discoverable: { type: Boolean, default: true },
    education: { type: [educationEntrySchema], default: [] },
    experience: { type: [experienceEntrySchema], default: [] },
    projects: { type: [projectEntrySchema], default: [] },
    certifications: { type: [certificationEntrySchema], default: [] },
  },
  { _id: false }
);

const companyProfileSchema = new Schema(
  {
    companyName: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    website: { type: String, default: '' },
    industry: { type: String, default: '' },
    companySize: { type: String, default: '' },
    location: { type: String, default: '' },
    about: { type: String, default: '' },
    benefits: { type: [String], default: [] },
    culture: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    twitter: { type: String, default: '' },
  },
  { _id: false }
);

const freelancerStatsSchema = new Schema(
  {
    completedProjects: { type: Number, default: 0 },
    avgRating: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    role: { type: String, enum: ['student', 'freelancer', 'company', 'admin'], required: true },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    studentProfile: { type: studentProfileSchema, default: () => ({}) },
    companyProfile: { type: companyProfileSchema, default: () => ({}) },
    companyVerified: { type: Boolean, default: false },
    freelancerStats: { type: freelancerStatsSchema, default: () => ({}) },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
