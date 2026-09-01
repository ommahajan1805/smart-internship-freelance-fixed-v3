const { parseResume } = require("./resumeParser");
const { analyzeJobDescription } = require("./jdAnalyzer");
const { matchSkills } = require("./skillMatcher");
const { matchExperience } = require("./experienceMatcher");
const { matchResponsibilities } = require("./responsibilityMatcher");
const { analyzeFormatting } = require("./formatAnalyzer");
const { detectRedFlags } = require("./redFlags");
const { calculateScore, DEFAULT_WEIGHTS } = require("./scoringEngine");
const { buildRecommendations } = require("./recommendationEngine");
const { analyzeAchievementQuality } = require("../utils/atsAnalyze");

const WEAK_VERBS = ["worked", "helped", "responsible for", "did", "assisted", "involved in", "participated in", "duties included"];

function detectWeakVerbUsage(resumeText) {
  const lower = resumeText.toLowerCase();
  return WEAK_VERBS.filter((v) => lower.includes(v));
}

/**
 * Full ATS Compatibility analysis pipeline:
 *   parse resume -> analyze JD -> match skills -> match experience ->
 *   match responsibilities -> analyze formatting -> detect red flags ->
 *   compute deterministic score -> build recommendations.
 *
 * Every step here is deterministic (no LLM call, no randomness) so the
 * same resume + same JD always produces the same report, per the
 * reproducibility requirement.
 *
 * @param {Object} input
 * @param {string} input.resumeText
 * @param {string} input.jobDescriptionText
 * @param {string} [input.jobTitle]
 * @param {number} [input.fileSizeBytes]
 * @param {Partial<typeof DEFAULT_WEIGHTS>} [input.weightOverrides]
 */
