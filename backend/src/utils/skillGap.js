const Internship = require("../models/Internship");
const FreelanceProject = require("../models/FreelanceProject");

/** Shared match-percentage formula: what fraction of a listing's required
 * skills the given (lowercased) skill set already covers. Used both for
 * the full skill-gap breakdown and for per-listing match badges on the
 * internship/project browse pages, so the number always means the same
 * thing everywhere in the app. */
function matchPercentFor(requiredSkills, mySkillsLowerSet) {
  const required = Array.from(new Set((requiredSkills || []).map((s) => String(s).trim()).filter(Boolean)));
  if (required.length === 0) return null;
  const matched = required.filter((s) => mySkillsLowerSet.has(s.toLowerCase()));
  return Math.round((matched.length / required.length) * 100);
}

async function computeSkillGap({ mySkills, includeInternships }) {
  const [internships, projects] = await Promise.all([
    includeInternships
      ? Internship.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean()
      : Promise.resolve([]),
    FreelanceProject.find({ status: "open" }).sort({ createdAt: -1 }).limit(200).lean(),
  ]);

  const listings = [
    ...internships.map((it) => ({ ...it, _kind: "internship" })),
    ...projects.map((p) => ({ ...p, _kind: "project", title: p.title })),
  ];

  const gapCounts = new Map(); // skill (lowercased) -> { skill, count, listings: [] }
  const breakdown = [];

  for (const listing of listings) {
    const required = Array.from(new Set((listing.skills || []).map((s) => String(s).trim()).filter(Boolean)));
    if (required.length === 0) continue;

    const matched = [];
    const missing = [];
    for (const skill of required) {
      if (mySkills.has(skill.toLowerCase())) matched.push(skill);
      else missing.push(skill);
    }

    const matchPercent = matchPercentFor(required, mySkills);

    breakdown.push({
      _id: listing._id,
      kind: listing._kind,
      title: listing.title,
      companyName: listing.companyName || listing.clientName || "",
      matched,
      missing,
      matchPercent,
    });

    for (const skill of missing) {
      const key = skill.toLowerCase();
      if (!gapCounts.has(key)) gapCounts.set(key, { skill, count: 0, listings: [] });
      const entry = gapCounts.get(key);
      entry.count += 1;
      if (entry.listings.length < 5) entry.listings.push(listing.title);
    }
  }

  const topGaps = Array.from(gapCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  breakdown.sort((a, b) => b.matchPercent - a.matchPercent);

  return {
    mySkills: Array.from(mySkills),
    topGaps,
    breakdown,
    totalListingsAnalyzed: listings.length,
  };
}

module.exports = { computeSkillGap, matchPercentFor };
