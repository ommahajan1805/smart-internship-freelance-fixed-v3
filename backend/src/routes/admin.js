const express = require("express");
const User = require("../models/User");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["admin"]));

router.get("/users", async (req, res, next) => {
  try {
    const items = await User.find({})
      .select("role name email createdAt updatedAt")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/internships", async (req, res, next) => {
  try {
    const items = await Internship.find({}).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.get("/projects", async (req, res, next) => {
  try {
    const items = await FreelanceProject.find({}).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.delete("/internships/:id", async (req, res, next) => {
  try {
    await Internship.deleteOne({ _id: req.params.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.delete("/projects/:id", async (req, res, next) => {
  try {
    await FreelanceProject.deleteOne({ _id: req.params.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.delete("/users/:id", async (req, res, next) => {
  try {
    await User.deleteOne({ _id: req.params.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

