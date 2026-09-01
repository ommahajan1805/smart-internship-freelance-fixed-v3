const { EVIDENCE_LEVELS } = require("./evidenceClassifier");

/**
 * Default category weights, summing to 100. Callers may pass a partial
 * override to `calculateScore` — unspecified categories keep their
 * default weight. Kept as plain numbers (not fractions) to match the
 * spec's point-based framing directly.
 */
const DEFAULT_WEIGHTS = {
  skillMatch: 35,
  experienceMatch: 20,
  responsibilityMatch: 15,
  formatting: 15,
  structure: 5,
  keywordEvidence: 5,
  writingQuality: 5,
};

// Within the skillMatch category, required skills matter far more than
// preferred ones — missing a required skill should hurt substantially
// more than missing a preferred one.
const REQUIRED_VS_PREFERRED_SPLIT = { required: 0.75, preferred: 0.25 };

/**
 * Average evidence-weighted match percent (0-100) for a list of
 * SkillMatchResult, using EVIDENCE_LEVELS weights so "demonstrated" counts
 * far more than merely "mentioned", and keyword-stuffed mentions are
 * capped down to the "weak" tier's weight regardless of their raw status.
 * @param {import("./skillMatcher").SkillMatchResult[]} matches
 */
function evidenceWeightedPercent(matches) {
  if (!matches.length) return null; // no skills of this kind were required/preferred at all
  const total = matches.reduce((sum, m) => {
    const tier = m.possibleStuffing ? "weak" : m.status;
    const weight = EVIDENCE_LEVELS[tier]?.weight ?? 0;
    return sum + weight;
  }, 0);
  return Math.round((total / matches.length) * 100);
}

function computeSkillMatchScore(requiredMatches, preferredMatches) {
  const requiredPct = evidenceWeightedPercent(requiredMatches);
  const preferredPct = evidenceWeightedPercent(preferredMatches);

  if (requiredPct == null && preferredPct == null) return 70; // JD had no extractable skills — neutral, not punitive
  if (requiredPct == null) return preferredPct;
  if (preferredPct == null) return requiredPct;
  return Math.round(requiredPct * REQUIRED_VS_PREFERRED_SPLIT.required + preferredPct * REQUIRED_VS_PREFERRED_SPLIT.preferred);
}

/**
 * Average evidence tier weight across every matched (non-missing) skill —
 * distinct from computeSkillMatchScore, which also folds in *how many*
 * required skills are present at all. This one answers "of the skills
 * that ARE present, how well is their presence actually demonstrated?".
 */
function computeKeywordEvidenceScore(requiredMatches, preferredMatches) {
  const present = [...requiredMatches, ...preferredMatches].filter((m) => m.status !== "missing");
  if (!present.length) return 60; // neutral default
  const total = present.reduce((sum, m) => {
    const tier = m.possibleStuffing ? "weak" : m.status;
    return sum + (EVIDENCE_LEVELS[tier]?.weight ?? 0);
  }, 0);
  return Math.round((total / present.length) * 100);
}

function computeStructureScore(sectionsDetected, expectedSections) {
  const present = expectedSections.filter((s) => sectionsDetected.includes(s));
  return expectedSections.length ? Math.round((present.length / expectedSections.length) * 100) : 100;
}

/**
 * Combine every sub-analysis into a final weighted score plus a full
 * per-category breakdown. Pure function of its inputs — same inputs
 * always produce the same score, by construction (no randomness, no LLM
 * call in this function).
 */
function calculateScore({ requiredMatches, preferredMatches, experienceMatch, responsibilityMatch, formatAnalysis, sectionsDetected, expectedSections, achievementQualityScore }, weightOverrides = {}) {
  const weights = { ...DEFAULT_WEIGHTS, ...weightOverrides };

  const skillMatchScore = computeSkillMatchScore(requiredMatches, preferredMatches);
  const experienceScore = experienceMatch.score;
  const responsibilityScore = responsibilityMatch.score == null ? 70 : responsibilityMatch.score; // neutral if JD had no extractable responsibilities
  const formattingScore = formatAnalysis.score;
  const structureScore = computeStructureScore(sectionsDetected, expectedSections);
  const keywordEvidenceScore = computeKeywordEvidenceScore(requiredMatches, preferredMatches);
  const writingQualityScore = achievementQualityScore;

  const categoryScores = {
    skillMatch: skillMatchScore,
    experienceMatch: experienceScore,
    responsibilityMatch: responsibilityScore,
    formatting: formattingScore,
    structure: structureScore,
    keywordEvidence: keywordEvidenceScore,
    writingQuality: writingQualityScore,
  };

  const weightSum = Object.values(weights).reduce((a, b) => a + b, 0) || 100;
  const rawTotal = Object.entries(weights).reduce((sum, [key, w]) => sum + (categoryScores[key] ?? 0) * w, 0);
  const atsScore = Math.round(rawTotal / weightSum) ; // normalizes even if weights don't sum to exactly 100

  return { atsScore: Math.max(0, Math.min(100, atsScore)), categoryScores, weights };
}

module.exports = { DEFAULT_WEIGHTS, REQUIRED_VS_PREFERRED_SPLIT, calculateScore, evidenceWeightedPercent, computeSkillMatchScore, computeKeywordEvidenceScore, computeStructureScore };
