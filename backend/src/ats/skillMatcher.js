const { scanSkillMentions, groupMentionsBySkill } = require("./skillScanner");
const { classifySkillEvidence, EVIDENCE_LEVELS } = require("./evidenceClassifier");

const STUFFING_MENTION_THRESHOLD = 5; // raw mentions of one skill beyond this are suspicious
const STUFFING_MIN_DISTINCT_LINES = 2; // ...unless they're spread across multiple distinct contexts

/**
 * @typedef {Object} SkillMatchResult
 * @property {string} skillId
 * @property {string} label
 * @property {keyof EVIDENCE_LEVELS} status
 * @property {string} evidence - quoted resume line, or null
 * @property {string} reason
 * @property {number} mentionCount
 * @property {boolean} possibleStuffing
 */

/**
 * Match a list of JD skills (each `{id, label}`) against resume text,
 * returning evidence-classified results for each. Keyword-stuffing is
 * flagged (not silently "fixed") when a skill is repeated many times with
 * little distinct context — the scoring engine applies the actual
 * diminishing-returns penalty; this module just detects and reports it.
 *
 * @param {{id: string, label: string}[]} jdSkills
 * @param {string} resumeText
 * @param {(lineNumber: number) => boolean} isInSkillsSection
 * @returns {SkillMatchResult[]}
 */
function matchSkillList(jdSkills, resumeText, isInSkillsSection) {
  const resumeMentions = scanSkillMentions(resumeText);
  const bySkill = groupMentionsBySkill(resumeMentions);

  return jdSkills.map((skill) => {
    const mentions = bySkill.get(skill.id) || [];
    const evidence = classifySkillEvidence(mentions, isInSkillsSection);

    // Two independent stuffing signals: (a) many total mentions spread
    // across very few distinct lines/contexts, or (b) the skill repeated
    // several times within a single line (e.g. "Java Java Java Java") —
    // either alone is a legitimate red flag even if the other isn't met.
    const lineRepeatCounts = new Map();
    for (const m of mentions) {
      lineRepeatCounts.set(m.lineText, (lineRepeatCounts.get(m.lineText) || 0) + 1);
    }
    const maxRepeatsOnOneLine = Math.max(0, ...lineRepeatCounts.values());
    const possibleStuffing =
      (mentions.length > STUFFING_MENTION_THRESHOLD && (evidence.distinctLineCount || 0) < STUFFING_MIN_DISTINCT_LINES) ||
      maxRepeatsOnOneLine >= 3;

    return {
      skillId: skill.id,
      label: skill.label,
      status: evidence.level,
      evidence: evidence.evidenceLine,
      reason: evidence.reason,
      mentionCount: evidence.mentionCount,
      possibleStuffing,
    };
  });
}

/**
 * Build a section-membership predicate: true if a given (0-based) resume
 * line number falls within the resume's Skills/Technologies section, as
 * segmented by resumeParser.
 * @param {ReturnType<typeof import("./resumeParser").parseResume>} parsedResume
 */
function buildSkillsSectionPredicate(parsedResume, resumeText) {
  const skillsText = parsedResume.rawSections.skills;
  if (!skillsText || !skillsText.trim()) return () => false;

  const allLines = resumeText.split(/\r?\n/);
  const skillsLinesSet = new Set(
    skillsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
  );

  return (lineNumber) => {
    const line = (allLines[lineNumber] || "").trim();
    return line.length > 0 && skillsLinesSet.has(line);
  };
}

/**
 * Full skill-matching pass: required + preferred, each with evidence.
 * @param {ReturnType<typeof import("./jdAnalyzer").analyzeJobDescription>} jd
 * @param {ReturnType<typeof import("./resumeParser").parseResume>} parsedResume
 */
function matchSkills(jd, parsedResume) {
  const isInSkillsSection = buildSkillsSectionPredicate(parsedResume, parsedResume.fullText);
  const required = matchSkillList(jd.requiredSkills, parsedResume.fullText, isInSkillsSection);
  const preferred = matchSkillList(jd.preferredSkills, parsedResume.fullText, isInSkillsSection);
  return { required, preferred };
}

module.exports = { matchSkills, matchSkillList, buildSkillsSectionPredicate };
