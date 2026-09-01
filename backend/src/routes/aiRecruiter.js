const express = require("express");
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const User = require("../models/User");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const RecruiterChatMessage = require("../models/RecruiterChatMessage");
const { requireAuth, requireRole } = require("../middleware/auth");
const { complete, chat } = require("../services/aiProvider");
const { matchPercentFor } = require("../utils/skillGap");

const router = express.Router();

router.use(requireAuth, requireRole(["company"]));

const aiRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { error: "AI_RATE_LIMITED", message: "You've hit the hourly limit for AI features. Try again later." },
});
router.use(aiRateLimit);

const RECRUITER_SAFETY_RULES = [
  "Only reference facts explicitly provided to you.",
  "Never write discriminatory or legally prohibited hiring criteria — no requirements about age, gender, marital status, religion, national origin, disability, or similar protected characteristics. Keep every requirement job-related and skill-based.",
  "You assist the recruiter — you never make or announce a final hiring decision.",
  "Keep responses concise and actionable.",
].join(" ");

// ---- AI Job Description Builder ----

const jdSchema = z.object({
  prompt: z.string().min(3).max(1000),
  kind: z.enum(["internship", "project"]).optional(),
});

router.post("/job-description", async (req, res, next) => {
  try {
    const parsed = jdSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const system = `You write job/internship/freelance-project postings for a hiring platform. ${RECRUITER_SAFETY_RULES} Respond with ONLY a JSON object, no markdown fences, shaped exactly like {"title":"...","description":"...","responsibilities":["..."],"requiredSkills":["..."],"preferredSkills":["..."],"interviewQuestions":["..."],"screeningQuestions":["..."]}. description should be 3-5 sentences. responsibilities/requiredSkills/preferredSkills should have 3-6 items each. interviewQuestions and screeningQuestions should have 3-5 items each, all strictly job-related and skill-based.`;
    const prompt = `Recruiter's request: "${parsed.data.prompt}"${parsed.data.kind ? `\nPosting type: ${parsed.data.kind}` : ""}\n\nGenerate the posting now.`;

    const raw = await complete({ system, prompt, maxTokens: 1200 });
    let parsedJson;
    try {
      parsedJson = JSON.parse(raw.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim());
    } catch {
      return res.status(502).json({ error: "AI_PARSE_ERROR", message: "Couldn't parse the generated posting. Try again." });
    }
    res.json({ result: parsedJson });
  } catch (e) {
    next(e);
  }
});

// ---- AI candidate-match explanation (assist, not a hiring decision) ----

const explainSchema = z.object({
  candidateId: z.string().min(1),
  kind: z.enum(["internship", "project"]),
  opportunityId: z.string().min(1),
});

router.post("/explain-match", async (req, res, next) => {
  try {
    const parsed = explainSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const [candidate, opportunity] = await Promise.all([
      User.findById(parsed.data.candidateId).lean(),
      parsed.data.kind === "internship"
        ? Internship.findById(parsed.data.opportunityId).lean()
        : FreelanceProject.findById(parsed.data.opportunityId).lean(),
    ]);
    if (!candidate || !opportunity) return res.status(404).json({ error: "NOT_FOUND" });

    const mySkills = new Set((candidate.studentProfile?.skills || []).map((s) => String(s).toLowerCase()));
    const matchPercent = matchPercentFor(opportunity.skills, mySkills);

    const system = `You help a recruiter understand why a candidate does or doesn't fit an opportunity. ${RECRUITER_SAFETY_RULES} Base your answer only on the candidate's real listed skills/experience and the opportunity's real requirements — never invent anything. 3-4 sentences. You are assisting, not deciding.`;
    const prompt = `Opportunity: ${opportunity.title}\nRequired skills: ${(opportunity.skills || []).join(", ")}\nDescription: ${opportunity.description}\n\nCandidate: ${candidate.name}\nSkills: ${(candidate.studentProfile?.skills || []).join(", ")}\nExperience: ${(candidate.studentProfile?.experience || []).map((e) => `${e.title} at ${e.company}`).join("; ") || "none listed"}\nMatch score: ${matchPercent ?? "unknown"}%\n\nExplain the fit.`;

    const explanation = await complete({ system, prompt, maxTokens: 400 });
    res.json({ explanation: explanation.trim(), matchPercent });
  } catch (e) {
    next(e);
  }
});

// ---- AI Recruiter Assistant (persisted chat) ----

router.get("/chat", async (req, res, next) => {
  try {
    const items = await RecruiterChatMessage.find({ userId: req.user.id }).sort({ createdAt: 1 }).limit(200).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const chatSchema = z.object({ message: z.string().min(1).max(4000) });

router.post("/chat", async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const user = await User.findById(req.user.id).lean();
    const history = await RecruiterChatMessage.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20).lean();
    history.reverse();

    const messages = [
      ...history.map((m) => ({ role: m.role, content: m.text })),
      { role: "user", content: parsed.data.message },
    ];

    const system = `You are an AI hiring assistant for a recruiter on a talent platform. You help with writing job descriptions, candidate search strategy, explaining candidate-job matches, interview and screening questions, candidate communication, opportunity optimization, and understanding hiring analytics. ${RECRUITER_SAFETY_RULES}\n\nThis recruiter's company: ${user?.companyProfile?.companyName || "(not set)"}${user?.companyProfile?.industry ? `, industry: ${user.companyProfile.industry}` : ""}.`;
    const reply = await chat({ system, messages, maxTokens: 1200 });

    const userMsg = await RecruiterChatMessage.create({ userId: req.user.id, role: "user", text: parsed.data.message });
    const assistantMsg = await RecruiterChatMessage.create({ userId: req.user.id, role: "assistant", text: reply });

    res.status(201).json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
