const express = require("express");
const { z } = require("zod");
const Interview = require("../models/Interview");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer", "company", "admin"]));

router.get("/", async (req, res, next) => {
  try {
    const filter = req.user.role === "company" ? { companyId: req.user.id } : { studentId: req.user.id };
    const items = await Interview.find(filter).sort({ scheduledAt: 1 }).lean();

    const internshipIds = items.filter((i) => i.kind === "internship").map((i) => i.internshipId);
    const projectIds = items.filter((i) => i.kind === "project").map((i) => i.projectId);
    const [internships, projects] = await Promise.all([
      Internship.find({ _id: { $in: internshipIds } }).lean(),
      FreelanceProject.find({ _id: { $in: projectIds } }).lean(),
    ]);
    const internshipById = new Map(internships.map((x) => [String(x._id), x]));
    const projectById = new Map(projects.map((x) => [String(x._id), x]));

    const withOpportunity = items.map((i) => ({
      ...i,
      opportunity:
        i.kind === "internship" ? internshipById.get(String(i.internshipId)) : projectById.get(String(i.projectId)),
    }));
    res.json({ items: withOpportunity });
  } catch (e) {
    next(e);
  }
});

const createSchema = z.object({
  studentId: z.string().min(1),
  kind: z.enum(["internship", "project"]),
  internshipId: z.string().optional(),
  projectId: z.string().optional(),
  scheduledAt: z.string().min(1),
  interviewType: z.enum(["phone", "video", "onsite", "technical", "other"]).optional(),
  interviewers: z.array(z.string().min(1).max(120)).max(10).optional(),
  meetingLink: z.string().url().max(500).optional().or(z.literal("")),
  note: z.string().max(2000).optional(),
});

router.post("/", requireRole(["company", "admin"]), async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const d = parsed.data;
    if (d.kind === "internship" && !d.internshipId) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "internshipId required for kind=internship" });
    }
    if (d.kind === "project" && !d.projectId) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "projectId required for kind=project" });
    }
    // Ownership check: the opportunity must belong to this recruiter.
    if (d.kind === "internship") {
      const internship = await Internship.findById(d.internshipId).lean();
      if (!internship) return res.status(404).json({ error: "NOT_FOUND" });
      if (req.user.role !== "admin" && String(internship.companyId) !== req.user.id) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
    } else {
      const project = await FreelanceProject.findById(d.projectId).lean();
      if (!project) return res.status(404).json({ error: "NOT_FOUND" });
      if (req.user.role !== "admin" && String(project.companyId) !== req.user.id) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
    }

    const interview = await Interview.create({
      companyId: req.user.id,
      studentId: d.studentId,
      kind: d.kind,
      internshipId: d.kind === "internship" ? d.internshipId : null,
      projectId: d.kind === "project" ? d.projectId : null,
      scheduledAt: new Date(d.scheduledAt),
      interviewType: d.interviewType || "video",
      interviewers: d.interviewers || [],
      meetingLink: d.meetingLink || "",
      note: d.note || "",
    });
    res.status(201).json({ item: interview });
  } catch (e) {
    next(e);
  }
});

async function assertParty(id, userId, role) {
  const interview = await Interview.findById(id);
  if (!interview) return { error: 404 };
  const isOwner = role === "company" ? String(interview.companyId) === userId : String(interview.studentId) === userId;
  if (!isOwner && role !== "admin") return { error: 403 };
  return { interview };
}

const updateSchema = z.object({
  scheduledAt: z.string().min(1).optional(),
  interviewType: z.enum(["phone", "video", "onsite", "technical", "other"]).optional(),
  interviewers: z.array(z.string().min(1).max(120)).max(10).optional(),
  meetingLink: z.string().url().max(500).optional().or(z.literal("")),
  note: z.string().max(2000).optional(),
  status: z.enum(["scheduled", "completed", "rescheduled", "cancelled"]).optional(),
});

router.patch("/:id", async (req, res, next) => {
  try {
    const { interview, error } = await assertParty(req.params.id, req.user.id, req.user.role);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    if (req.user.role !== "company" && req.user.role !== "admin") {
      return res.status(403).json({ error: "FORBIDDEN", message: "Only the recruiter can edit interview details." });
    }
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const d = parsed.data;
    if (d.scheduledAt !== undefined) interview.scheduledAt = new Date(d.scheduledAt);
    if (d.interviewType !== undefined) interview.interviewType = d.interviewType;
    if (d.interviewers !== undefined) interview.interviewers = d.interviewers;
    if (d.meetingLink !== undefined) interview.meetingLink = d.meetingLink;
    if (d.note !== undefined) interview.note = d.note;
    if (d.status !== undefined) interview.status = d.status;
    await interview.save();
    res.json({ item: interview });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
