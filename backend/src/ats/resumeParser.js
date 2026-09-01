const { tokenize, detectBulletLines } = require("../utils/atsAnalyze");
const { scanSkillMentions } = require("./skillScanner");

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/;
const LINKEDIN_RE = /(https?:\/\/)?(www\.)?linkedin\.com\/[a-z0-9_\-/.]+/i;
const GITHUB_RE = /(https?:\/\/)?(www\.)?github\.com\/[a-z0-9_\-/.]+/i;
const PORTFOLIO_RE = /\b[a-z0-9-]+\.(dev|me|io|com|xyz|design|site|app)(\/[a-z0-9_\-/.]*)?/gi;
const DATE_RANGE_RE =
  /((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?(\d{4})\s*(-|–|—|to)\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*)?(\d{4}|present|current|now)/i;
const YEAR_RE = /\b(19|20)\d{2}\b/;

// Section header synonyms -> canonical key. Matched against a WHOLE
// trimmed line (case-insensitive), so a line has to be *just* a header,
// not a sentence that happens to contain the word.
const SECTION_HEADER_SYNONYMS = {
  summary: ["summary", "professional summary", "objective", "career objective", "profile", "about", "about me"],
  experience: [
    "experience", "work experience", "professional experience", "employment", "employment history",
    "career history", "work history", "relevant experience",
  ],
  education: ["education", "academic background", "academics", "educational background"],
  skills: ["skills", "technical skills", "core competencies", "technologies", "skills & technologies", "competencies"],
  projects: ["projects", "personal projects", "academic projects", "key projects"],
  certifications: ["certifications", "certificates", "licenses", "licenses & certifications"],
  achievements: ["achievements", "accomplishments", "honors", "honors & awards"],
  awards: ["awards", "awards & honors"],
  publications: ["publications", "research", "research publications"],
  languages: ["languages", "language proficiency"],
};

const HEADER_LOOKUP = new Map();
for (const [key, variants] of Object.entries(SECTION_HEADER_SYNONYMS)) {
  for (const v of variants) HEADER_LOOKUP.set(v, key);
}

function normalizeHeaderLine(line) {
  return line
    .trim()
    .toLowerCase()
    .replace(/[:.\-–—]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Split resume text into { key: rawSectionText } blocks, plus a
 * `preamble` block for everything before the first recognized header
 * (typically the contact line and/or summary).
 * @param {string} resumeText
 */
function segmentSections(resumeText) {
  const lines = String(resumeText || "").split(/\r?\n/);
  /** @type {{key: string, headerLine: number, lines: string[]}[]} */
  const blocks = [];
  let current = { key: "preamble", headerLine: -1, lines: [] };
  blocks.push(current);

  lines.forEach((line, i) => {
    const norm = normalizeHeaderLine(line);
    // A header line is short and matches a known synonym exactly, OR is
    // in ALL CAPS and matches loosely (common in resumes that style
    // section titles in caps without extra words).
    const isKnown = HEADER_LOOKUP.has(norm);
    if (isKnown && line.trim().length <= 40) {
      current = { key: HEADER_LOOKUP.get(norm), headerLine: i, lines: [] };
      blocks.push(current);
    } else {
      current.lines.push(line);
    }
  });

  /** @type {Record<string, {text: string, lineOffset: number}>} */
  const sections = {};
  for (const b of blocks) {
    const text = b.lines.join("\n");
    if (!sections[b.key]) sections[b.key] = { text: "", lineOffset: b.headerLine + 1 };
    // A section key can legitimately appear more than once (rare); merge.
    sections[b.key].text = sections[b.key].text ? `${sections[b.key].text}\n${text}` : text;
  }
  return sections;
}

function extractContactInfo(resumeText, preambleText) {
  const searchText = `${preambleText}\n${resumeText.slice(0, 800)}`; // contact info is almost always near the top
  const email = searchText.match(EMAIL_RE)?.[0] || null;
  const phone = searchText.match(PHONE_RE)?.[0]?.trim() || null;
  const linkedin = searchText.match(LINKEDIN_RE)?.[0] || null;
  const github = searchText.match(GITHUB_RE)?.[0] || null;

  // Find a portfolio-looking URL that isn't actually part of the email
  // address or the linkedin/github URLs already captured (a naive regex
  // match on "jane@example.com" would otherwise pick up "example.com" as
  // if it were a separate portfolio link).
  let portfolio = null;
  const emailSpan = email ? [searchText.indexOf(email), searchText.indexOf(email) + email.length] : null;
  PORTFOLIO_RE.lastIndex = 0;
  let pm;
  while ((pm = PORTFOLIO_RE.exec(searchText))) {
    const [ms, me] = [pm.index, pm.index + pm[0].length];
    const withinEmail = emailSpan && ms >= emailSpan[0] && me <= emailSpan[1];
    const isKnownSocial = /linkedin\.com|github\.com/i.test(pm[0]);
    if (!withinEmail && !isKnownSocial) {
      portfolio = pm[0];
      break;
    }
  }

  // Name: best-effort — first non-empty line of the resume that isn't
  // itself contact info and doesn't look like a sentence (no 4+ words).
  const firstLines = resumeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5);
  let name = null;
  for (const line of firstLines) {
    if (EMAIL_RE.test(line) || PHONE_RE.test(line) || LINKEDIN_RE.test(line) || GITHUB_RE.test(line)) continue;
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 5 && !/[.,;:]{1}/.test(line) && line.length <= 60) {
      name = line;
      break;
    }
  }

  // Location: a line near the top containing a comma-separated
  // City, State/Country pattern, without an @ or digit-heavy phone shape.
  let location = null;
  for (const line of firstLines) {
    if (EMAIL_RE.test(line) || PHONE_RE.test(line)) continue;
    const m = line.match(/\b([A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+)*),\s?([A-Z]{2}|[A-Z][a-zA-Z]+)\b/);
    if (m) {
      location = m[0];
      break;
    }
  }

  return { name, email, phone, location, linkedin, github, portfolio };
}

/**
 * Best-effort split of an experience/education block into individual
 * entries, anchored on lines that contain a recognizable date range.
 * Each entry keeps its raw lines so nothing is silently discarded, and a
 * `confidence` flag marks title/company extraction that's a guess rather
 * than a clean parse.
 */
const BULLET_PREFIX_RE = /^[\u2022\-*\u2023\u25aa\u25cf\u25e6\u25cb]\s*/;

function extractEntries(blockText) {
  const lines = blockText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];

  const anchorIdx = [];
  lines.forEach((l, i) => {
    if (DATE_RANGE_RE.test(l)) anchorIdx.push(i);
  });

  if (!anchorIdx.length) {
    // No date ranges found at all — return the whole block as one
    // low-confidence entry rather than pretending we identified entries.
    return [
      {
        title: null,
        company: null,
        dateRange: null,
        raw: lines.join("\n"),
        bullets: detectBulletLines(blockText),
        confidence: "low",
      },
    ];
  }

  const entries = [];
  let claimedUpTo = 0; // exclusive end index already consumed by the previous entry

  for (let i = 0; i < anchorIdx.length; i++) {
    const a = anchorIdx[i];
    const nextAnchor = i + 1 < anchorIdx.length ? anchorIdx[i + 1] : null;

    // Header lookback: up to 2 lines immediately before the date line that
    // aren't themselves a bullet or another date line (title/company).
    let headStart = a;
    for (let j = a - 1; j >= Math.max(claimedUpTo, a - 2); j--) {
      if (BULLET_PREFIX_RE.test(lines[j]) || DATE_RANGE_RE.test(lines[j])) break;
      headStart = j;
    }

    // Trailing bullets/content: everything after the date line up to (but
    // not including) the next entry's own header lookback window, so a
    // bullet always attaches to the job whose date line precedes it.
    const scanLimit = nextAnchor !== null ? nextAnchor : lines.length;
    let tailEnd = a + 1;
    for (let j = a + 1; j < scanLimit; j++) {
      if (nextAnchor !== null && j >= nextAnchor - 2 && !BULLET_PREFIX_RE.test(lines[j])) {
        // Looks like the next entry's title/company line rather than this
        // entry's trailing content — stop before it.
        break;
      }
      tailEnd = j + 1;
    }

    const sliceLines = lines.slice(headStart, tailEnd);
    const dateMatch = lines[a].match(DATE_RANGE_RE);
    const headerCandidates = sliceLines.filter((l) => !DATE_RANGE_RE.test(l) && !BULLET_PREFIX_RE.test(l)).slice(0, 2);

    let title = null;
    let company = null;
    if (headerCandidates.length) {
      const headerLine = headerCandidates[0];
      const sep = headerLine.match(/\s[-|@]\s|\sat\s|,\s/);
      if (sep) {
        const parts = headerLine.split(sep[0]);
        title = parts[0]?.trim() || null;
        company = parts[1]?.trim() || null;
      } else {
        title = headerLine.trim();
        company = headerCandidates[1]?.trim() || null;
      }
    }

    entries.push({
      title,
      company,
      dateRange: dateMatch ? dateMatch[0].trim() : null,
      raw: sliceLines.join("\n"),
      bullets: detectBulletLines(sliceLines.join("\n")),
      confidence: title && company ? "medium" : "low",
    });

    claimedUpTo = tailEnd;
  }
  return entries;
}