function analyzeResumeAgainstJob({ resumeText, jobDescriptionText, jobTitle = "", fileSizeBytes = 0, weightOverrides = {} }) {
  const parsedResume = parseResume(resumeText);
  const jd = analyzeJobDescription(jobDescriptionText, jobTitle);

  const skillMatches = matchSkills(jd, parsedResume);
  const experienceMatch = matchExperience(parsedResume, jd);
  const responsibilityMatch = matchResponsibilities(jd.responsibilities, parsedResume.fullText);
  const formatAnalysis = analyzeFormatting(resumeText, parsedResume.sectionsDetected, fileSizeBytes);
  const achievementQuality = analyzeAchievementQuality(resumeText);
  const weakVerbsFound = detectWeakVerbUsage(resumeText);

  // Section-completeness is role-aware in a limited, honest way: a senior
  // candidate (seniority signal from the JD, or 5+ years found on the
  // resume) isn't penalized for lacking a Projects section.
  const isSenior = jd.seniority === "senior" || (parsedResume.totalYearsExperience ?? 0) >= 5;
  const expectedSections = ["contact", "summary", "experience", "education", "skills", ...(isSenior ? [] : ["projects"])];
  const missingSections = expectedSections.filter((s) => !parsedResume.sectionsDetected.includes(s));

  const redFlags = detectRedFlags(parsedResume, skillMatches);
  if (weakVerbsFound.length) {
    redFlags.push({
      type: "weak_verbs",
      severity: "low",
      message: `Weak/passive phrasing detected (${weakVerbsFound.slice(0, 4).join(", ")}) — prefer specific action verbs like "developed", "led", "optimized", "automated".`,
    });
  }

  const scoreResult = calculateScore(
    {
      requiredMatches: skillMatches.required,
      preferredMatches: skillMatches.preferred,
      experienceMatch,
      responsibilityMatch,
      formatAnalysis,
      sectionsDetected: parsedResume.sectionsDetected,
      expectedSections,
      achievementQualityScore: achievementQuality.score,
    },
    weightOverrides
  );

  const { recommendations, potentialImprovement } = buildRecommendations({
    requiredMatches: skillMatches.required,
    preferredMatches: skillMatches.preferred,
    formatAnalysis,
    missingSections,
    achievementQuality,
    responsibilityMatch,
    weights: scoreResult.weights,
    currentScore: scoreResult.atsScore,
  });

  const fixTheseFirst = recommendations.filter((r) => r.severity === "critical" || r.severity === "high").slice(0, 5);

  // Human-readable explanation of the headline score, built from the
  // actual computed components — never from a free-form LLM guess.
  const explanationParts = [];
  const strongRequired = skillMatches.required.filter((m) => m.status === "demonstrated" || m.status === "contextuallyImplied").map((m) => m.label);
  const missingRequired = skillMatches.required.filter((m) => m.status === "missing").map((m) => m.label);
  if (strongRequired.length) explanationParts.push(`strongly demonstrates the required ${strongRequired.slice(0, 4).join(", ")}`);
  if (missingRequired.length) explanationParts.push(`is missing evidence for the required ${missingRequired.slice(0, 4).join(", ")}`);
  if (formatAnalysis.rating === "High Risk" || formatAnalysis.rating === "Potential Risk") {
    explanationParts.push(`has formatting that may be ${formatAnalysis.rating.toLowerCase()} for ATS parsing`);
  }
  const scoreExplanation = explanationParts.length
    ? `Your score is ${scoreResult.atsScore} because the resume ${explanationParts.join("; ")}.`
    : `Your score is ${scoreResult.atsScore} based on the weighted combination of skill match, experience match, responsibility match, formatting, structure, keyword evidence, and writing quality shown in the breakdown below.`;

  return {
    atsScore: scoreResult.atsScore,
    scoreLabel: scoreResult.atsScore >= 85 ? "Strong ATS Compatibility" : scoreResult.atsScore >= 65 ? "Good ATS Compatibility" : scoreResult.atsScore >= 45 ? "Moderate ATS Compatibility" : "Weak ATS Compatibility",
    scoreExplanation,
    categoryScores: scoreResult.categoryScores,
    weights: scoreResult.weights,

    resumeData: {
      contact: parsedResume.contact,
      sectionsDetected: parsedResume.sectionsDetected,
      skillsListed: parsedResume.skillsListed,
      experienceEntries: parsedResume.experienceEntries,
      educationEntries: parsedResume.educationEntries,
      totalYearsExperience: parsedResume.totalYearsExperience,
      summaryText: parsedResume.summaryText,
    },
    jobDescriptionData: {
      jobTitle: jd.jobTitle,
      seniority: jd.seniority,
      requiredSkillCount: jd.requiredSkills.length,
      preferredSkillCount: jd.preferredSkills.length,
      softSkills: jd.softSkills,
      experienceRequirement: jd.experienceRequirement,
      educationRequirements: jd.educationRequirements,
      responsibilityCount: jd.responsibilities.length,
      hadExplicitRequiredPreferredSplit: jd.hadExplicitRequiredPreferredSplit,
    },

    requiredSkills: {
      matches: skillMatches.required,
      matchedCount: skillMatches.required.filter((m) => m.status !== "missing").length,
      totalCount: skillMatches.required.length,
    },
    preferredSkills: {
      matches: skillMatches.preferred,
      matchedCount: skillMatches.preferred.filter((m) => m.status !== "missing").length,
      totalCount: skillMatches.preferred.length,
    },

    experienceMatch,
    responsibilityMatch,
    formatAnalysis,
    missingSections,
    achievementQuality,
    weakVerbsFound,
    redFlags,
    recommendations,
    fixTheseFirst,
    potentialImprovement,

    disclaimer:
      "This is an estimated ATS Compatibility Score based on resume parsing, job-description matching, formatting, skills, and experience signals. It does not represent the exact scoring behavior of any specific ATS platform (e.g. Workday, Greenhouse, Lever, Taleo) and does not guarantee how any real system or recruiter will evaluate this resume.",
  };
}

module.exports = { analyzeResumeAgainstJob, DEFAULT_WEIGHTS };
