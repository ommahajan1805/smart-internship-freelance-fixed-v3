const express = require("express");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * NOTE: There is no real payment processor wired up here (no Stripe/Razorpay
 * account configured). This endpoint flips the user's plan flag directly so
 * the Pro-gated features (AI Career Assistant, Mock Interview, Skill Gap
 * Analyzer) can be unlocked and tested end-to-end. Swap this out for a real
 * checkout + webhook handler once a payment provider account exists.
 */
router.post("/dev-upgrade", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "NOT_FOUND" });
    user.plan = "pro";
    await user.save();
    res.json({ ok: true, plan: user.plan });
  } catch (e) {
    next(e);
  }
});

router.post("/dev-downgrade", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "NOT_FOUND" });
    user.plan = "free";
    await user.save();
    res.json({ ok: true, plan: user.plan });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
