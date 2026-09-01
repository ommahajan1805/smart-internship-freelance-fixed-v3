const express = require("express");
const multer = require("multer");
const { z } = require("zod");
const AtsReport = require("../models/AtsReport");
const Resume = require("../models/Resume");
const { requireAuth, requireRole } = require("../middleware/auth");
const { extractResumeText } = require("../utils/extractResumeText");
const { analyzeResumeAgainstJob } = require("../ats");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer"]));

const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter(req, file, cb) {
    const name = file.originalname.toLowerCase();
    if (ALLOWED_MIME.has(file.mimetype) || name.endsWith(".docx") || name.endsWith(".txt")) {
      return cb(null, true);
    }
    cb(new Error("UNSUPPORTED_FILE_TYPE"));
  },
});

router.get("/reports", async (req, res, next) => {
  try {
    const items = await AtsReport.find({ studentId: req.user.id })
      .select("jobTitle originalFileName atsScore createdAt")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/reports/:id", async (req, res, next) => {
  try {
    const report = await AtsReport.findById(req.params.id).lean();
    if (!report) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(report.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    res.json({ report });
  } catch (e) {
    next(e);
  }
});

router.delete("/reports/:id", async (req, res, next) => {
  try {
    const report = await AtsReport.findById(req.params.id);
    if (!report) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(report.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });
    await report.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

const analyzeSchema = z.object({
  jobDescription: z.string().min(20).max(10000),
  jobTitle: z.string().max(160).optional().or(z.literal("")),
});

router.post("/analyze", (req, res, next) => {
  upload.single("resume")(req, res, (err) => {
    if (err) {
      if (err.message === "UNSUPPORTED_FILE_TYPE") {
        return res.status(400).json({ error: "UNSUPPORTED_FILE_TYPE", message: "Upload a PDF, DOCX, or TXT resume." });
      }
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "FILE_TOO_LARGE", message: "Resume file must be 5MB or smaller." });
      }
      return next(err);
    }
    next();
  });
}, async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "Attach a resume file." });
    }
    const parsed = analyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    let resumeText;
    try {
      resumeText = await extractResumeText(req.file);
    } catch {
      return res.status(400).json({
        error: "UNREADABLE_FILE",
        message: "Couldn't read this file — it may be corrupted, password-protected, or not a valid PDF/DOCX/TXT.",
      });
    }
    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({
        error: "NO_TEXT_EXTRACTED",
        message: "Couldn't extract any text from this file — it may be a scanned image. Try a text-based PDF or DOCX.",
      });
    }

    const analysis = analyzeResumeAgainstJob({
      resumeText,
      jobDescriptionText: parsed.data.jobDescription,
      jobTitle: parsed.data.jobTitle || "",
      fileSizeBytes: req.file.size,
    });

    const report = await AtsReport.create({
      studentId: req.user.id,
      originalFileName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      jobTitle: parsed.data.jobTitle || "",
      jobDescriptionText: parsed.data.jobDescription,
      resumeText,
      ...analysis,
    });

    res.status(201).json({ report });
  } catch (e) {
    next(e);
  }
});

const applySchema = z.object({
  resumeId: z.string().min(1),
  addSkills: z.array(z.string().min(1).max(40)).max(30).optional(),
});

// Pushes selected missing skills from an ATS report into a chosen resume.
// Requires the caller to select which skills to add (defaults to the full
// missing list only if none are specified) — the user is always in the loop
// deciding which suggestions actually apply to them.
router.post("/reports/:id/apply", async (req, res, next) => {
  try {
    const parsed = applySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const report = await AtsReport.findById(req.params.id).lean();
    if (!report) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(report.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    const resume = await Resume.findById(parsed.data.resumeId);
    if (!resume) return res.status(404).json({ error: "RESUME_NOT_FOUND" });
    if (String(resume.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    const missingSkillLabels = [
      ...(report.requiredSkills?.matches || []),
      ...(report.preferredSkills?.matches || []),
    ]
      .filter((m) => m.status === "missing")
      .map((m) => m.label);
    const requested = parsed.data.addSkills?.length ? parsed.data.addSkills : missingSkillLabels;
    const existing = new Set((resume.skills || []).map((s) => s.toLowerCase()));
    for (const skill of requested) {
      if (!existing.has(skill.toLowerCase())) {
        resume.skills.push(skill);
        existing.add(skill.toLowerCase());
      }
    }

    await resume.save();
    res.json({ resume });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
