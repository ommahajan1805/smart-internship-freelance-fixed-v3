const express = require("express");
const { z } = require("zod");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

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
  avatarUrl: z.string().url().max(500).optional().or(z.literal("")),
  phone: z.string().max(40).optional().or(z.literal("")),
  skills: z.array(z.string().min(1).max(40)).max(50).optional(),
  location: z.string().max(120).optional().or(z.literal("")),
  portfolio: z.string().url().max(300).optional().or(z.literal("")),
  github: z.string().url().max(300).optional().or(z.literal("")),
  linkedin: z.string().url().max(300).optional().or(z.literal("")),
  workMode: z.enum(["remote", "onsite", "hybrid", "any"]).optional(),
  expectedCompensation: z.string().max(80).optional().or(z.literal("")),
  availability: z.string().max(120).optional().or(z.literal("")),
  preferredRoles: z.array(z.string().min(1).max(80)).max(20).optional(),
  preferredLocations: z.array(z.string().min(1).max(80)).max(20).optional(),
  education: z.array(educationSchema).max(20).optional(),
  experience: z.array(experienceSchema).max(20).optional(),
  projects: z.array(projectSchema).max(20).optional(),
  certifications: z.array(certificationSchema).max(20).optional(),
});

const companyProfileSchema = z.object({
  companyName: z.string().min(1).max(160).optional(),
  website: z.string().url().max(300).optional().or(z.literal("")),
  industry: z.string().max(120).optional().or(z.literal("")),
  location: z.string().max(120).optional().or(z.literal("")),
  about: z.string().max(2000).optional().or(z.literal("")),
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

module.exports = router;
