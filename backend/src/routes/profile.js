const express = require("express");
const { z } = require("zod");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Public company profile — no auth required. Only exposes what the
// recruiter chose to fill in on their company profile, never account/user
// internals or any candidate-facing data.
router.get("/company/:userId", async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select("role companyProfile").lean();
    if (!user || user.role !== "company") return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ companyProfile: user.companyProfile });
  } catch (e) {
    next(e);
  }
});

router.use(requireAuth);

const educationSchema = z.object({
  school: z.string().min(1).max(160),
  degree: z.string().max(120).optional().or(z.literal("")),
  fieldOfStudy: z.string().max(120).optional().or(z.literal("")),
  startDate: z.string().max(40).optional().or(z.literal("")),
  endDate: z.string().max(40).optional().or(z.literal("")),
  description: z.string().max(1000).optional().or(z.literal("")),
});

const experienceSchema = z.object({
  company: z.string().min(1).max(160),
  title: z.string().min(1).max(160),
  startDate: z.string().max(40).optional().or(z.literal("")),
  endDate: z.string().max(40).optional().or(z.literal("")),
  current: z.boolean().optional(),
  description: z.string().max(1000).optional().or(z.literal("")),
});

const projectSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(1000).optional().or(z.literal("")),
  link: z.string().url().max(300).optional().or(z.literal("")),
  skills: z.array(z.string().min(1).max(40)).max(30).optional(),
});

const certificationSchema = z.object({
  name: z.string().min(1).max(160),
  issuer: z.string().max(160).optional().or(z.literal("")),
  issueDate: z.string().max(40).optional().or(z.literal("")),
  credentialUrl: z.string().url().max(300).optional().or(z.literal("")),
});

const studentProfileSchema = z.object({
  headline: z.string().max(160).optional().or(z.literal("")),
  about: z.string().max(3000).optional().or(z.literal("")),
  avatarUrl: z.string().url().max(500).optional().or(z.literal("")),
  phone: z.string().max(40).optional().or(z.literal("")),
  skills: z.array(z.string().min(1).max(40)).max(50).optional(),
  location: z.string().max(120).optional().or(z.literal("")),
  portfolio: z.string().url().max(300).optional().or(z.literal("")),
  website: z.string().url().max(300).optional().or(z.literal("")),
  github: z.string().url().max(300).optional().or(z.literal("")),
  linkedin: z.string().url().max(300).optional().or(z.literal("")),
  workMode: z.enum(["remote", "onsite", "hybrid", "any"]).optional(),
  expectedCompensation: z.string().max(80).optional().or(z.literal("")),
  hourlyRate: z.number().min(0).max(100000).nullable().optional(),
  pricingType: z.enum(["hourly", "fixed", "both", ""]).optional(),
  languages: z.array(z.string().min(1).max(60)).max(20).optional(),
  availability: z.string().max(120).optional().or(z.literal("")),
  preferredRoles: z.array(z.string().min(1).max(80)).max(20).optional(),
  preferredLocations: z.array(z.string().min(1).max(80)).max(20).optional(),
  preferredProjectTypes: z.array(z.string().min(1).max(80)).max(20).optional(),
  discoverable: z.boolean().optional(),
  education: z.array(educationSchema).max(20).optional(),
  experience: z.array(experienceSchema).max(20).optional(),
  projects: z.array(projectSchema).max(20).optional(),
  certifications: z.array(certificationSchema).max(20).optional(),
});

const companyProfileSchema = z.object({
  companyName: z.string().min(1).max(160).optional(),
  logoUrl: z.string().url().max(500).optional().or(z.literal("")),
  website: z.string().url().max(300).optional().or(z.literal("")),
  industry: z.string().max(120).optional().or(z.literal("")),
  companySize: z.string().max(60).optional().or(z.literal("")),
  location: z.string().max(120).optional().or(z.literal("")),
  about: z.string().max(2000).optional().or(z.literal("")),
  benefits: z.array(z.string().min(1).max(120)).max(20).optional(),
  culture: z.string().max(2000).optional().or(z.literal("")),
  linkedin: z.string().url().max(300).optional().or(z.literal("")),
  twitter: z.string().url().max(300).optional().or(z.literal("")),
});

router.get("/", async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({
      role: user.role,
      name: user.name,
      email: user.email,
      studentProfile: user.studentProfile,
      companyProfile: user.companyProfile,
    });
  } catch (e) {
    next(e);
  }
});

router.patch("/", async (req, res, next) => {
  try {
    if (req.user.role === "student" || req.user.role === "freelancer") {
      const parsed = studentProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
      }
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ error: "NOT_FOUND" });
      user.studentProfile = { ...user.studentProfile.toObject(), ...parsed.data };
      await user.save();
      return res.json({ studentProfile: user.studentProfile });
    }

    if (req.user.role === "company") {
      const parsed = companyProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
      }
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ error: "NOT_FOUND" });
      user.companyProfile = { ...user.companyProfile.toObject(), ...parsed.data };
      await user.save();
      return res.json({ companyProfile: user.companyProfile });
    }

    return res.status(403).json({ error: "FORBIDDEN" });
  } catch (e) {
    next(e);
  }
});

// Candidate <-> Freelancer role switch. Both roles already share the exact
// same studentProfile shape, so this is a pure role-flag change — no data
// migration needed, and every existing field carries over untouched.
// Deliberately excludes company/admin: those have a different profile shape
// and represent a different account type, not a "primary experience" toggle.
router.post("/switch-role", async (req, res, next) => {
  try {
    if (!["student", "freelancer"].includes(req.user.role)) {
      return res.status(403).json({ error: "FORBIDDEN", message: "Only candidate/freelancer accounts can switch." });
    }
    const target = req.user.role === "student" ? "freelancer" : "student";
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "NOT_FOUND" });
    user.role = target;
    await user.save();
    res.json({
      user: {
        id: String(user._id),
        role: user.role,
        name: user.name,
        email: user.email,
        studentProfile: user.studentProfile,
        companyProfile: user.companyProfile,
      },
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
