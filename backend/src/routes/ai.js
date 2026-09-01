const express = require("express");
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const User = require("../models/User");
const Resume = require("../models/Resume");
const CareerChatMessage = require("../models/CareerChatMessage");
const MockInterviewMessage = require("../models/MockInterviewMessage");
const FreelancerChatMessage = require("../models/FreelancerChatMessage");
const FreelanceProject = require("../models/FreelanceProject");
const PortfolioProject = require("../models/PortfolioProject");
const Bid = require("../models/Bid");
const { requireAuth, requireRole, requirePro } = require("../middleware/auth");
const { complete, chat } = require("../services/aiProvider");
const { formatProfileContext, SAFETY_RULES } = require("../utils/aiContext");
const { computeSkillGap, matchPercentFor } = require("../utils/skillGap");
const { pickOpeningQuestion, pickNextQuestion } = require("../utils/interviewQuestions");
const { COMMON_SKILLS, COMMON_SKILLS_LOWER } = require("../utils/skillsTaxonomy");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer"]), requirePro);

const aiRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { error: "AI_RATE_LIMITED", message: "You've hit the hourly limit for AI features. Try again later." },
});
router.use(aiRateLimit);

const CAREER_SYSTEM = `You are a career coaching assistant embedded in a job/freelance platform for students and early-career freelancers. You help with resume feedback, career questions, job search strategy, and interview prep. ${SAFETY_RULES}`;

// ---- Career chat (persisted, multi-turn) ----

