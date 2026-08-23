const express = require("express");
const { z } = require("zod");
const { requireAuth, requireRole } = require("../middleware/auth");
const ChatThread = require("../models/ChatThread");
const ChatMessage = require("../models/ChatMessage");
const User = require("../models/User");

function canAccessThread(user, thread) {
  return String(thread.studentId) === user.id || String(thread.companyId) === user.id || user.role === "admin";
}

function normalizeId(x) {
  return x ? String(x) : "";
}

const router = express.Router();

router.use(requireAuth);

router.get("/threads", async (req, res, next) => {
  try {
    const filter =
      req.user.role === "student" || req.user.role === "freelancer"
        ? { studentId: req.user.id }
        : req.user.role === "company"
        ? { companyId: req.user.id }
        : req.user.role === "admin"
        ? {}
        : { _id: null };

    const items = await ChatThread.find(filter).sort({ lastMessageAt: -1 }).lean();

    // Attach other participant basic info for display
    const userIds = new Set();
    for (const t of items) {
      userIds.add(normalizeId(t.studentId));
      userIds.add(normalizeId(t.companyId));
    }
    const users = await User.find({ _id: { $in: Array.from(userIds) } }).select("name role companyProfile").lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));

    const enriched = items.map((t) => {
      const student = byId.get(normalizeId(t.studentId));
      const company = byId.get(normalizeId(t.companyId));
      return {
        ...t,
        student: student ? { id: String(student._id), name: student.name } : null,
        company: company
          ? { id: String(company._id), name: company.companyProfile?.companyName || company.name }
          : null,
      };
    });

    res.json({ items: enriched });
  } catch (e) {
    next(e);
  }
});

const createThreadSchema = z.object({
  companyId: z.string().min(1),
  subject: z.string().max(120).optional().or(z.literal("")),
  internshipId: z.string().optional().or(z.literal("")),
  projectId: z.string().optional().or(z.literal("")),
});

router.post("/threads", requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const parsed = createThreadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const data = parsed.data;

    const doc = await ChatThread.create({
      studentId: req.user.id,
      companyId: data.companyId,
      subject: data.subject || "",
      internshipId: data.internshipId || null,
      projectId: data.projectId || null,
      lastMessageAt: new Date(),
    });
    res.status(201).json({ thread: doc });
  } catch (e) {
    if (e && e.code === 11000) {
      const existing = await ChatThread.findOne({
        studentId: req.user.id,
        companyId: req.body.companyId,
        internshipId: req.body.internshipId || null,
        projectId: req.body.projectId || null,
      }).lean();
      return res.status(200).json({ thread: existing });
    }
    next(e);
  }
});

router.get("/threads/:id/messages", async (req, res, next) => {
  try {
    const thread = await ChatThread.findById(req.params.id).lean();
    if (!thread) return res.status(404).json({ error: "NOT_FOUND" });
    if (!canAccessThread(req.user, thread)) return res.status(403).json({ error: "FORBIDDEN" });

    const items = await ChatMessage.find({ threadId: thread._id }).sort({ createdAt: 1 }).limit(200).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const sendSchema = z.object({
  text: z.string().min(1).max(2000),
});

router.post("/threads/:id/messages", async (req, res, next) => {
  try {
    const parsed = sendSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const thread = await ChatThread.findById(req.params.id);
    if (!thread) return res.status(404).json({ error: "NOT_FOUND" });
    if (!canAccessThread(req.user, thread)) return res.status(403).json({ error: "FORBIDDEN" });

    const msg = await ChatMessage.create({
      threadId: thread._id,
      senderId: req.user.id,
      text: parsed.data.text,
    });

    thread.lastMessageAt = new Date();
    await thread.save();

    // If socket notifier is present, push message + notification to other party
    const io = req.app.get("io");
    const notifier = req.app.get("notifier");
    if (io) {
      io.to(`thread:${String(thread._id)}`).emit("chat:message", { message: msg, threadId: String(thread._id) });
    }
    if (notifier) {
      const otherUserId =
        String(thread.studentId) === req.user.id ? String(thread.companyId) : String(thread.studentId);
      const otherUser = await User.findById(otherUserId).select("role").lean();
      const link =
        otherUser?.role === "company" ? "/company/chat" : otherUser?.role === "freelancer" ? "/freelancer/chat" : "/student/chat";
      await notifier.notify(otherUserId, {
        type: "message",
        title: "New message",
        body: parsed.data.text.slice(0, 120),
        link,
      });
    }

    res.status(201).json({ message: msg });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

