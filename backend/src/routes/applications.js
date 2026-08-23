const express = require("express");
const { z } = require("zod");
const Application = require("../models/Application");
const Bid = require("../models/Bid");
const Bookmark = require("../models/Bookmark");
const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth, requireRole(["student", "freelancer"]));

// A personal application pipeline for the logged-in job seeker, unifying
// three separate collections into one board: Bookmark (interested, not
// applied yet — the "saved" column), Application (internship applies), and
// Bid (project bids). Status lives on Application/Bid; bookmarked-only items
// are always shown as "saved" since they have no status of their own.
function normalizeStatus(status) {
  return status === "submitted" ? "applied" : status;
}

router.get("/", async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const [applications, bids, bookmarks] = await Promise.all([
      Application.find({ studentId }).sort({ updatedAt: -1 }).lean(),
      Bid.find({ studentId }).sort({ updatedAt: -1 }).lean(),
      Bookmark.find({ studentId }).lean(),
    ]);

    const internshipIds = new Set([
      ...applications.map((a) => String(a.internshipId)),
      ...bookmarks.filter((b) => b.kind === "internship").map((b) => String(b.itemId)),
    ]);
    const projectIds = new Set([
      ...bids.map((b) => String(b.projectId)),
      ...bookmarks.filter((b) => b.kind === "project").map((b) => String(b.itemId)),
    ]);

    const [internships, projects] = await Promise.all([
      Internship.find({ _id: { $in: Array.from(internshipIds) } }).lean(),
      FreelanceProject.find({ _id: { $in: Array.from(projectIds) } }).lean(),
    ]);
    const internshipById = new Map(internships.map((it) => [String(it._id), it]));
    const projectById = new Map(projects.map((p) => [String(p._id), p]));

    const appliedInternshipIds = new Set(applications.map((a) => String(a.internshipId)));
    const appliedProjectIds = new Set(bids.map((b) => String(b.projectId)));

    const items = [];

    for (const a of applications) {
      const listing = internshipById.get(String(a.internshipId));
      items.push({
        _id: String(a._id),
        kind: "internship",
        status: normalizeStatus(a.status),
        notes: a.notes || "",
        followUpAt: a.followUpAt || "",
        appliedAt: a.createdAt,
        updatedAt: a.updatedAt,
        listing: listing
          ? { id: String(listing._id), title: listing.title, org: listing.companyName, meta: listing.mode || "" }
          : null,
      });
    }

    for (const b of bids) {
      const listing = projectById.get(String(b.projectId));
      items.push({
        _id: String(b._id),
        kind: "project",
        status: normalizeStatus(b.status),
        notes: b.notes || "",
        followUpAt: b.followUpAt || "",
        appliedAt: b.createdAt,
        updatedAt: b.updatedAt,
        listing: listing
          ? { id: String(listing._id), title: listing.title, org: listing.clientName, meta: listing.timeline || "" }
          : null,
      });
    }

    for (const bm of bookmarks) {
      const id = String(bm.itemId);
      const already = bm.kind === "internship" ? appliedInternshipIds.has(id) : appliedProjectIds.has(id);
      if (already) continue;
      const listing = bm.kind === "internship" ? internshipById.get(id) : projectById.get(id);
      if (!listing) continue;
      items.push({
        _id: `saved:${bm.kind}:${id}`,
        kind: bm.kind,
        status: "saved",
        notes: "",
        followUpAt: "",
        appliedAt: bm.createdAt,
        updatedAt: bm.createdAt,
        listing:
          bm.kind === "internship"
            ? { id, title: listing.title, org: listing.companyName, meta: listing.mode || "" }
            : { id, title: listing.title, org: listing.clientName, meta: listing.timeline || "" },
      });
    }

    items.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

const updateSchema = z.object({
  status: z.enum(["applied", "assessment", "interview", "offer", "rejected", "withdrawn"]).optional(),
  notes: z.string().max(2000).optional(),
  followUpAt: z.string().max(40).optional().or(z.literal("")),
});

router.patch("/:kind/:id", async (req, res, next) => {
  try {
    const { kind, id } = req.params;
    if (!["internship", "project"].includes(kind)) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "kind must be internship or project" });
    }
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    }

    const Model = kind === "internship" ? Application : Bid;
    const doc = await Model.findById(id);
    if (!doc) return res.status(404).json({ error: "NOT_FOUND" });
    if (String(doc.studentId) !== req.user.id) return res.status(403).json({ error: "FORBIDDEN" });

    if (parsed.data.status !== undefined) doc.status = parsed.data.status;
    if (parsed.data.notes !== undefined) doc.notes = parsed.data.notes;
    if (parsed.data.followUpAt !== undefined) doc.followUpAt = parsed.data.followUpAt;
    await doc.save();

    res.json({
      item: {
        _id: String(doc._id),
        kind,
        status: normalizeStatus(doc.status),
        notes: doc.notes || "",
        followUpAt: doc.followUpAt || "",
      },
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
