const { scanSkillMentions } = require("./skillScanner");
const { BY_ID } = require("./skillTaxonomy");
const { significantWords, detectBulletLines } = require("../utils/atsAnalyze");

const REQUIRED_HEADER_RE = /\b(requirements?|required qualifications?|must[\s-]have|minimum qualifications?|what you'?ll need|you have)\b/i;
const PREFERRED_HEADER_RE = /\b(preferred|nice[\s-]to[\s-]have|bonus|good to have|pluses?|preferred qualifications?)\b/i;
const RESPONSIBILITIES_HEADER_RE = /\b(responsibilities|what you'?ll do|key duties|duties|role overview|day[\s-]to[\s-]day)\b/i;

const YEARS_REQ_RE = /(\d{1,2})\+?\s*(?:-|to)?\s*(\d{1,2})?\+?\s*(?:years?|yrs?)\b[^.]{0,40}?(?:of\s+)?([a-z][a-z0-9+#. ]{2,40})?/gi;

const SENIORITY_PATTERNS = [
  { level: "intern", re: /\bintern(ship)?\b/i },
  { level: "junior", re: /\b(junior|entry[\s-]level|associate|jr\.?)\b/i },
  { level: "mid", re: /\b(mid[\s-]level|intermediate)\b/i },
  { level: "senior", re: /\b(senior|sr\.?|lead|staff|principal)\b/i },
];

const DEGREE_RE = /\b(bachelor'?s?|master'?s?|b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|phd|ph\.?d\.?|associate'?s?)\b[^.]{0,60}/gi;

const SOFT_SKILL_HINTS = ["communication", "leadership", "teamwork", "collaboration", "problem solving", "problem-solving", "time management", "mentoring", "adaptability", "ownership"];

/**
 * Split JD text into a required-oriented segment and a preferred-oriented
 * segment using explicit section headers when present. If no such headers
 * exist, the whole JD is treated as the "required" segment — most short
 * JDs don't separate the two, and it's safer to treat an unlabeled skill
 * mention as required (matching it stricter) than to silently downgrade it.
 * @param {string} jdText
 */
function splitRequiredPreferred(jdText) {
  const lines = jdText.split(/\r?\n/);
  let mode = "required";
  const required = [];
  const preferred = [];
  for (const line of lines) {
    if (PREFERRED_HEADER_RE.test(line) && line.trim().length < 60) {
      mode = "preferred";
      continue;
    }
    if (REQUIRED_HEADER_RE.test(line) && line.trim().length < 60) {
      mode = "required";
      continue;
    }
    (mode === "preferred" ? preferred : required).push(line);
  }
  return { requiredText: required.join("\n"), preferredText: preferred.join("\n") };
}

function extractResponsibilities(jdText) {
  const lines = jdText.split(/\r?\n/);
  let inResp = false;
  const respLines = [];
  for (const line of lines) {
    if (RESPONSIBILITIES_HEADER_RE.test(line) && line.trim().length < 60) {
      inResp = true;
      continue;
    }
    if (inResp && /^[A-Z][a-zA-Z /&]{2,40}:?$/.test(line.trim()) && line.trim().length < 40 && !line.trim().startsWith("-")) {
      // looks like the start of a different section heading — stop
      if (!/^(design|develop|build|lead|own|write|collaborate|manage|create|maintain|support|analyze|implement)/i.test(line.trim())) {
        inResp = false;
      }
    }
    if (inResp) respLines.push(line);
  }
  const bulletResp = detectBulletLines(respLines.join("\n"));
  if (bulletResp.length) return bulletResp;

  // Fallback: no explicit "Responsibilities" section found — treat any
  // bulleted line in the whole JD as a candidate responsibility.
  return detectBulletLines(jdText);
}

function extractExperienceRequirement(jdText) {
  const matches = [];
  let m;
  YEARS_REQ_RE.lastIndex = 0;
  while ((m = YEARS_REQ_RE.exec(jdText))) {
    const low = Number(m[1]);
    const high = m[2] ? Number(m[2]) : null;
    const context = (m[3] || "").trim();
    matches.push({ minYears: low, maxYears: high, context, raw: m[0].trim() });
  }
  if (!matches.length) return null;
  // Use the first/most prominent mention as the primary requirement.
  return matches[0];
}

function extractSeniority(jdText, jobTitle) {
  const haystack = `${jobTitle || ""} ${jdText.slice(0, 500)}`;
  for (const { level, re } of SENIORITY_PATTERNS) {
    if (re.test(haystack)) return level;
  }
  return "unspecified";
}

function extractEducationRequirements(jdText) {
  const matches = jdText.match(DEGREE_RE) || [];
  return Array.from(new Set(matches.map((s) => s.trim())));
}

function extractSoftSkills(jdText) {
  const lower = jdText.toLowerCase();
  return SOFT_SKILL_HINTS.filter((s) => lower.includes(s));
}

/**
 * Analyze a job description into structured requirements.
 * @param {string} jdText
 * @param {string} [jobTitle]
 */
function analyzeJobDescription(jdText, jobTitle = "") {
  const text = String(jdText || "");
  const { requiredText, preferredText } = splitRequiredPreferred(text);

  const allMentions = scanSkillMentions(text);
  const requiredIds = new Set(scanSkillMentions(requiredText).map((m) => m.skillId));
  const preferredIdsRaw = new Set(scanSkillMentions(preferredText).map((m) => m.skillId));
  // A skill only counts as "preferred" if it doesn't also show up in the
  // required segment (required takes precedence when a JD mentions the
  // same skill in both places).
  const preferredIds = new Set(Array.from(preferredIdsRaw).filter((id) => !requiredIds.has(id)));

  const technicalRequired = Array.from(requiredIds)
    .map((id) => BY_ID.get(id))
    .filter((s) => s && s.category !== "softskill");
  const technicalPreferred = Array.from(preferredIds)
    .map((id) => BY_ID.get(id))
    .filter((s) => s && s.category !== "softskill");
  const softSkillIds = Array.from(new Set([...requiredIds, ...preferredIds]))
    .map((id) => BY_ID.get(id))
    .filter((s) => s && s.category === "softskill");

  const responsibilities = extractResponsibilities(text);
  const experienceRequirement = extractExperienceRequirement(text);
  const seniority = extractSeniority(text, jobTitle);
  const educationRequirements = extractEducationRequirements(text);
  const softSkillKeywords = extractSoftSkills(text);

  const softSkillsDeduped = [];
  const seenSoftSkillsLower = new Set();
  for (const s of [...softSkillIds.map((s) => s.label), ...softSkillKeywords]) {
    const key = s.toLowerCase();
    if (!seenSoftSkillsLower.has(key)) {
      seenSoftSkillsLower.add(key);
      softSkillsDeduped.push(s);
    }
  }

  return {
    jobTitle: jobTitle || null,
    seniority,
    requiredSkills: technicalRequired,
    preferredSkills: technicalPreferred,
    softSkills: softSkillsDeduped,
    experienceRequirement,
    educationRequirements,
    responsibilities,
    allSkillMentions: allMentions,
    hadExplicitRequiredPreferredSplit: PREFERRED_HEADER_RE.test(text) || REQUIRED_HEADER_RE.test(text),
  };
}

module.exports = { analyzeJobDescription, splitRequiredPreferred, extractResponsibilities, extractExperienceRequirement, extractSeniority };
