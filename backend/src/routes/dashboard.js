const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const User = require("../models/User");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const Application = require("../models/Application");
const Bid = require("../models/Bid");
const Bookmark = require("../models/Bookmark");
const Notification = require("../models/Notification");
const Resume = require("../models/Resume");
const AtsReport = require("../models/AtsReport");
const { recommend } = require("../utils/recommend");
const { computeSkillGap } = require("../utils/skillGap");

const router = express.Router();

const PROFILE_FIELDS = [
  "headline",
  "avatarUrl",
  "phone",
  "skills",
  "location",
  "portfolio",
  "github",
  "linkedin",
  "expectedCompensation",
  "availability",
  "preferredRoles",
  "preferredLocations",
  "education",
  "experience",
  "projects",
  "certifications",
];

function profileCompletion(studentProfile) {
  const missing = [];
  for (const field of PROFILE_FIELDS) {
    const value = studentProfile?.[field];
    const filled = Array.isArray(value) ? value.length > 0 : Boolean(value);
    if (!filled) missing.push(field);
  }
  const percent = Math.round(((PROFILE_FIELDS.length - missing.length) / PROFILE_FIELDS.length) * 100);
  return { percent, missing };
}

function countByStatus(docs) {
  const byStatus = {};
  for (const d of docs) byStatus[d.status] = (byStatus[d.status] || 0) + 1;
  return byStatus;
}

router.get("/", requireAuth, requireRole(["student", "freelancer", "company"]), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();

    if (req.user.role === "company") {
      const [internships, projects] = await Promise.all([
        Internship.find({ companyId: req.user.id }).lean(),
        FreelanceProject.find({ companyId: req.user.id }).lean(),
      ]);
      const internshipIds = internships.map((i) => i._id);
      const projectIds = projects.map((p) => p._id);
      const [applicantsCount, bidsCount] = await Promise.all([
        Application.countDocuments({ internshipId: { $in: internshipIds } }),
        Bid.countDocuments({ projectId: { $in: projectIds } }),
      ]);

      return res.json({
        role: "company",
        internships: {
          total: internships.length,
          open: internships.filter((i) => i.status === "open").length,
        },
        projects: {
          total: projects.length,
          open: projects.filter((p) => p.status === "open").length,
        },
        applicantsCount,
        bidsCount,
        recentInternships: internships
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5),
        recentProjects: projects.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
      });
    }

    // student / freelancer
    const includeInternships = req.user.role === "student";
    const skills = user?.studentProfile?.skills || [];
    const mySkills = new Set(skills.map((s) => String(s).trim().toLowerCase()).filter(Boolean));

    const [applications, bids, bookmarksCount, unreadNotifications, resumesCount, latestAtsReport, internships, projects, skillGap] =
      await Promise.all([
        includeInternships ? Application.find({ studentId: req.user.id }).lean() : Promise.resolve([]),
        Bid.find({ studentId: req.user.id }).lean(),
        Bookmark.countDocuments({ studentId: req.user.id }),
        Notification.countDocuments({ userId: req.user.id, readAt: null }),
        Resume.countDocuments({ studentId: req.user.id }),
        AtsReport.findOne({ studentId: req.user.id }).sort({ createdAt: -1 }).select("atsScore createdAt").lean(),
        includeInternships
          ? Internship.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean()
          : Promise.resolve([]),
        FreelanceProject.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean(),
        computeSkillGap({ mySkills, includeInternships }),
      ]);

    const recommendedInternships = includeInternships
      ? recommend({ items: internships, studentSkills: skills, studentInterests: [], recentAppliedTitles: [], limit: 3 })
      : [];
    const recommendedProjects = recommend({
      items: projects,
      studentSkills: skills,
      studentInterests: [],
      recentAppliedTitles: [],
      limit: 3,
    });

    res.json({
      role: req.user.role,
      profileCompletion: profileCompletion(user?.studentProfile),
      applications: { total: applications.length, byStatus: countByStatus(applications) },
      bids: { total: bids.length, byStatus: countByStatus(bids) },
      bookmarksCount,
      unreadNotifications,
      resumesCount,
      latestAtsScore: latestAtsReport ? latestAtsReport.atsScore : null,
      recommendedInternships,
      recommendedProjects,
      topSkillGaps: skillGap.topGaps.slice(0, 5),
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
