const express = require("express");
const { z } = require("zod");
const Shortlist = require("../models/Shortlist");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["company", "admin"]));

async function withCandidates(shortlist) {
  const ids = shortlist.entries.map((e) => e.candidateId);
  const users = await User.find({ _id: { $in: ids } })
    .select("name email role studentProfile")
    .lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return {
    ...shortlist,
    entries: shortlist.entries.map((e) => ({ ...e, candidate: byId.get(String(e.candidateId)) || null })),
  };
}

router.get("/", async (req, res, next) => {
  try {
    const items = await Shortlist.find({ companyId: req.user.id }).sort({ updatedAt: -1 }).lean();
    const withCounts = items.map((s) => ({ ...s, candidateCount: s.entries.length }));
    res.json({ items: withCounts });
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const shortlist = await Shortlist.findById(req.params.id).lean();
    if (!shortlist) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(shortlist.companyId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    res.json({ item: await withCandidates(shortlist) });
  } catch (e) {
    next(e);
  }
});

const createSchema = z.object({ name: z.string().min(1).max(160) });

router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const item = await Shortlist.create({ companyId: req.user.id, name: parsed.data.name, entries: [] });
    res.status(201).json({ item });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const shortlist = await Shortlist.findById(req.params.id);
    if (!shortlist) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(shortlist.companyId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    await shortlist.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const addEntrySchema = z.object({ candidateId: z.string().min(1) });

router.post("/:id/entries", async (req, res, next) => {
  try {
    const parsed = addEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const shortlist = await Shortlist.findById(req.params.id);
    if (!shortlist) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(shortlist.companyId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    const already = shortlist.entries.some((e) => String(e.candidateId) === parsed.data.candidateId);
    if (!already) {
      shortlist.entries.push({ candidateId: parsed.data.candidateId });
      await shortlist.save();
    }
    res.status(201).json({ item: await withCandidates(shortlist.toObject()) });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id/entries/:candidateId", async (req, res, next) => {
  try {
    const shortlist = await Shortlist.findById(req.params.id);
    if (!shortlist) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(shortlist.companyId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    shortlist.entries = shortlist.entries.filter((e) => String(e.candidateId) !== req.params.candidateId);
    await shortlist.save();
    res.json({ item: await withCandidates(shortlist.toObject()) });
  } catch (e) {
    next(e);
  }
});

const updateEntrySchema = z.object({
  notes: z.string().max(2000).optional(),
  rating: z.number().min(0).max(5).nullable().optional(),
});

router.patch("/:id/entries/:candidateId", async (req, res, next) => {
  try {
    const parsed = updateEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const shortlist = await Shortlist.findById(req.params.id);
    if (!shortlist) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(shortlist.companyId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    const entry = shortlist.entries.find((e) => String(e.candidateId) === req.params.candidateId);
    if (!entry) return res.status(404).json({ error: "NOT_FOUND" });
    if (parsed.data.notes !== undefined) entry.notes = parsed.data.notes;
    if (parsed.data.rating !== undefined) entry.rating = parsed.data.rating;
    await shortlist.save();
    res.json({ item: await withCandidates(shortlist.toObject()) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
