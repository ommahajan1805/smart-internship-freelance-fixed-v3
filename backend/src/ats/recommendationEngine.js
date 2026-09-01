const { REQUIRED_VS_PREFERRED_SPLIT, evidenceWeightedPercent } = require("./scoringEngine");

/**
 * @typedef {Object} Recommendation
 * @property {string} id
 * @property {string} message
 * @property {"critical"|"high"|"medium"|"low"} severity
 * @property {number} estimatedImpact - estimated ATS-score points this could add, if addressed
 * @property {string} category
 */

/**
 * Build prioritized, non-fabricating recommendations plus a "potential
 * score if addressed" simulation. Every recommendation about a missing or
 * weakly-evidenced skill is phrased conditionally ("if you have this
 * experience...") — never as an instruction to add a skill outright,
 * per the anti-hallucination requirement that this tool must not
 * encourage claiming skills the candidate doesn't have.
 *
 * @param {Object} ctx
 * @param {import("./skillMatcher").SkillMatchResult[]} ctx.requiredMatches
 * @param {import("./skillMatcher").SkillMatchResult[]} ctx.preferredMatches
 * @param {ReturnType<typeof import("./formatAnalyzer").analyzeFormatting>} ctx.formatAnalysis
 * @param {string[]} ctx.missingSections
 * @param {ReturnType<typeof import("../utils/atsAnalyze").analyzeAchievementQuality>} ctx.achievementQuality
 * @param {ReturnType<typeof import("./responsibilityMatcher").matchResponsibilities>} ctx.responsibilityMatch
 * @param {Record<string, number>} ctx.weights
 * @param {number} ctx.currentScore
 */
