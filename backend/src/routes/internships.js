const express = require("express");
const { z } = require("zod");
const Internship = require("../models/Internship");
const Application = require("../models/Application");
const User = require("../models/User");
const { requireAuth, optionalAuth, requireRole } = require("../middleware/auth");
const { matchPercentFor } = require("../utils/skillGap");

const router = express.Router();

router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const mode = String(req.query.mode || "").trim();
    const status = String(req.query.status || "open").trim();
    const category = String(req.query.category || "").trim();

    const filter = {};
    if (status) filter.status = status;
    if (mode) filter.mode = mode;
    if (category) filter.category = category;
    if (q) filter.$text = { $search: q };

    let items = await Internship.find(filter).sort({ createdAt: -1 }).lean();

    if (req.user && ["student", "freelancer"].includes(req.user.role)) {
      const me = await User.findById(req.user.id).select("studentProfile.skills").lean();
      const mySkills = new Set((me?.studentProfile?.skills || []).map((s) => String(s).toLowerCase()));
      items = items.map((it) => ({ ...it, matchPercent: matchPercentFor(it.skills, mySkills) }));
    }

    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/mine", requireAuth, requireRole(["company"]), async (req, res, next) => {
  try {
    const items = await Internship.find({ companyId: req.user.id }).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const createSchema = z.object({
  title: z.string().min(2).max(120),
  companyName: z.string().min(2).max(120),
  location: z.string().max(120).optional().or(z.literal("")),
  mode: z.enum(["Remote", "Onsite", "Hybrid"]).optional(),
  stipend: z.string().max(80).optional().or(z.literal("")),
  duration: z.string().max(80).optional().or(z.literal("")),
  skills: z.array(z.string().min(1).max(40)).max(30).optional(),
  description: z.string().min(10).max(5000),
  category: z.string().max(60).optional().or(z.literal("")),
  deadlineAt: z.string().datetime().optional().or(z.literal("")),
  status: z.enum(["draft", "open", "paused", "closed"]).optional(),
});

router.post("/", requireAuth, requireRole(["company"]), async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const data = parsed.data;
    const doc = await Internship.create({
      companyId: req.user.id,
      title: data.title,
      companyName: data.companyName,
      location: data.location || "",
      mode: data.mode || "Remote",
      stipend: data.stipend || "",
      duration: data.duration || "",
      skills: data.skills || [],
      description: data.description,
      category: data.category || "General",
      deadlineAt: data.deadlineAt ? new Date(data.deadlineAt) : null,
      status: data.status || "open",
    });
    res.status(201).json({ item: doc });
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", requireAuth, requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const parsed = createSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const item = await Internship.findById(req.params.id);
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    if (req.user.role !== "admin" && String(item.companyId) !== req.user.id) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    Object.assign(item, parsed.data);
    await item.save();
    res.json({ item });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", requireAuth, requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const item = await Internship.findById(req.params.id);
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    if (req.user.role !== "admin" && String(item.companyId) !== req.user.id) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    await item.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const applySchema = z.object({
  message: z.string().min(10).max(2000),
  portfolio: z.string().url().max(300).optional().or(z.literal("")),
});

router.post("/:id/apply", requireAuth, requireRole(["student"]), async (req, res, next) => {
  try {
    const parsed = applySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const internship = await Internship.findById(req.params.id).lean();
    if (!internship) return res.status(404).json({ error: "NOT_FOUND" });

    const app = await Application.create({
      internshipId: internship._id,
      studentId: req.user.id,
      message: parsed.data.message,
      portfolio: parsed.data.portfolio || "",
    });
    res.status(201).json({ application: app });
  } catch (e) {
    if (e && e.code === 11000) return res.status(409).json({ error: "ALREADY_APPLIED" });
    next(e);
  }
});

router.get("/:id/applicants", requireAuth, requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const internship = await Internship.findById(req.params.id).lean();
    if (!internship) return res.status(404).json({ error: "NOT_FOUND" });
    if (req.user.role !== "admin" && String(internship.companyId) !== req.user.id) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }

    const applicants = await Application.find({ internshipId: internship._id })
      .sort({ createdAt: -1 })
      .populate("studentId", "name email studentProfile")
      .lean();

    const withMatch = applicants.map((a) => {
      const theirSkills = new Set((a.studentId?.studentProfile?.skills || []).map((s) => String(s).toLowerCase()));
      return { ...a, matchPercent: matchPercentFor(internship.skills, theirSkills) };
    });

    res.json({ applicants: withMatch });
  } catch (e) {
    next(e);
  }
});

const applicantStatusSchema = z.object({
  status: z.enum(["reviewing", "assessment", "shortlisted", "interview", "offer", "hired", "rejected"]),
});

router.patch(
  "/:id/applicants/:appId/status",
  requireAuth,
  requireRole(["company", "admin"]),
  async (req, res, next) => {
    try {
      const parsed = applicantStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
      }
      const internship = await Internship.findById(req.params.id).lean();
      if (!internship) return res.status(404).json({ error: "NOT_FOUND" });
      if (req.user.role !== "admin" && String(internship.companyId) !== req.user.id) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const application = await Application.findOne({ _id: req.params.appId, internshipId: internship._id });
      if (!application) return res.status(404).json({ error: "NOT_FOUND" });
      application.status = parsed.data.status;
      await application.save();
      res.json({ application });
    } catch (e) {
      next(e);
    }
  }
);

const applicantNotesSchema = z.object({
  notes: z.string().max(2000).optional(),
  recruiterRating: z.number().min(0).max(5).nullable().optional(),
});

router.patch(
  "/:id/applicants/:appId/notes",
  requireAuth,
  requireRole(["company", "admin"]),
  async (req, res, next) => {
    try {
      const parsed = applicantNotesSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
      }
      const internship = await Internship.findById(req.params.id).lean();
      if (!internship) return res.status(404).json({ error: "NOT_FOUND" });
      if (req.user.role !== "admin" && String(internship.companyId) !== req.user.id) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const application = await Application.findOne({ _id: req.params.appId, internshipId: internship._id });
      if (!application) return res.status(404).json({ error: "NOT_FOUND" });
      if (parsed.data.notes !== undefined) application.notes = parsed.data.notes;
      if (parsed.data.recruiterRating !== undefined) application.recruiterRating = parsed.data.recruiterRating;
      await application.save();
      res.json({ application });
    } catch (e) {
      next(e);
    }
  }
);

module.exports = router;

