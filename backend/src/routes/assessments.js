const express = require("express");
const { z } = require("zod");
const { requireAuth, requireRole } = require("../middleware/auth");
const AssessmentTest = require("../models/AssessmentTest");
const AssessmentAttempt = require("../models/AssessmentAttempt");

const router = express.Router();

router.get("/tests", requireAuth, async (req, res, next) => {
  try {
    const items = await AssessmentTest.find({ active: true }).select("title category difficulty createdAt").lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/tests/:id", requireAuth, async (req, res, next) => {
  try {
    const test = await AssessmentTest.findById(req.params.id).lean();
    if (!test) return res.status(404).json({ error: "NOT_FOUND" });
    // Do not send correct answers to client
    const sanitized = {
      _id: test._id,
      title: test.title,
      category: test.category,
      difficulty: test.difficulty,
      questions: test.questions.map((q) => ({ prompt: q.prompt, options: q.options })),
    };
    res.json({ test: sanitized });
  } catch (e) {
    next(e);
  }
});

const submitSchema = z.object({
  answers: z.array(z.number().int().min(0)).min(1),
});

router.post("/tests/:id/submit", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const test = await AssessmentTest.findById(req.params.id).lean();
    if (!test) return res.status(404).json({ error: "NOT_FOUND" });

    const maxScore = test.questions.length;
    const answers = parsed.data.answers.slice(0, maxScore);
    let score = 0;
    for (let i = 0; i < test.questions.length; i += 1) {
      if (answers[i] === test.questions[i].correctIndex) score += 1;
    }
    const percentage = Math.round((score / Math.max(1, maxScore)) * 100);

    const attempt = await AssessmentAttempt.create({
      studentId: req.user.id,
      testId: test._id,
      answers,
      score,
      maxScore,
      percentage,
    });

    res.status(201).json({ attempt });
  } catch (e) {
    next(e);
  }
});

router.get("/attempts/mine", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const items = await AssessmentAttempt.find({ studentId: req.user.id })
      .sort({ createdAt: -1 })
      .populate("testId", "title category difficulty")
      .lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

