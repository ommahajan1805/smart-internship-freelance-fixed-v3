const { significantWords, stem, ACTION_VERBS } = require("../utils/atsAnalyze");

const ACTION_VERBS_STEMMED = new Set(Array.from(ACTION_VERBS, stem));

/**
 * Deterministic overlap-based classification of how well the resume
 * demonstrates a single JD responsibility line. No LLM call — this is
 * intentionally a transparent bag-of-words + shared-action-verb heuristic
 * so every classification can be explained by showing the overlapping
 * terms, per the "explainable, reproducible" requirement.
 *
 * @param {string} responsibilityLine
 * @param {string} resumeText
 */
function matchResponsibility(responsibilityLine, resumeText) {
  const respWords = new Set(significantWords(responsibilityLine));
  const respStems = new Set(Array.from(respWords, stem));
  const resumeWords = new Set(significantWords(resumeText));
  const resumeStems = new Set(Array.from(resumeWords, stem));

  if (!respWords.size) {
    return { line: responsibilityLine, status: "NOT_FOUND", overlapPercent: 0, overlappingTerms: [], note: "Could not extract meaningful terms from this line." };
  }

  const overlappingTerms = Array.from(respWords).filter(
    (w) => resumeWords.has(w) || resumeStems.has(stem(w))
  );
  const overlapPercent = Math.round((overlappingTerms.length / respWords.size) * 100);

  const respFirstWord = responsibilityLine.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "");
  const sharesActionVerbClass =
    respFirstWord && (ACTION_VERBS.has(respFirstWord) || ACTION_VERBS_STEMMED.has(stem(respFirstWord)))
      ? resumeStems.has(stem(respFirstWord))
      : true; // if the JD line doesn't start with a recognizable verb, don't penalize for it

  let status;
  if (overlapPercent >= 60 && sharesActionVerbClass) status = "MATCHED";
  else if (overlapPercent >= 25) status = "PARTIALLY_MATCHED";
  else status = "NOT_FOUND";

  const note =
    status === "MATCHED"
      ? "Strong term overlap with the resume, including the responsibility's core action."
      : status === "PARTIALLY_MATCHED"
      ? "Some overlapping terms found, but not a strong or complete match."
      : "Little to no overlapping evidence found in the resume for this responsibility.";

  return { line: responsibilityLine, status, overlapPercent, overlappingTerms: overlappingTerms.slice(0, 8), note };
}

/**
 * @param {string[]} responsibilities
 * @param {string} resumeText
 */
function matchResponsibilities(responsibilities, resumeText) {
  const results = (responsibilities || []).map((line) => matchResponsibility(line, resumeText));
  const weights = { MATCHED: 1, PARTIALLY_MATCHED: 0.5, NOT_FOUND: 0 };
  const score = results.length
    ? Math.round((results.reduce((sum, r) => sum + weights[r.status], 0) / results.length) * 100)
    : null; // null (not 0) when the JD had no extractable responsibilities — nothing to penalize
  return { results, score };
}

module.exports = { matchResponsibility, matchResponsibilities };
