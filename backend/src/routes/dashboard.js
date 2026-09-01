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
const Contract = require("../models/Contract");
const PortfolioProject = require("../models/PortfolioProject");
const Interview = require("../models/Interview");
const { recommend } = require("../utils/recommend");
const { computeSkillGap } = require("../utils/skillGap");

const router = express.Router();

const FREELANCER_STRENGTH_FIELDS = [
  { key: "headline", label: "Add a professional headline" },
  { key: "about", label: "Write an About section" },
  { key: "skills", label: "List your skills" },
  { key: "hourlyRate", label: "Set your rate" },
  { key: "availability", label: "Set your availability" },
  { key: "location", label: "Add your location" },
  { key: "education", label: "Add your education" },
  { key: "experience", label: "Add your experience" },
  { key: "certifications", label: "Add a certification" },
];

function freelancerProfileStrength(studentProfile, portfolioCount) {
  const missing = [];
  for (const f of FREELANCER_STRENGTH_FIELDS) {
    const value = studentProfile?.[f.key];
    const filled = Array.isArray(value) ? value.length > 0 : Boolean(value);
    if (!filled) missing.push(f.label);
  }
  if (portfolioCount === 0) missing.push("Add at least one portfolio project");
  const total = FREELANCER_STRENGTH_FIELDS.length + 1;
  const percent = Math.round(((total - missing.length) / total) * 100);
  return { percent, missing };
}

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

// Freelancer-specific dashboard aggregate — kept separate from the shared
// route above so the existing student/company response shape (already
// tested) never has to change to accommodate freelancer-only stats.
router.get("/freelancer", requireAuth, requireRole(["freelancer"]), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    const skills = user?.studentProfile?.skills || [];
    const mySkills = new Set(skills.map((s) => String(s).trim().toLowerCase()).filter(Boolean));

    const [bids, contracts, portfolioCount, bookmarksCount, projects] = await Promise.all([
      Bid.find({ studentId: req.user.id }).sort({ createdAt: -1 }).lean(),
      Contract.find({ freelancerId: req.user.id }).lean(),
      PortfolioProject.countDocuments({ ownerId: req.user.id }),
      Bookmark.countDocuments({ studentId: req.user.id, kind: "project" }),
      FreelanceProject.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean(),
    ]);

    const activeStatuses = ["submitted", "viewed", "shortlisted", "interview"];
    const activeProposals = bids.filter((b) => activeStatuses.includes(b.status));
    const respondedCount = bids.filter((b) => b.status !== "submitted" && b.status !== "withdrawn").length;
    const acceptedCount = bids.filter((b) => b.status === "accepted").length;
    const interviewCount = bids.filter((b) => ["interview", "accepted"].includes(b.status)).length;

    const activeContracts = contracts.filter((c) => c.status === "active");
    const completedContracts = contracts.filter((c) => c.status === "completed");
    const totalEarnings = [...activeContracts, ...completedContracts].reduce((sum, c) => sum + (c.budget || 0), 0);
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const currentMonthEarnings = contracts
      .filter((c) => c.status === "completed" && new Date(c.updatedAt) >= monthStart)
      .reduce((sum, c) => sum + (c.budget || 0), 0);

    const upcomingDeadlines = contracts
      .flatMap((c) => (c.milestones || []).filter((m) => m.status !== "completed" && m.dueDate).map((m) => ({ contractId: c._id, title: m.title, dueDate: m.dueDate })))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);

    const recommendedProjects = recommend({
      items: projects,
      studentSkills: skills,
      studentInterests: [],
      recentAppliedTitles: [],
      limit: 5,
    });

    const todaysActions = [];
    const strength = freelancerProfileStrength(user?.studentProfile, portfolioCount);
    if (strength.percent < 80) {
      todaysActions.push(`Complete your profile to increase your strength score (currently ${strength.percent}%).`);
    }
    if (recommendedProjects.length > 0) {
      todaysActions.push(`${recommendedProjects.length} open project${recommendedProjects.length === 1 ? "" : "s"} match your skills.`);
    }
    const needsFollowUp = bids.filter((b) => ["submitted", "viewed"].includes(b.status)).length;
    if (needsFollowUp > 0) {
      todaysActions.push(`${needsFollowUp} proposal${needsFollowUp === 1 ? "" : "s"} awaiting a response — consider a follow-up.`);
    }
    if (portfolioCount === 0) {
      todaysActions.push("Add your first portfolio project to strengthen your proposals.");
    }

    res.json({
      profileStrength: strength,
      recommendedProjects,
      activeProposals: activeProposals.length,
      proposalsTotal: bids.length,
      interviewsCount: interviewCount,
      activeContracts: activeContracts.length,
      completedContracts: completedContracts.length,
      earnings: { total: totalEarnings, currentMonth: currentMonthEarnings },
      responseRate: bids.length ? Math.round((respondedCount / bids.length) * 100) : 0,
      successRate: bids.length ? Math.round((acceptedCount / bids.length) * 100) : 0,
      savedProjects: bookmarksCount,
      upcomingDeadlines,
      todaysActions,
    });
  } catch (e) {
    next(e);
  }
});

