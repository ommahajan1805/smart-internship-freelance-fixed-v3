const { ACTION_VERBS, stem } = require("../utils/atsAnalyze");

const ACTION_VERBS_STEMMED = new Set(Array.from(ACTION_VERBS, stem));

const WEAK_PATTERNS = /\b(familiar with|exposure to|interested in|basic knowledge of|basic understanding of|learning|beginner|some knowledge|introductory)\b/i;

/**
 * Evidence strength levels, weakest to strongest, with a numeric weight
 * used by the scoring engine. "missing" is not produced here — callers
 * treat a skill with zero mentions as missing.
 */
const EVIDENCE_LEVELS = {
  demonstrated: { weight: 1.0, label: "Demonstrated" },
  contextuallyImplied: { weight: 0.8, label: "Contextually implied" },
  mentioned: { weight: 0.55, label: "Mentioned" },
  weak: { weight: 0.3, label: "Weak familiarity" },
  missing: { weight: 0, label: "Missing" },
};

/**
 * Classify how strongly a single line of resume text demonstrates a skill.
 * This is intentionally a small set of transparent, explainable rules
 * (no ML) so every classification can be justified by quoting the line.
 *
 * @param {string} lineText
 * @param {boolean} inSkillsSection - true if this line falls inside a
 *   bare "Skills"/"Technologies" list section rather than an
 *   experience/project narrative section
 * @returns {{level: keyof EVIDENCE_LEVELS, reason: string}}
 */
function classifyLine(lineText, inSkillsSection) {
  const line = String(lineText || "");

  if (WEAK_PATTERNS.test(line)) {
    return { level: "weak", reason: "Phrased as familiarity/interest rather than applied experience." };
  }

  const words = line.toLowerCase().split(/\s+/).filter(Boolean);
  const hasActionVerb = words.some((w) => {
    const cleaned = w.replace(/[^a-z]/g, "");
    return cleaned && (ACTION_VERBS.has(cleaned) || ACTION_VERBS_STEMMED.has(stem(cleaned)));
  });

  if (!inSkillsSection && hasActionVerb) {
    return { level: "demonstrated", reason: "Appears in a narrative line with an action verb describing applied work." };
  }

  if (!inSkillsSection) {
    return {
      level: "contextuallyImplied",
      reason: "Appears in an experience/project description without an explicit action verb on the same line.",
    };
  }

  return { level: "mentioned", reason: "Listed in a skills/technologies list without narrative evidence." };
}

const LEVEL_RANK = { demonstrated: 4, contextuallyImplied: 3, mentioned: 2, weak: 1, missing: 0 };

/**
 * Given all mention-lines for one skill, pick the strongest evidence found
 * and keep the line that justifies it.
 * @param {{lineText: string, lineNumber: number}[]} mentionLines
 * @param {(lineNumber: number) => boolean} isInSkillsSection
 */
function classifySkillEvidence(mentionLines, isInSkillsSection) {
  if (!mentionLines || !mentionLines.length) {
    return { level: "missing", reason: "No mention found in the resume.", evidenceLine: null, mentionCount: 0 };
  }

  let best = null;
  const seenLines = new Set();
  for (const m of mentionLines) {
    seenLines.add(m.lineText);
    const { level, reason } = classifyLine(m.lineText, isInSkillsSection(m.lineNumber));
    if (!best || LEVEL_RANK[level] > LEVEL_RANK[best.level]) {
      best = { level, reason, evidenceLine: m.lineText };
    }
  }

  return { ...best, mentionCount: mentionLines.length, distinctLineCount: seenLines.size };
}

module.exports = { EVIDENCE_LEVELS, LEVEL_RANK, classifyLine, classifySkillEvidence };
