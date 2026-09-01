const express = require("express");
const { z } = require("zod");
const Contract = require("../models/Contract");
const FreelanceProject = require("../models/FreelanceProject");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer", "company"]));

router.get("/", async (req, res, next) => {
  try {
    const filter =
      req.user.role === "company" ? { clientId: req.user.id } : { freelancerId: req.user.id };
    const contracts = await Contract.find(filter).sort({ createdAt: -1 }).lean();

    const projectIds = Array.from(new Set(contracts.map((c) => String(c.projectId))));
    const projects = await FreelanceProject.find({ _id: { $in: projectIds } }).lean();
    const projectById = new Map(projects.map((p) => [String(p._id), p]));

    const items = contracts.map((c) => ({
      ...c,
      project: projectById.get(String(c.projectId)) || null,
    }));
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

async function assertParty(id, userId) {
  const contract = await Contract.findById(id);
  if (!contract) return { error: 404 };
  if (String(contract.freelancerId) !== userId && String(contract.clientId) !== userId) {
    return { error: 403 };
  }
  return { contract };
}

router.get("/:id", async (req, res, next) => {
  try {
    const { contract, error } = await assertParty(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    const project = await FreelanceProject.findById(contract.projectId).lean();
    res.json({ contract, project });
  } catch (e) {
    next(e);
  }
});

const statusSchema = z.object({ status: z.enum(["pending", "active", "completed", "cancelled"]) });

router.patch("/:id/status", async (req, res, next) => {
  try {
    const { contract, error } = await assertParty(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    contract.status = parsed.data.status;
    await contract.save();
    res.json({ contract });
  } catch (e) {
    next(e);
  }
});

const milestoneCreateSchema = z.object({
  title: z.string().min(1).max(160),
  dueDate: z.string().max(40).optional().or(z.literal("")),
});

router.post("/:id/milestones", async (req, res, next) => {
  try {
    const { contract, error } = await assertParty(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    const parsed = milestoneCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    contract.milestones.push({ title: parsed.data.title, dueDate: parsed.data.dueDate || "" });
    await contract.save();
    res.status(201).json({ contract });
  } catch (e) {
    next(e);
  }
});

const milestoneStatusSchema = z.object({ status: z.enum(["pending", "in_progress", "completed"]) });

router.patch("/:id/milestones/:milestoneId", async (req, res, next) => {
  try {
    const { contract, error } = await assertParty(req.params.id, req.user.id);
    if (error) return res.status(error).json({ error: error === 404 ? "NOT_FOUND" : "FORBIDDEN" });
    const parsed = milestoneStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const milestone = contract.milestones.id(req.params.milestoneId);
    if (!milestone) return res.status(404).json({ error: "NOT_FOUND" });
    milestone.status = parsed.data.status;
    await contract.save();
    res.json({ contract });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
