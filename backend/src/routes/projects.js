const express = require("express");
const { z } = require("zod");
const FreelanceProject = require("../models/FreelanceProject");
const Bid = require("../models/Bid");
const User = require("../models/User");
const { requireAuth, optionalAuth, requireRole } = require("../middleware/auth");
const { matchPercentFor } = require("../utils/skillGap");

const router = express.Router();

router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const status = String(req.query.status || "open").trim();
    const filter = {};
    if (status) filter.status = status;
    if (q) filter.$text = { $search: q };

    let items = await FreelanceProject.find(filter).sort({ createdAt: -1 }).lean();

    if (req.user && ["student", "freelancer"].includes(req.user.role)) {
      const me = await User.findById(req.user.id).select("studentProfile.skills").lean();
      const mySkills = new Set((me?.studentProfile?.skills || []).map((s) => String(s).toLowerCase()));
      items = items.map((p) => ({ ...p, matchPercent: matchPercentFor(p.skills, mySkills) }));
    }

    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/mine", requireAuth, requireRole(["company"]), async (req, res, next) => {
  try {
    const items = await FreelanceProject.find({ companyId: req.user.id }).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const createSchema = z.object({
  title: z.string().min(2).max(120),
  clientName: z.string().min(2).max(120),
  budget: z.string().max(80).optional().or(z.literal("")),
  timeline: z.string().max(80).optional().or(z.literal("")),
  skills: z.array(z.string().min(1).max(40)).max(30).optional(),
  description: z.string().min(10).max(5000),
});

router.post("/", requireAuth, requireRole(["company"]), async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const doc = await FreelanceProject.create({
      companyId: req.user.id,
      title: parsed.data.title,
      clientName: parsed.data.clientName,
      budget: parsed.data.budget || "",
      timeline: parsed.data.timeline || "",
      skills: parsed.data.skills || [],
      description: parsed.data.description,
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
    const item = await FreelanceProject.findById(req.params.id);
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
    const item = await FreelanceProject.findById(req.params.id);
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

const bidSchema = z.object({
  amount: z.number().min(0),
  message: z.string().min(10).max(2000),
});

router.post("/:id/bid", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const parsed = bidSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const project = await FreelanceProject.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });
    const bid = await Bid.create({
      projectId: project._id,
      studentId: req.user.id,
      amount: parsed.data.amount,
      message: parsed.data.message,
    });
    res.status(201).json({ bid });
  } catch (e) {
    if (e && e.code === 11000) return res.status(409).json({ error: "ALREADY_BID" });
    next(e);
  }
});

router.get("/:id/bids", requireAuth, requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const project = await FreelanceProject.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });
    if (req.user.role !== "admin" && String(project.companyId) !== req.user.id) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }

    const bids = await Bid.find({ projectId: project._id })
      .sort({ createdAt: -1 })
      .populate("studentId", "name email studentProfile")
      .lean();

    res.json({ bids });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

