const express = require("express");
const PDFDocument = require("pdfkit");
const { z } = require("zod");
const Resume = require("../models/Resume");
const User = require("../models/User");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const { requireAuth, requireRole } = require("../middleware/auth");
const { renderResumePdf } = require("../utils/resumePdf");
const { reconcileSectionOrder } = require("../utils/resumeSections");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer"]));

async function assertOwned(id, userId) {
  const resume = await Resume.findById(id);
  if (!resume) return { error: 404 };
  if (String(resume.studentId) !== userId) return { error: 403 };
  return { resume };
}

router.get("/", async (req, res, next) => {
  try {
    const items = await Resume.find({ studentId: req.user.id })
      .select("title templateId tailoredForJobTitle updatedAt createdAt")
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const createSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  templateId: z.enum(["modern", "classic", "minimal"]).optional(),
  fromProfile: z.boolean().optional(),
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { title, templateId, fromProfile } = parsed.data;
    const user = await User.findById(req.user.id).lean();

    const base = {
      studentId: req.user.id,
      title: title || "Untitled resume",
      templateId: templateId || "modern",
      contact: {
        name: user?.name || "",
        email: user?.email || "",
        phone: user?.studentProfile?.phone || "",
        location: user?.studentProfile?.location || "",
        portfolio: user?.studentProfile?.portfolio || "",
        github: user?.studentProfile?.github || "",
        linkedin: user?.studentProfile?.linkedin || "",
      },
    };

    if (fromProfile && user?.studentProfile) {
      const sp = user.studentProfile;
      base.summary = sp.headline || "";
      base.skills = sp.skills || [];
      base.education = (sp.education || []).map((e) => ({
        school: e.school,
        degree: e.degree,
        fieldOfStudy: e.fieldOfStudy,
        startDate: e.startDate,
        endDate: e.endDate,
      }));
      base.experience = (sp.experience || []).map((e) => ({
        company: e.company,
        title: e.title,
        startDate: e.startDate,
        endDate: e.endDate,
        current: e.current,
        bullets: e.description ? [e.description] : [],
      }));
      base.projects = (sp.projects || []).map((p) => ({
        title: p.title,
        link: p.link,
        skills: p.skills || [],
        bullets: p.description ? [p.description] : [],
      }));
      base.certifications = (sp.certifications || []).map((c) => ({
        name: c.name,
        issuer: c.issuer,
        issueDate: c.issueDate,
      }));
    }

    const resume = await Resume.create(base);
    res.status(201).json({ resume });
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    res.json({ resume });
  } catch (e) {
    next(e);
  }
});

const entrySchemas = {
  education: z.object({
    school: z.string().min(1).max(160),
    degree: z.string().max(120).optional().or(z.literal("")),
    fieldOfStudy: z.string().max(120).optional().or(z.literal("")),
    startDate: z.string().max(40).optional().or(z.literal("")),
    endDate: z.string().max(40).optional().or(z.literal("")),
  }),
  experience: z.object({
    company: z.string().min(1).max(160),
    title: z.string().min(1).max(160),
    startDate: z.string().max(40).optional().or(z.literal("")),
    endDate: z.string().max(40).optional().or(z.literal("")),
    current: z.boolean().optional(),
    bullets: z.array(z.string().max(400)).max(20).optional(),
  }),
  projects: z.object({
    title: z.string().min(1).max(160),
    link: z.string().url().max(300).optional().or(z.literal("")),
    skills: z.array(z.string().min(1).max(40)).max(30).optional(),
    bullets: z.array(z.string().max(400)).max(20).optional(),
  }),
  certifications: z.object({
    name: z.string().min(1).max(160),
    issuer: z.string().max(160).optional().or(z.literal("")),
    issueDate: z.string().max(40).optional().or(z.literal("")),
  }),
  achievements: z.object({
    title: z.string().min(1).max(160),
    description: z.string().max(500).optional().or(z.literal("")),
  }),
  languages: z.object({
    name: z.string().min(1).max(80),
    proficiency: z.enum(["basic", "conversational", "professional", "fluent", "native"]).optional(),
  }),
  links: z.object({
    label: z.string().min(1).max(80),
    url: z.string().url().max(300),
  }),
  // _id is echoed back by the client for existing sections so the stable
  // `custom:<id>` reference in sectionOrder survives the save. Zod strips
  // unrecognized keys by default, so this must be declared explicitly.
  customSection: z.object({
    _id: z.string().optional(),
    title: z.string().min(1).max(120),
    items: z.array(z.string().max(400)).max(30).optional(),
  }),
};

const updateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  templateId: z.enum(["modern", "classic", "minimal"]).optional(),
  tailoredForJobKind: z.enum(["internship", "project"]).nullable().optional(),
  tailoredForJobId: z.string().nullable().optional(),
  tailoredForJobTitle: z.string().max(160).optional(),
  contact: z
    .object({
      name: z.string().max(120).optional(),
      email: z.string().max(160).optional(),
      phone: z.string().max(40).optional(),
      location: z.string().max(120).optional(),
      portfolio: z.string().url().max(300).optional().or(z.literal("")),
      github: z.string().url().max(300).optional().or(z.literal("")),
      linkedin: z.string().url().max(300).optional().or(z.literal("")),
    })
    .optional(),
  summary: z.string().max(2000).optional(),
  skills: z.array(z.string().min(1).max(40)).max(50).optional(),
  education: z.array(entrySchemas.education).max(20).optional(),
  experience: z.array(entrySchemas.experience).max(20).optional(),
  projects: z.array(entrySchemas.projects).max(20).optional(),
  certifications: z.array(entrySchemas.certifications).max(20).optional(),
  achievements: z.array(entrySchemas.achievements).max(20).optional(),
  languages: z.array(entrySchemas.languages).max(20).optional(),
  links: z.array(entrySchemas.links).max(20).optional(),
  customSections: z.array(entrySchemas.customSection).max(10).optional(),
  sectionOrder: z.array(z.string().max(60)).max(30).optional(),
});

router.patch("/:id", async (req, res, next) => {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });

    Object.assign(resume, parsed.data);
    resume.sectionOrder = reconcileSectionOrder(resume.sectionOrder, resume.customSections);
    await resume.save();
    res.json({ resume });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    await resume.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post("/:id/duplicate", async (req, res, next) => {
  try {
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });

    const clone = resume.toObject();
    delete clone._id;
    delete clone.createdAt;
    delete clone.updatedAt;
    clone.title = `${clone.title} (copy)`;
    const created = await Resume.create(clone);
    res.status(201).json({ resume: created });
  } catch (e) {
    next(e);
  }
});

const tailorSchema = z.object({
  jobKind: z.enum(["internship", "project"]),
  jobId: z.string().min(1),
});

router.post("/:id/tailor", async (req, res, next) => {
  try {
    const parsed = tailorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });

    const Model = parsed.data.jobKind === "internship" ? Internship : FreelanceProject;
    const job = await Model.findById(parsed.data.jobId).lean();
    if (!job) return res.status(404).json({ error: "JOB_NOT_FOUND" });

    resume.tailoredForJobKind = parsed.data.jobKind;
    resume.tailoredForJobId = job._id;
    resume.tailoredForJobTitle = job.title;

    // Surface the skills this job asks for that the resume doesn't already list,
    // so the student can see what to add — never invent experience for them.
    const resumeSkills = new Set((resume.skills || []).map((s) => s.toLowerCase()));
    const missingSkills = (job.skills || []).filter((s) => !resumeSkills.has(String(s).toLowerCase()));

    await resume.save();
    res.json({ resume, missingSkills });
  } catch (e) {
    next(e);
  }
});

const applySuggestionsSchema = z.object({
  addSkills: z.array(z.string().min(1).max(40)).max(30).optional(),
  summary: z.string().max(2000).optional(),
});

// Lets the ATS Checker and AI Career Assistant push accepted suggestions
// (missing skills the user confirmed they have, an AI-improved summary the
// user accepted) into a resume — always requires explicit user selection
// upstream, never auto-applies anything silently.
router.post("/:id/apply-suggestions", async (req, res, next) => {
  try {
    const parsed = applySuggestionsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });

    if (parsed.data.addSkills?.length) {
      const existing = new Set((resume.skills || []).map((s) => s.toLowerCase()));
      for (const skill of parsed.data.addSkills) {
        if (!existing.has(skill.toLowerCase())) {
          resume.skills.push(skill);
          existing.add(skill.toLowerCase());
        }
      }
    }
    if (typeof parsed.data.summary === "string") {
      resume.summary = parsed.data.summary;
    }

    await resume.save();
    res.json({ resume });
  } catch (e) {
    next(e);
  }
});

router.get("/:id/export.pdf", async (req, res, next) => {
  try {
    const { resume, error } = await assertOwned(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const filename = `${(resume.title || "resume").replace(/[^a-z0-9\- ]/gi, "").trim() || "resume"}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    doc.pipe(res);
    renderResumePdf(doc, resume);
    doc.end();
  } catch (e) {
    next(e);
  }
});

module.exports = router;