router.get("/career-chat", async (req, res, next) => {
  try {
    const items = await CareerChatMessage.find({ userId: req.user.id }).sort({ createdAt: 1 }).limit(200).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const chatSchema = z.object({ message: z.string().min(1).max(4000) });

router.post("/career-chat", async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const user = await User.findById(req.user.id).lean();
    const history = await CareerChatMessage.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20).lean();
    history.reverse();

    const messages = [
      ...history.map((m) => ({ role: m.role, content: m.text })),
      { role: "user", content: parsed.data.message },
    ];

    const system = `${CAREER_SYSTEM}\n\nHere is what you know about this person:\n${formatProfileContext(user)}`;
    const reply = await chat({ system, messages, maxTokens: 1200 });

    const userMsg = await CareerChatMessage.create({ userId: req.user.id, role: "user", text: parsed.data.message });
    const assistantMsg = await CareerChatMessage.create({ userId: req.user.id, role: "assistant", text: reply });

    res.status(201).json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (e) {
    next(e);
  }
});

// ---- Mock interview (persisted, multi-turn: one active session per user) ----

const INTERVIEW_SYSTEM = `You are a friendly but rigorous mock interviewer for a job/freelance platform. ${SAFETY_RULES} Ask one interview question at a time (mix of behavioral, technical, and role-fit questions appropriate to the target role and the candidate's background). After the candidate answers, give brief feedback (2-4 sentences: what was strong, what to improve, and whether they used a clear STAR structure — Situation, Task, Action, Result — for behavioral answers), then ask the next question. Keep each reply under 150 words. Never fabricate facts about the candidate's background.`;

router.get("/mock-interview", async (req, res, next) => {
  try {
    const items = await MockInterviewMessage.find({ userId: req.user.id }).sort({ createdAt: 1 }).limit(200).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const startInterviewSchema = z.object({ targetRole: z.string().max(120).optional() });

router.post("/mock-interview/start", async (req, res, next) => {
  try {
    const parsed = startInterviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    await MockInterviewMessage.deleteMany({ userId: req.user.id });

    const user = await User.findById(req.user.id).lean();
    const prompt = `Start a mock interview${
      parsed.data.targetRole ? ` for the role "${parsed.data.targetRole}"` : ""
    }. What you know about the candidate:\n${formatProfileContext(user)}\n\nOpen with a brief one-sentence welcome, then ask your first question. Do not give feedback yet — this is the first question.`;

    let reply;
    let source = "ai";
    try {
      reply = await complete({ system: INTERVIEW_SYSTEM, prompt, maxTokens: 500 });
    } catch (aiError) {
      // AI provider is down/rate-limited/misconfigured — fall back to the
      // built-in question bank so the interview still starts.
      source = "bank";
      const question = pickOpeningQuestion(parsed.data.targetRole);
      reply = `Welcome — let's get started.${
        aiError?.code === "AI_NOT_CONFIGURED"
          ? ""
          : " (AI feedback is temporarily unavailable, so we're using a practice question bank for now.)"
      }

${question}`;
    }
    const assistantMsg = await MockInterviewMessage.create({ userId: req.user.id, role: "assistant", text: reply, source });

    res.status(201).json({ assistantMessage: assistantMsg });
  } catch (e) {
    next(e);
  }
});

const interviewAnswerSchema = z.object({ answer: z.string().min(1).max(4000) });

router.post("/mock-interview", async (req, res, next) => {
  try {
    const parsed = interviewAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const history = await MockInterviewMessage.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20).lean();
    if (history.length === 0) {
      return res.status(400).json({ error: "NO_SESSION", message: "Start a mock interview session first." });
    }
    history.reverse();

    const userMsg = await MockInterviewMessage.create({ userId: req.user.id, role: "user", text: parsed.data.answer });

    const wasBankMode = history[history.length - 1]?.source === "bank";
    let reply;
    let source = "ai";
    if (wasBankMode) {
      // Stay in question-bank mode for the rest of this session once we've
      // fallen back to it, rather than bouncing between AI and canned
      // questions mid-interview.
      source = "bank";
      const askedQuestions = history.filter((m) => m.role === "assistant").map((m) => m.text);
      const next = pickNextQuestion(undefined, askedQuestions);
      reply = `Thanks for that answer. Here's a general tip: structure answers like this with a brief Situation, the Task, the Action you took, and the Result (the STAR format) — it keeps answers concrete and easy to follow.

Next question: ${next}`;
    } else {
      const messages = [...history.map((m) => ({ role: m.role, content: m.text })), { role: "user", content: parsed.data.answer }];
      try {
        reply = await chat({ system: INTERVIEW_SYSTEM, messages, maxTokens: 500 });
      } catch (aiError) {
        source = "bank";
        const askedQuestions = history.filter((m) => m.role === "assistant").map((m) => m.text);
        const next = pickNextQuestion(undefined, askedQuestions);
        reply = `(AI feedback is temporarily unavailable, so we're switching to a practice question bank.)

Next question: ${next}`;
      }
    }

    const assistantMsg = await MockInterviewMessage.create({ userId: req.user.id, role: "assistant", text: reply, source });

    res.status(201).json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (e) {
    next(e);
  }
});

router.delete("/mock-interview", async (req, res, next) => {
  try {
    await MockInterviewMessage.deleteMany({ userId: req.user.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// ---- Cover letter ----

const coverLetterSchema = z.object({
  jobTitle: z.string().min(1).max(160),
  companyName: z.string().min(1).max(160),
  jobDescription: z.string().min(20).max(6000),
  resumeId: z.string().optional(),
});

router.post("/cover-letter", async (req, res, next) => {
  try {
    const parsed = coverLetterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const user = await User.findById(req.user.id).lean();
    let resumeContext = "";
    if (parsed.data.resumeId) {
      const resume = await Resume.findById(parsed.data.resumeId).lean();
      if (resume && String(resume.studentId) === req.user.id) {
        resumeContext = `\n\nTheir resume "${resume.title}" contains:\n${JSON.stringify(
          { summary: resume.summary, skills: resume.skills, experience: resume.experience, projects: resume.projects },
          null,
          0
        )}`;
      }
    }

    const system = `You write concise, professional cover letters (250-400 words). ${SAFETY_RULES}`;
    const prompt = `Write a cover letter for this person applying to "${parsed.data.jobTitle}" at "${parsed.data.companyName}".\n\nJob description:\n${parsed.data.jobDescription}\n\nWhat you know about the applicant:\n${formatProfileContext(user)}${resumeContext}\n\nWrite only the cover letter body, no subject line or address block.`;

    const coverLetter = await complete({ system, prompt, maxTokens: 900 });
    res.json({ coverLetter });
  } catch (e) {
    next(e);
  }
});

// ---- Career roadmap (grounded in real skill-gap data) ----

const roadmapSchema = z.object({ targetRole: z.string().max(120).optional() });

router.post("/roadmap", async (req, res, next) => {
  try {
    const parsed = roadmapSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const user = await User.findById(req.user.id).lean();
    const mySkills = new Set((user?.studentProfile?.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean));
    const includeInternships = req.user.role === "student";
    const skillGap = await computeSkillGap({ mySkills, includeInternships });
    const topGaps = skillGap.topGaps.slice(0, 8);

    const system = `You write personalized, practical career roadmaps for students/freelancers. ${SAFETY_RULES} Base your skill recommendations on the real "in-demand skill gaps" data provided — don't invent other skills unless directly relevant to the target role.`;
    const prompt = `Write a short career roadmap (roughly 4-6 short sections: near-term, medium-term, longer-term, and a "why these skills" note) for this person${
      parsed.data.targetRole ? ` targeting the role "${parsed.data.targetRole}"` : ""
    }.\n\nWhat you know about them:\n${formatProfileContext(user)}\n\nReal in-demand skill gaps (skills frequently requested in open listings that they don't currently list): ${
      topGaps.length ? topGaps.map((g) => `${g.skill} (asked for in ${g.count} listings)`).join(", ") : "none detected — their skills already cover what's being asked for"
    }.`;

    const roadmap = await complete({ system, prompt, maxTokens: 1200 });
    res.json({ roadmap, groundedSkillGaps: topGaps });
  } catch (e) {
    next(e);
  }
});

// ---- LinkedIn review ----

const linkedinSchema = z.object({ currentSummary: z.string().min(10).max(3000) });

router.post("/linkedin-review", async (req, res, next) => {
  try {
    const parsed = linkedinSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const user = await User.findById(req.user.id).lean();
    const system = `You review LinkedIn "About" sections and suggest improvements. ${SAFETY_RULES} Structure your reply as "Feedback:" followed by a short bulleted critique, then "Suggested rewrite:" followed by an improved version that only rephrases what they already wrote — do not add new claims.`;
    const prompt = `Here is what you know about this person:\n${formatProfileContext(user)}\n\nTheir current LinkedIn About section:\n"""${parsed.data.currentSummary}"""`;

    const result = await complete({ system, prompt, maxTokens: 1000 });
    res.json({ result });
  } catch (e) {
    next(e);
  }
});

// ---- Improve professional summary (grounded — rephrase/strengthen only) ----

const improveSummarySchema = z.object({ resumeId: z.string().min(1) });

router.post("/improve-summary", async (req, res, next) => {
  try {
    const parsed = improveSummarySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const resume = await Resume.findById(parsed.data.resumeId).lean();
    if (!resume) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(resume.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    const system = `You improve resume professional summaries. ${SAFETY_RULES} Only rephrase or strengthen what is already written or directly supported by the skills/experience/education listed below — never invent new claims, employers, roles, or metrics.`;
    const prompt = `Current summary: "${resume.summary || "(none written yet — draft one from the facts below)"}"\n\nSkills: ${
      (resume.skills || []).join(", ") || "(none listed)"
    }\nExperience: ${JSON.stringify((resume.experience || []).map((e) => ({ title: e.title, company: e.company })))}\nEducation: ${JSON.stringify(
      (resume.education || []).map((e) => ({ school: e.school, degree: e.degree }))
    )}\n\nWrite one improved 2-3 sentence professional summary. Respond with ONLY the summary text, no preamble or quotes.`;

    const improved = await complete({ system, prompt, maxTokens: 300 });
    res.json({ improved: improved.trim() });
  } catch (e) {
    next(e);
  }
});

// ---- Tailor resume content to a specific job description (grounded) ----

const aiTailorSchema = z.object({
  resumeId: z.string().min(1),
  jobDescription: z.string().min(20).max(6000),
  jobTitle: z.string().max(160).optional(),
});

router.post("/tailor-resume", async (req, res, next) => {
  try {
    const parsed = aiTailorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const resume = await Resume.findById(parsed.data.resumeId).lean();
    if (!resume) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(resume.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    const system = `You tailor resume content to a specific job description. ${SAFETY_RULES} Only reorganize or re-emphasize what the person already wrote — never invent new experience, skills, employers, or metrics that aren't already present in their resume.`;
    const prompt = `Job${parsed.data.jobTitle ? ` ("${parsed.data.jobTitle}")` : ""} description:\n${parsed.data.jobDescription}\n\nThis person's current resume summary:\n"${
      resume.summary || "(none written yet)"
    }"\n\nTheir skills: ${(resume.skills || []).join(", ") || "(none listed)"}\nTheir experience: ${JSON.stringify(
      (resume.experience || []).map((e) => ({ title: e.title, company: e.company, bullets: e.bullets }))
    )}\n\nWrite a tailored 2-3 sentence professional summary that emphasizes the parts of their existing background most relevant to this job. Respond with ONLY the new summary text, no preamble or quotes.`;

    const tailoredSummary = await complete({ system, prompt, maxTokens: 400 });

    const resumeSkills = new Set((resume.skills || []).map((s) => s.toLowerCase()));
    const jdLower = parsed.data.jobDescription.toLowerCase();
    const missingSkills = COMMON_SKILLS.filter(
      (s, i) => jdLower.includes(COMMON_SKILLS_LOWER[i]) && !resumeSkills.has(COMMON_SKILLS_LOWER[i])
    );

    res.json({ tailoredSummary: tailoredSummary.trim(), missingSkills });
  } catch (e) {
    next(e);
  }
});

// ---- Resume bullet suggestions (grounded — rephrase only, never invent) ----

const resumeSuggestSchema = z.object({ resumeId: z.string().min(1) });

router.post("/resume-suggestions", async (req, res, next) => {
  try {
    const parsed = resumeSuggestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const resume = await Resume.findById(parsed.data.resumeId).lean();
    if (!resume) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(resume.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    const bullets = [];
    (resume.experience || []).forEach((e, entryIndex) => {
      (e.bullets || []).forEach((text, bulletIndex) => {
        if (text.trim()) bullets.push({ section: "experience", entryIndex, bulletIndex, text });
      });
    });
    (resume.projects || []).forEach((p, entryIndex) => {
      (p.bullets || []).forEach((text, bulletIndex) => {
        if (text.trim()) bullets.push({ section: "projects", entryIndex, bulletIndex, text });
      });
    });

    if (!bullets.length) {
      return res.status(400).json({ error: "NO_BULLETS", message: "Add at least one bullet point to this resume first." });
    }

    const numbered = bullets.map((b, i) => `${i + 1}. ${b.text}`).join("\n");
    const system = `You improve resume bullet points. ${SAFETY_RULES} Respond with ONLY a JSON array, no markdown fences, no other text, shaped exactly like [{"number":1,"improved":"..."}]. If a bullet lacks a metric, don't invent one — instead phrase it to prompt the person to add their own number (e.g. "...by [X]%").`;
    const prompt = `Improve each of these resume bullet points — stronger action verbs, more specific, concise:\n${numbered}`;

    const raw = await complete({ system, prompt, maxTokens: 1500 });
    let parsedJson;
    try {
      parsedJson = JSON.parse(raw.trim().replace(/^```(json)?/i, "").replace(/```$/, "").trim());
    } catch {
      return res.status(502).json({ error: "AI_PARSE_ERROR", message: "Couldn't parse AI suggestions. Try again." });
    }

    const suggestions = (Array.isArray(parsedJson) ? parsedJson : [])
      .map((p) => {
        const b = bullets[p.number - 1];
        if (!b || typeof p.improved !== "string") return null;
        return { ...b, improved: p.improved };
      })
      .filter(Boolean);

    res.json({ suggestions });
  } catch (e) {
    next(e);
  }
});

// ---- AI Freelancer Assistant (persisted chat, freelancer-scoped) ----

const FREELANCER_SYSTEM = `You are an AI assistant for freelancers on a freelance/internship platform. You help with finding suitable projects, proposal writing and improvement, pricing guidance, portfolio and profile improvement, client communication, project planning, and interview/call prep. ${SAFETY_RULES} You are not a lawyer or accountant — for contract or tax specifics, tell the person to consult one.`;

router.get("/freelancer-chat", async (req, res, next) => {
  try {
    const items = await FreelancerChatMessage.find({ userId: req.user.id }).sort({ createdAt: 1 }).limit(200).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.post("/freelancer-chat", async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const user = await User.findById(req.user.id).lean();
    const history = await FreelancerChatMessage.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20).lean();
    history.reverse();

    const messages = [
      ...history.map((m) => ({ role: m.role, content: m.text })),
      { role: "user", content: parsed.data.message },
    ];

    const system = `${FREELANCER_SYSTEM}\n\nHere is what you know about this freelancer:\n${formatProfileContext(user)}`;
    const reply = await chat({ system, messages, maxTokens: 1200 });

    const userMsg = await FreelancerChatMessage.create({ userId: req.user.id, role: "user", text: parsed.data.message });
    const assistantMsg = await FreelancerChatMessage.create({ userId: req.user.id, role: "assistant", text: reply });

    res.status(201).json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (e) {
    next(e);
  }
});

// ---- AI proposal draft (grounded in profile + portfolio, never invents) ----

const proposalDraftSchema = z.object({
  projectId: z.string().min(1),
  portfolioProjectIds: z.array(z.string()).max(4).optional(),
});

router.post("/proposal-draft", async (req, res, next) => {
  try {
    const parsed = proposalDraftSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const project = await FreelanceProject.findById(parsed.data.projectId).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });

    const user = await User.findById(req.user.id).lean();
    const mySkills = new Set((user?.studentProfile?.skills || []).map((s) => String(s).toLowerCase()));
    const matchPercent = matchPercentFor(project.skills, mySkills);

    let portfolioItems = [];
    if (parsed.data.portfolioProjectIds?.length) {
      portfolioItems = await PortfolioProject.find({
        _id: { $in: parsed.data.portfolioProjectIds },
        ownerId: req.user.id,
      }).lean();
    }
    const portfolioContext = portfolioItems.length
      ? portfolioItems
          .map((p) => `- ${p.title}: ${p.description || ""} [tech: ${(p.technologies || []).join(", ")}]${p.results ? ` Results: ${p.results}` : ""}`)
          .join("\n")
      : "(No specific portfolio projects selected — draw only on the profile experience below.)";

    const system = `You write freelance project proposals grounded strictly in the freelancer's real profile and the portfolio projects given to you. ${SAFETY_RULES} Never invent client names, past projects, technologies, or results beyond what's provided. Reference the client's actual stated requirements. Structure: a short opening tailored to this specific project, 2-3 sentences connecting their real relevant experience/portfolio to the client's needs, a brief proposed approach, and one clarifying question for the client. Keep it under 220 words. No generic filler like "I am a hardworking professional." Respond with ONLY the proposal text.`;
    const prompt = `Project title: ${project.title}\nClient: ${project.clientName}\nBudget: ${project.budget || "not specified"}\nTimeline: ${project.timeline || "not specified"}\nRequired skills: ${(project.skills || []).join(", ") || "none listed"}\nDescription:\n${project.description}\n\nFreelancer's real profile:\n${formatProfileContext(user)}\n\nFreelancer's relevant portfolio work:\n${portfolioContext}\n\nThis freelancer matches ${matchPercent ?? "an unknown"}% of the listed required skills. Write the proposal now.`;

    const draft = await complete({ system, prompt, maxTokens: 700 });
    res.json({ draft: draft.trim(), matchPercent });
  } catch (e) {
    next(e);
  }
});

// ---- AI proposal improve (rewrite existing draft, still grounded) ----

const proposalImproveSchema = z.object({
  text: z.string().min(10).max(3000),
  projectId: z.string().optional(),
});

router.post("/proposal-improve", async (req, res, next) => {
  try {
    const parsed = proposalImproveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    let projectContext = "";
    if (parsed.data.projectId) {
      const project = await FreelanceProject.findById(parsed.data.projectId).lean();
      if (project) {
        projectContext = `\n\nThe project this proposal is for:\nTitle: ${project.title}\nRequired skills: ${(project.skills || []).join(", ")}\nDescription: ${project.description}`;
      }
    }

    const system = `You improve freelance proposal drafts. ${SAFETY_RULES} Only sharpen, tighten, and better target what's already written — never add new claims, projects, or experience that weren't in the original draft or the client's project description.`;
    const prompt = `Improve this proposal draft — stronger opening, more specific, more directly tied to the client's stated needs, concise:\n\n"${parsed.data.text}"${projectContext}\n\nRespond with ONLY the improved proposal text.`;

    const improved = await complete({ system, prompt, maxTokens: 700 });
    res.json({ improved: improved.trim() });
  } catch (e) {
    next(e);
  }
});

// ---- "Is this project worth applying to?" — quick AI fit assessment ----

const projectFitSchema = z.object({ projectId: z.string().min(1) });

router.post("/project-fit", async (req, res, next) => {
  try {
    const parsed = projectFitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const project = await FreelanceProject.findById(parsed.data.projectId).lean();
    if (!project) return res.status(404).json({ error: "NOT_FOUND" });
    const user = await User.findById(req.user.id).lean();

    const system = `You give freelancers a quick, honest opinion on whether a project is worth applying to. ${SAFETY_RULES} Consider skill fit, budget/timeline reasonableness given the scope, and whether it matches their stated availability and preferences. Give a direct verdict (Yes / Maybe / Skip) with 2-3 sentences of reasoning. Keep it under 100 words.`;
    const prompt = `Project: ${project.title}\nBudget: ${project.budget || "not specified"}\nTimeline: ${project.timeline || "not specified"}\nRequired skills: ${(project.skills || []).join(", ")}\nDescription: ${project.description}\n\nFreelancer profile:\n${formatProfileContext(user)}`;

    const verdict = await complete({ system, prompt, maxTokens: 300 });
    res.json({ verdict: verdict.trim() });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
