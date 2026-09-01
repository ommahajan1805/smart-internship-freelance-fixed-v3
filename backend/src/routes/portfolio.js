const express = require("express");
const { z } = require("zod");
const PortfolioProject = require("../models/PortfolioProject");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

const projectSchema = z.object({
  title: z.string().min(1).max(160),
  category: z.string().max(80).optional().or(z.literal("")),
  description: z.string().max(2000).optional().or(z.literal("")),
  problem: z.string().max(1000).optional().or(z.literal("")),
  solution: z.string().max(1000).optional().or(z.literal("")),
  role: z.string().max(160).optional().or(z.literal("")),
  results: z.string().max(1000).optional().or(z.literal("")),
  technologies: z.array(z.string().min(1).max(40)).max(30).optional(),
  screenshots: z.array(z.string().url().max(500)).max(10).optional(),
  githubUrl: z.string().url().max(300).optional().or(z.literal("")),
  liveUrl: z.string().url().max(300).optional().or(z.literal("")),
  highlighted: z.boolean().optional(),
});

// Public: anyone can view a user's portfolio (no auth) — supports the
// "shareable public portfolio URL" requirement. Only surfaces portfolio
// project data and basic public profile fields, never contact info,
// resumes, or anything the owner hasn't explicitly put in their portfolio.
router.get("/public/:userId", async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select("name studentProfile role").lean();
    if (!user || !["student", "freelancer"].includes(user.role)) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }
    const items = await PortfolioProject.find({ ownerId: req.params.userId })
      .sort({ highlighted: -1, order: 1, createdAt: -1 })
      .lean();
    res.json({
      user: {
        name: user.name,
        headline: user.studentProfile?.headline || "",
        about: user.studentProfile?.about || "",
        location: user.studentProfile?.location || "",
        skills: user.studentProfile?.skills || [],
        avatarUrl: user.studentProfile?.avatarUrl || "",
        github: user.studentProfile?.github || "",
        linkedin: user.studentProfile?.linkedin || "",
        website: user.studentProfile?.website || "",
      },
      items,
    });
  } catch (e) {
    next(e);
  }
});

router.use(requireAuth, requireRole(["student", "freelancer"]));

router.get("/", async (req, res, next) => {
  try {
    const items = await PortfolioProject.find({ ownerId: req.user.id }).sort({ order: 1, createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const count = await PortfolioProject.countDocuments({ ownerId: req.user.id });
    const item = await PortfolioProject.create({ ...parsed.data, ownerId: req.user.id, order: count });
    res.status(201).json({ item });
  } catch (e) {
    next(e);
  }
});

async function assertOwned(id, userId) {
  const item = await PortfolioProject.findById(id);
  if (!item) return { error: 404 };
  if (String(item.ownerId) !== userId) return { error: 403 };
  return { item };
}

router.patch("/:id", async (req, res, next) => {
  try {
    const { item, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    const parsed = projectSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    Object.assign(item, parsed.data);
    await item.save();
    res.json({ item });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { item, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    await item.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