function buildRecommendations(ctx) {
  const { requiredMatches, preferredMatches, formatAnalysis, missingSections, achievementQuality, responsibilityMatch, weights, currentScore } = ctx;
  /** @type {Recommendation[]} */
  const recs = [];

  // --- Missing / weak REQUIRED skills (highest leverage: 75% of skillMatch weight) ---
  const missingRequired = requiredMatches.filter((m) => m.status === "missing");
  const weakRequired = requiredMatches.filter((m) => m.status === "weak" || m.status === "mentioned");
  const perRequiredSkillWeight = requiredMatches.length
    ? (weights.skillMatch * REQUIRED_VS_PREFERRED_SPLIT.required) / requiredMatches.length
    : 0;

  for (const m of missingRequired.slice(0, 6)) {
    recs.push({
      id: `missing-required-${m.skillId}`,
      category: "skillMatch",
      severity: "high",
      estimatedImpact: Math.round(perRequiredSkillWeight * 0.7),
      message: `This job requires "${m.label}" and no mention of it was found on the resume. If you genuinely have experience with it, add a specific bullet showing how you used it — do not add it if you don't actually have this experience.`,
    });
  }
  for (const m of weakRequired.slice(0, 4)) {
    recs.push({
      id: `weak-required-${m.skillId}`,
      category: "skillMatch",
      severity: "medium",
      estimatedImpact: Math.round(perRequiredSkillWeight * 0.35),
      message: `"${m.label}" is required by this job and appears on the resume, but only as a listed keyword — not demonstrated with a concrete example. If accurate, add a bullet describing how you actually used it.`,
    });
  }

  // --- Missing PREFERRED skills (lower leverage) ---
  const missingPreferred = requiredMatches === preferredMatches ? [] : preferredMatches.filter((m) => m.status === "missing");
  const perPreferredSkillWeight = preferredMatches.length
    ? (weights.skillMatch * REQUIRED_VS_PREFERRED_SPLIT.preferred) / preferredMatches.length
    : 0;
  for (const m of missingPreferred.slice(0, 3)) {
    recs.push({
      id: `missing-preferred-${m.skillId}`,
      category: "skillMatch",
      severity: "low",
      estimatedImpact: Math.round(perPreferredSkillWeight * 0.6),
      message: `"${m.label}" is listed as a preferred (not required) skill and wasn't found on the resume. Only mention it if you genuinely have relevant experience.`,
    });
  }

  // --- Formatting ---
  const criticalFormatIssues = formatAnalysis.issues.filter((i) => i.severity === "critical" || i.severity === "high");
  for (const issue of criticalFormatIssues.slice(0, 3)) {
    recs.push({
      id: `format-${issue.message.slice(0, 24)}`,
      category: "formatting",
      severity: issue.severity,
      estimatedImpact: Math.round(weights.formatting * (issue.severity === "critical" ? 0.5 : 0.3)),
      message: issue.message,
    });
  }

  // --- Structure / missing sections ---
  for (const section of missingSections.slice(0, 3)) {
    recs.push({
      id: `structure-${section}`,
      category: "structure",
      severity: "medium",
      estimatedImpact: Math.round(weights.structure / Math.max(1, missingSections.length)),
      message: `Add a clearly labeled "${section}" section — ATS software and recruiters both look for standard section headers.`,
    });
  }

  // --- Responsibility gaps ---
  const notFoundResp = (responsibilityMatch.results || []).filter((r) => r.status === "NOT_FOUND");
  if (notFoundResp.length) {
    recs.push({
      id: "responsibility-gap",
      category: "responsibilityMatch",
      severity: "medium",
      estimatedImpact: Math.round(weights.responsibilityMatch * Math.min(0.6, notFoundResp.length * 0.15)),
      message: `${notFoundResp.length} key responsibilit${notFoundResp.length === 1 ? "y" : "ies"} from the job description (e.g. "${notFoundResp[0].line}") don't have clear supporting evidence on the resume. If you've actually done this work, describe it explicitly.`,
    });
  }

  // --- Writing quality (weak bullets) ---
  if (achievementQuality.bulletsFound === 0) {
    recs.push({
      id: "writing-no-bullets",
      category: "writingQuality",
      severity: "high",
      estimatedImpact: Math.round(weights.writingQuality * 0.6),
      message: achievementQuality.note,
    });
  } else if (achievementQuality.weakExamples?.length) {
    const ex = achievementQuality.weakExamples[0];
    const parts = [];
    if (!ex.hasActionVerb) parts.push("start with a strong action verb");
    if (!ex.hasNumber) parts.push("add a number to quantify the impact");
    recs.push({
      id: "writing-weak-bullet",
      category: "writingQuality",
      severity: "low",
      estimatedImpact: Math.round(weights.writingQuality * 0.4),
      message: `Strengthen a bullet like "${ex.text}" — ${parts.join(" and ")}.`,
    });
  }

  // Rank by estimated impact, tie-broken by severity.
  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 };
  recs.sort((a, b) => b.estimatedImpact - a.estimatedImpact || severityRank[a.severity] - severityRank[b.severity]);

  const top = recs.slice(0, 10);

  // "What will improve my score?" — sum the top few *distinct-category*
  // impacts (avoid double-counting several recs in the same category
  // beyond what that category's weight could plausibly contribute) and
  // cap the simulated total at 100. Clearly labeled as an estimate.
  const seenCategoryBudget = {};
  let potentialGain = 0;
  const deltas = [];
  for (const r of top) {
    const budgetLeft = (weights[r.category] ?? 10) - (seenCategoryBudget[r.category] || 0);
    const applied = Math.max(0, Math.min(r.estimatedImpact, budgetLeft));
    if (applied > 0) {
      deltas.push({ message: r.message, impact: applied });
      potentialGain += applied;
      seenCategoryBudget[r.category] = (seenCategoryBudget[r.category] || 0) + applied;
    }
  }
  const potentialScore = Math.min(100, Math.round(currentScore + potentialGain));

  return {
    recommendations: top,
    potentialImprovement: {
      currentScore,
      potentialScore,
      deltas,
      disclaimer: "This is an estimated potential improvement based on this tool's own scoring model — it is not a guarantee of how any real ATS or recruiter would score the resume after changes.",
    },
  };
}

module.exports = { buildRecommendations };
