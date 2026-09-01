const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const User = require("../models/User");
const { signToken } = require("../utils/jwt");
const { env } = require("../config/env");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const signupSchema = z.object({
  role: z.enum(["student", "freelancer", "company"]),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().trim().min(6).max(100),
  companyName: z.string().trim().max(120).optional(),
});

router.post("/signup", async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const { role, name, email, password, companyName } = parsed.data;
    const existing = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existing) return res.status(409).json({ error: "EMAIL_IN_USE" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      role,
      name,
      email: email.toLowerCase(),
      passwordHash,
      companyProfile: role === "company" ? { companyName: companyName || name } : undefined,
    });

    const token = signToken({ userId: String(user._id), role: user.role }, env.JWT_SECRET);
    res.status(201).json({
      token,
      user: {
        id: String(user._id),
        role: user.role,
        plan: user.plan || "free",
        name: user.name,
        email: user.email,
        studentProfile: user.studentProfile,
        companyProfile: user.companyProfile,
      },
    });
  } catch (e) {
    next(e);
  }
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().trim().min(1).max(100),
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

    const token = signToken({ userId: String(user._id), role: user.role }, env.JWT_SECRET);
    res.json({
      token,
      user: {
        id: String(user._id),
        role: user.role,
        plan: user.plan || "free",
        name: user.name,
        email: user.email,
        studentProfile: user.studentProfile,
        companyProfile: user.companyProfile,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({
      user: {
        id: String(user._id),
        role: user.role,
        plan: user.plan || "free",
        name: user.name,
        email: user.email,
        studentProfile: user.studentProfile,
        companyProfile: user.companyProfile,
      },
    });
  } catch (e) {
    next(e);
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(100),
  newPassword: z.string().min(6).max(100),
});

router.post("/change-password", requireAuth, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }
    const { currentPassword, newPassword } = parsed.data;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "NOT_FOUND" });

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "INVALID_CREDENTIALS", message: "Current password is incorrect." });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