/**
 * Parse resume text into structured data. This never invents content —
 * every field is either directly extracted or left null/empty, and
 * `rawSections` always preserves the original text per section so nothing
 * is lost even where structured extraction is uncertain.
 *
 * @param {string} resumeText
 */
function parseResume(resumeText) {
  const text = String(resumeText || "");
  const sections = segmentSections(text);
  const preambleText = sections.preamble?.text || "";
  const contact = extractContactInfo(text, preambleText);

  const summaryText = (sections.summary?.text || "").trim();
  const skillsSectionText = (sections.skills?.text || "").trim();
  const experienceText = (sections.experience?.text || "").trim();
  const educationText = (sections.education?.text || "").trim();
  const projectsText = (sections.projects?.text || "").trim();
  const certificationsText = (sections.certifications?.text || "").trim();
  const achievementsText = [(sections.achievements?.text || ""), (sections.awards?.text || "")]
    .filter(Boolean)
    .join("\n")
    .trim();
  const languagesText = (sections.languages?.text || "").trim();
  const publicationsText = (sections.publications?.text || "").trim();

  const skillsListed = skillsSectionText
    ? scanSkillMentions(skillsSectionText).map((m) => m.label)
    : [];

  const experienceEntries = experienceText ? extractEntries(experienceText) : [];
  const educationEntries = educationText ? extractEntries(educationText) : [];

  // Total years of experience: sum non-overlapping year spans found across
  // experience date ranges. This is a heuristic (assumes roles don't
  // overlap); when it can't find any date range it reports null rather
  // than guessing.
  let totalYearsExperience = null;
  const years = [];
  for (const e of experienceEntries) {
    if (!e.dateRange) continue;
    const nums = e.dateRange.match(/\d{4}/g);
    const isPresent = /present|current|now/i.test(e.dateRange);
    if (nums && nums.length >= 1) {
      const startY = Number(nums[0]);
      const endY = isPresent ? new Date().getFullYear() : Number(nums[nums.length - 1] || nums[0]);
      if (endY >= startY) years.push([startY, endY]);
    }
  }
  if (years.length) {
    years.sort((a, b) => a[0] - b[0]);
    let merged = [];
    for (const [s, e] of years) {
      if (merged.length && s <= merged[merged.length - 1][1]) {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
      } else {
        merged.push([s, e]);
      }
    }
    totalYearsExperience = merged.reduce((sum, [s, e]) => sum + (e - s), 0);
  }

  const sectionsDetected = Object.keys(sections).filter((k) => k !== "preamble" && sections[k].text.trim());
  if (contact.email || contact.phone) sectionsDetected.push("contact");

  return {
    contact,
    summaryText,
    sectionsDetected,
    rawSections: {
      preamble: preambleText,
      summary: summaryText,
      skills: skillsSectionText,
      experience: experienceText,
      education: educationText,
      projects: projectsText,
      certifications: certificationsText,
      achievements: achievementsText,
      languages: languagesText,
      publications: publicationsText,
    },
    skillsListed,
    experienceEntries,
    educationEntries,
    totalYearsExperience,
    fullText: text,
  };
}

module.exports = { parseResume, segmentSections, extractContactInfo, extractEntries, SECTION_HEADER_SYNONYMS };
