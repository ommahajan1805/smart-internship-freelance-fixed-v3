const express = require("express");
const { z } = require("zod");
const FreelanceProject = require("../models/FreelanceProject");
const Bid = require("../models/Bid");
const Contract = require("../models/Contract");
const PortfolioProject = require("../models/PortfolioProject");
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

// A freelancer's own proposals across every project, with the project's
// details attached — the data source for the "My Proposals" page.
router.get("/bids/mine", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const bids = await Bid.find({ studentId: req.user.id }).sort({ createdAt: -1 }).lean();
    const projectIds = Array.from(new Set(bids.map((b) => String(b.projectId))));
    const projects = await FreelanceProject.find({ _id: { $in: projectIds } }).lean();
    const projectById = new Map(projects.map((p) => [String(p._id), p]));
    const items = bids.map((b) => ({ ...b, project: projectById.get(String(b.projectId)) || null }));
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
  status: z.enum(["draft", "open", "paused", "closed"]).optional(),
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
      status: parsed.data.status || "open",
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
  timeline: z.string().max(120).optional().or(z.literal("")),
  portfolioProjectIds: z.array(z.string()).max(6).optional(),
  aiGenerated: z.boolean().optional(),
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
      timeline: parsed.data.timeline || "",
      portfolioProjectIds: parsed.data.portfolioProjectIds || [],
      aiGenerated: Boolean(parsed.data.aiGenerated),
      status: "submitted",
    });
    res.status(201).json({ bid });
  } catch (e) {
    if (e && e.code === 11000) return res.status(409).json({ error: "ALREADY_BID" });
    next(e);
  }
});

// A transparent match breakdown for one project vs. the requesting
// freelancer/student's profile and portfolio — reuses the same matchPercentFor
// scoring already shown on listing cards, but with the matched/missing skill
// lists and relevant portfolio projects spelled out.
router.get("/:id/match", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const project = await FreelanceProject.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });

    const me = await User.findById(req.user.id).select("studentProfile.skills").lean();
    const mySkillsList = (me?.studentProfile?.skills || []).map((s) => String(s).trim()).filter(Boolean);
    const mySkillsLower = new Set(mySkillsList.map((s) => s.toLowerCase()));

    const required = Array.from(new Set((project.skills || []).map((s) => String(s).trim()).filter(Boolean)));
    const matched = required.filter((s) => mySkillsLower.has(s.toLowerCase()));
    const missing = required.filter((s) => !mySkillsLower.has(s.toLowerCase()));
    const matchPercent = matchPercentFor(project.skills, mySkillsLower);

    const portfolioItems = await PortfolioProject.find({ ownerId: req.user.id }).lean();
    const relevantPortfolio = portfolioItems
      .map((p) => {
        const techLower = new Set((p.technologies || []).map((t) => String(t).toLowerCase()));
        const overlap = required.filter((s) => techLower.has(s.toLowerCase()));
        return { id: String(p._id), title: p.title, overlapCount: overlap.length, overlap };
      })
      .filter((p) => p.overlapCount > 0)
      .sort((a, b) => b.overlapCount - a.overlapCount)
      .slice(0, 3);

    const recommendedAction = relevantPortfolio.length
      ? `Highlight your "${relevantPortfolio[0].title}" project in your proposal — it uses ${relevantPortfolio[0].overlap.join(", ")}.`
      : missing.length
      ? `Address the ${missing[0]} gap directly in your proposal, or lead with your closest transferable experience.`
      : "Your skills line up well — lead your proposal with a specific, relevant outcome.";

    res.json({
      matchPercent,
      matched,
      missing,
      relevantPortfolio,
      recommendedAction,
    });
  } catch (e) {
    next(e);
  }
});

const freelancerBidUpdateSchema = z.object({
  message: z.string().min(10).max(2000).optional(),
  amount: z.number().min(0).optional(),
  timeline: z.string().max(120).optional().or(z.literal("")),
  withdraw: z.boolean().optional(),
});

// Freelancer edits their own proposal content (only while it hasn't been
// decided on yet) or withdraws it (allowed at any stage before a decision).
router.patch("/bids/:bidId", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const bid = await Bid.findById(req.params.bidId);
    if (!bid) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(bid.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    const parsed = freelancerBidUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const decided = ["accepted", "rejected", "withdrawn"].includes(bid.status);

    if (parsed.data.withdraw) {
      if (decided) return res.status(409).json({ error: "ALREADY_DECIDED" });
      bid.status = "withdrawn";
    } else {
      if (decided) return res.status(409).json({ error: "ALREADY_DECIDED", message: "This proposal has already been decided and can no longer be edited." });
      if (parsed.data.message !== undefined) bid.message = parsed.data.message;
      if (parsed.data.amount !== undefined) bid.amount = parsed.data.amount;
      if (parsed.data.timeline !== undefined) bid.timeline = parsed.data.timeline;
    }
    await bid.save();
    res.json({ bid });
  } catch (e) {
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

    const withMatch = bids.map((b) => {
      const theirSkills = new Set((b.studentId?.studentProfile?.skills || []).map((s) => String(s).toLowerCase()));
      return { ...b, matchPercent: matchPercentFor(project.skills, theirSkills) };
    });

    res.json({ bids: withMatch });
  } catch (e) {
    next(e);
  }
});

const bidStatusSchema = z.object({
  status: z.enum(["viewed", "shortlisted", "interview", "accepted", "rejected"]),
});

// Company reviews a proposal. Setting status to "accepted" creates the
// Contract (idempotent: Contract.bidId is unique, so re-accepting is a no-op).
router.patch("/:id/bids/:bidId/status", requireAuth, requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const parsed = bidStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const project = await FreelanceProject.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });
    if (req.user.role !== "admin" && String(project.companyId) !== req.user.id) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    const bid = await Bid.findOne({ _id: req.params.bidId, projectId: project._id });
    if (!bid) return res.status(404).json({ error: "NOT_FOUND" });

    bid.status = parsed.data.status;
    if (parsed.data.status === "viewed" && !bid.viewedAt) bid.viewedAt = new Date();
    await bid.save();

    let contract = null;
    if (parsed.data.status === "accepted") {
      try {
        contract = await Contract.create({
          bidId: bid._id,
          projectId: project._id,
          freelancerId: bid.studentId,
          clientId: project.companyId,
          budget: bid.amount,
          timeline: bid.timeline || project.timeline || "",
          scope: project.description,
          status: "pending",
        });
      } catch (e) {
        if (e && e.code === 11000) {
          contract = await Contract.findOne({ bidId: bid._id }).lean();
        } else {
          throw e;
        }
      }
    }

    res.json({ bid, contract });
  } catch (e) {
    next(e);
  }
});

const bidNotesSchema = z.object({
  recruiterNotes: z.string().max(2000).optional(),
  recruiterRating: z.number().min(0).max(5).nullable().optional(),
});

router.patch("/:id/bids/:bidId/notes", requireAuth, requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const parsed = bidNotesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const project = await FreelanceProject.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });
    if (req.user.role !== "admin" && String(project.companyId) !== req.user.id) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    const bid = await Bid.findOne({ _id: req.params.bidId, projectId: project._id });
    if (!bid) return res.status(404).json({ error: "NOT_FOUND" });
    if (parsed.data.recruiterNotes !== undefined) bid.recruiterNotes = parsed.data.recruiterNotes;
    if (parsed.data.recruiterRating !== undefined) bid.recruiterRating = parsed.data.recruiterRating;
    await bid.save();
    res.json({ bid });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

