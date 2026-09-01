const express = require("express");
const User = require("../models/User");
const PortfolioProject = require("../models/PortfolioProject");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["company", "admin"]));

// Talent Search — recruiters search candidates/freelancers by skills,
// location, education, availability, role, and remote preference. Only
// returns profiles where the person has left `discoverable` on (the
// default), and only surfaces fields the person put in their own profile —
// never resumes, contact info, or anything private.
router.get("/", async (req, res, next) => {
  try {
    const skills = String(req.query.skills || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const location = String(req.query.location || "").trim();
    const role = String(req.query.role || "").trim();
    const remote = String(req.query.remote || "").trim();
    const q = String(req.query.q || "").trim().toLowerCase();

    const filter = {
      role: role && ["student", "freelancer"].includes(role) ? role : { $in: ["student", "freelancer"] },
      "studentProfile.discoverable": { $ne: false },
    };
    if (skills.length) filter["studentProfile.skills"] = { $in: skills.map((s) => new RegExp(`^${s}$`, "i")) };
    if (location) filter["studentProfile.location"] = new RegExp(location, "i");
    if (remote) filter["studentProfile.workMode"] = remote;

    let candidates = await User.find(filter)
      .select("name role studentProfile createdAt")
      .limit(100)
      .lean();

    if (q) {
      candidates = candidates.filter((c) => {
        const hay = `${c.name} ${c.studentProfile?.headline || ""} ${(c.studentProfile?.skills || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      });
    }

    const ids = candidates.map((c) => c._id);
    const portfolioCounts = await PortfolioProject.aggregate([
      { $match: { ownerId: { $in: ids } } },
      { $group: { _id: "$ownerId", count: { $sum: 1 } } },
    ]);
    const portfolioCountById = new Map(portfolioCounts.map((p) => [String(p._id), p.count]));

    const items = candidates.map((c) => {
      const sp = c.studentProfile || {};
      const experienceYears = (sp.experience || []).length;
      return {
        id: String(c._id),
        name: c.name,
        role: c.role,
        headline: sp.headline || "",
        location: sp.location || "",
        skills: sp.skills || [],
        avatarUrl: sp.avatarUrl || "",
        availability: sp.availability || "",
        workMode: sp.workMode || "any",
        education: (sp.education || []).map((e) => ({ school: e.school, degree: e.degree })),
        certifications: (sp.certifications || []).map((cert) => cert.name),
        experienceCount: experienceYears,
        portfolioCount: portfolioCountById.get(String(c._id)) || 0,
      };
    });

    res.json({ items });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
