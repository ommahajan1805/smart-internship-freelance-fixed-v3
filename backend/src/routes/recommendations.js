const express = require("express");
const { requireAuth, requireRole, requirePro } = require("../middleware/auth");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const Application = require("../models/Application");
const Bid = require("../models/Bid");
const User = require("../models/User");
const { recommend } = require("../utils/recommend");
const { computeSkillGap } = require("../utils/skillGap");

const router = express.Router();

router.get("/", requireAuth, requireRole(["student", "freelancer"]), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    const skills = user?.studentProfile?.skills || [];
    const includeInternships = req.user.role === "student";

    // Optional interests (stored in headline as keywords for now).
    const interests = user?.studentProfile?.headline
      ? user.studentProfile.headline.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const recentApps = includeInternships
      ? await Application.find({ studentId: req.user.id })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate("internshipId", "title")
          .lean()
      : [];
    const recentBids = await Bid.find({ studentId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("projectId", "title")
      .lean();

    const historyTitles = [
      ...recentApps.map((a) => a.internshipId?.title).filter(Boolean),
      ...recentBids.map((b) => b.projectId?.title).filter(Boolean),
    ];

    const [internships, projects] = await Promise.all([
      includeInternships
        ? Internship.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean()
        : Promise.resolve([]),
      FreelanceProject.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean(),
    ]);

    const recommendedInternships = includeInternships
      ? recommend({
          items: internships,
          studentSkills: skills,
          studentInterests: interests,
          recentAppliedTitles: historyTitles,
          limit: 6,
        })
      : [];
    const recommendedProjects = recommend({
      items: projects,
      studentSkills: skills,
      studentInterests: interests,
      recentAppliedTitles: historyTitles,
      limit: 6,
    });

    res.json({ recommendedInternships, recommendedProjects });
  } catch (e) {
    next(e);
  }
});

// Skill Gap Analyzer
// Compares the student's current skills against what open internships/projects
// actually ask for, and returns a ranked list of the highest-impact skills to
// learn next, plus a per-listing breakdown of matched vs missing skills.
router.get("/skill-gap", requireAuth, requireRole(["student", "freelancer"]), requirePro, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    const mySkills = new Set(
      (user?.studentProfile?.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean)
    );
    const includeInternships = req.user.role === "student";

    const result = await computeSkillGap({ mySkills, includeInternships });
    res.json({ ...result, breakdown: result.breakdown.slice(0, 40) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

