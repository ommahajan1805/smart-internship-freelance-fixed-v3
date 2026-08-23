const express = require("express");
const Notification = require("../models/Notification");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const items = await Notification.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.post("/read-all", async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user.id, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

