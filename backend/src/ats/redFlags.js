const SUSPICIOUS_EMAIL_RE = /^(?:[a-z0-9._%+-]*)(xxx|swag|lol|hot|sexy|baby|cool|dude|gamer|420|69)[a-z0-9._%+-]*@/i;
const GENERIC_SUMMARY_PHRASES = [
  "hardworking", "team player", "highly motivated", "results-oriented", "detail-oriented",
  "go-getter", "self-starter", "passionate individual", "dynamic professional",
];

/**
 * Detect resume-level red flags. Every rule here reports an observable
 * fact (a gap in dates, a repeated bullet, etc.) without speculating about
 * *why* it exists — e.g. an employment gap is reported as a gap, never as
 * evidence of anything about the candidate.
 *
 * @param {ReturnType<typeof import("./resumeParser").parseResume>} parsedResume
 * @param {{required: any[], preferred: any[]}} skillMatches
 */
function detectRedFlags(parsedResume, skillMatches) {
  const flags = [];

  if (!parsedResume.contact.email && !parsedResume.contact.phone) {
    flags.push({ type: "missing_contact", severity: "critical", message: "No email or phone number could be found on the resume." });
  } else if (!parsedResume.contact.email) {
    flags.push({ type: "missing_contact", severity: "high", message: "No email address could be found on the resume." });
  }

  if (parsedResume.contact.email && SUSPICIOUS_EMAIL_RE.test(parsedResume.contact.email)) {
    flags.push({ type: "unprofessional_email", severity: "medium", message: `The email address "${parsedResume.contact.email}" may read as informal to some recruiters — consider a simpler professional-looking address if you have one.` });
  }

  // Employment gaps: report the gap, not a reason for it.
  const years = (parsedResume.experienceEntries || [])
    .map((e) => {
      if (!e.dateRange) return null;
      const nums = e.dateRange.match(/\d{4}/g);
      if (!nums) return null;
      const isPresent = /present|current|now/i.test(e.dateRange);
      const start = Number(nums[0]);
      const end = isPresent ? new Date().getFullYear() : Number(nums[nums.length - 1] || nums[0]);
      return end >= start ? [start, end] : null;
    })
    .filter(Boolean)
    .sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < years.length; i++) {
    const gap = years[i][0] - years[i - 1][1];
    if (gap >= 1) {
      flags.push({ type: "employment_gap", severity: "low", message: `A gap of about ${gap} year(s) appears between ${years[i - 1][1]} and ${years[i][0]} in the work history.` });
    }
  }

  // Unclear/missing dates on experience entries.
  const undated = (parsedResume.experienceEntries || []).filter((e) => !e.dateRange).length;
  if (undated > 0 && parsedResume.experienceEntries.length > 0) {
    flags.push({ type: "unclear_dates", severity: "medium", message: `${undated} experience entr${undated === 1 ? "y" : "ies"} didn't have a clearly detectable employment date range.` });
  }

  // Keyword stuffing (surfaced from skill matches).
  const stuffed = [...(skillMatches.required || []), ...(skillMatches.preferred || [])].filter((s) => s.possibleStuffing);
  if (stuffed.length) {
    flags.push({
      type: "keyword_stuffing",
      severity: "high",
      message: `Possible keyword stuffing detected for: ${stuffed.map((s) => s.label).join(", ")} — these appear many times with little surrounding context, which can look manipulative to both ATS ranking systems and recruiters.`,
    });
  }

  // Generic summary.
  const summary = parsedResume.summaryText || "";
  if (summary) {
    const lower = summary.toLowerCase();
    const genericHits = GENERIC_SUMMARY_PHRASES.filter((p) => lower.includes(p));
    const hasNumberOrSpecificNoun = /\d/.test(summary);
    if (genericHits.length >= 2 && !hasNumberOrSpecificNoun && summary.length < 400) {
      flags.push({ type: "generic_summary", severity: "low", message: "The summary leans on generic phrases (e.g. \"hardworking\", \"team player\") without specific, role-relevant detail." });
    }
  }

  // Resume length.
  const wordCount = parsedResume.fullText.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount > 1400) {
    flags.push({ type: "resume_too_long", severity: "low", message: `The resume is quite long (~${wordCount} words) — consider trimming to what's most relevant.` });
  } else if (wordCount > 0 && wordCount < 120) {
    flags.push({ type: "resume_too_short", severity: "medium", message: `The resume is quite short (~${wordCount} words) — there may not be enough detail for an ATS or recruiter to evaluate fit.` });
  }

  // Repeated bullets (near-duplicate lines across experience entries).
  const allBullets = (parsedResume.experienceEntries || []).flatMap((e) => e.bullets || []);
  const normalizedCounts = new Map();
  for (const b of allBullets) {
    const norm = b.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
    if (!norm) continue;
    normalizedCounts.set(norm, (normalizedCounts.get(norm) || 0) + 1);
  }
  const repeated = Array.from(normalizedCounts.entries()).filter(([, count]) => count > 1);
  if (repeated.length) {
    flags.push({ type: "repeated_bullets", severity: "low", message: `${repeated.length} bullet point(s) appear to be repeated nearly word-for-word across different roles.` });
  }

  // No demonstrated evidence at all for required skills, even though some
  // are "mentioned".
  const required = skillMatches.required || [];
  if (required.length) {
    const anyDemonstrated = required.some((s) => s.status === "demonstrated" || s.status === "contextuallyImplied");
    const anyMentioned = required.some((s) => s.status !== "missing");
    if (!anyDemonstrated && anyMentioned) {
      flags.push({
        type: "no_demonstrated_required_skills",
        severity: "medium",
        message: "Required skills are listed but none appear to be demonstrated with narrative evidence (e.g. in a bullet describing how they were used).",
      });
    }
  }

  return flags;
}

module.exports = { detectRedFlags };