const HIRED_LIKE = new Set(["hired", "accepted", "offer"]);
const REJECTED_LIKE = new Set(["rejected", "withdrawn"]);

// Recruiter-specific dashboard aggregate — kept separate from the shared
// company route above so that route's already-tested response shape never
// has to change to accommodate these newer stats.
router.get("/recruiter", requireAuth, requireRole(["company"]), async (req, res, next) => {
  try {
    const [internships, projects] = await Promise.all([
      Internship.find({ companyId: req.user.id }).lean(),
      FreelanceProject.find({ companyId: req.user.id }).lean(),
    ]);
    const internshipIds = internships.map((i) => i._id);
    const projectIds = projects.map((p) => p._id);

    const [applications, bids, interviews] = await Promise.all([
      Application.find({ internshipId: { $in: internshipIds } }).lean(),
      Bid.find({ projectId: { $in: projectIds } }).lean(),
      Interview.find({ companyId: req.user.id }).lean(),
    ]);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const activeOpportunities = internships.filter((i) => i.status === "open").length + projects.filter((p) => p.status === "open").length;
    const newApplicants = [...applications, ...bids].filter((a) => new Date(a.createdAt) >= sevenDaysAgo).length;
    const shortlisted = applications.filter((a) => a.status === "shortlisted").length + bids.filter((b) => b.status === "shortlisted").length;
    const upcomingInterviews = interviews.filter((i) => i.status === "scheduled" && new Date(i.scheduledAt) >= new Date()).length;
    const offers = applications.filter((a) => a.status === "offer").length + bids.filter((b) => ["offer", "accepted"].includes(b.status)).length;
    const hires = applications.filter((a) => a.status === "hired").length + bids.filter((b) => b.status === "accepted").length;

    const hiredDurations = applications
      .filter((a) => HIRED_LIKE.has(a.status))
      .map((a) => (new Date(a.updatedAt) - new Date(a.createdAt)) / 86400000);
    const avgTimeToHireDays = hiredDurations.length
      ? Math.round(hiredDurations.reduce((s, d) => s + d, 0) / hiredDurations.length)
      : null;

    const opportunityPerformance = [
      ...internships.map((i) => ({
        id: String(i._id),
        title: i.title,
        kind: "internship",
        status: i.status,
        applicants: applications.filter((a) => String(a.internshipId) === String(i._id)).length,
      })),
      ...projects.map((p) => ({
        id: String(p._id),
        title: p.title,
        kind: "project",
        status: p.status,
        applicants: bids.filter((b) => String(b.projectId) === String(p._id)).length,
      })),
    ].sort((a, b) => b.applicants - a.applicants);

    const hiringActivity = [...applications, ...bids]
      .filter((a) => !["applied", "submitted"].includes(a.status))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 8)
      .map((a) => ({
        kind: a.internshipId ? "internship" : "project",
        status: a.status,
        updatedAt: a.updatedAt,
      }));

    res.json({
      activeOpportunities,
      totalApplicants: applications.length + bids.length,
      newApplicants,
      shortlisted,
      upcomingInterviews,
      offers,
      hires,
      avgTimeToHireDays,
      opportunityPerformance: opportunityPerformance.slice(0, 6),
      hiringActivity,
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
