const express = require("express");
const { z } = require("zod");
const Bookmark = require("../models/Bookmark");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer"]));

router.get("/", async (req, res, next) => {
  try {
    const items = await Bookmark.find({ studentId: req.user.id }).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const upsertSchema = z.object({
  kind: z.enum(["internship", "project"]),
  itemId: z.string().min(1),
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = upsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { kind, itemId } = parsed.data;
    const doc = await Bookmark.create({ studentId: req.user.id, kind, itemId });
    res.status(201).json({ item: doc });
  } catch (e) {
    if (e && e.code === 11000) return res.status(200).json({ ok: true });
    next(e);
  }
});

router.delete("/", async (req, res, next) => {
  try {
    const parsed = upsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { kind, itemId } = parsed.data;
    await Bookmark.deleteOne({ studentId: req.user.id, kind, itemId });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

