const { COMMON_SKILLS, COMMON_SKILLS_LOWER } = require("./skillsTaxonomy");

const STOPWORDS = new Set(
  (
    "a an the and or but if while with without within into onto for of to in on at by from as is are was were " +
    "be been being this that these those it its it's you your we our they their he she his her them will would " +
    "can could should shall may might must not no yes do does did done have has had having so such than then " +
    "also about above below up down out over under again further here there when where why how all any both " +
    "each few more most other some own same too very just etc ability able experience years year strong good " +
    "skills work working team teams role roles job jobs company companies looking seeking candidate candidates " +
    "including include includes required requirement requirements preferred plus using use used"
  ).split(/\s+/)
);

const ACTION_VERBS = new Set(
  (
    "built led designed developed launched improved reduced increased created implemented optimized automated " +
    "managed shipped delivered architected refactored migrated scaled mentored coordinated analyzed resolved " +
    "streamlined drove owned spearheaded negotiated authored established generated grew accelerated " +
    "transformed executed directed organized presented trained supervised initiated pioneered restructured " +
    "consolidated devised engineered enhanced expanded facilitated forecasted formulated founded identified " +
    "influenced integrated introduced maintained modernized navigated overhauled partnered piloted"
  ).split(/\s+/)
);

const SECTION_PATTERNS = {
  contact: /\b(email|phone|linkedin|github)\b/i,
  summary: /\b(summary|objective|profile)\b/im,
  experience: /\b(experience|employment|work history)\b/im,
  education: /\b(education|academic)\b/im,
  skills: /\b(skills|technologies|technical skills)\b/im,
  projects: /\b(projects)\b/im,
  certifications: /\b(certifications?|licenses?)\b/im,
};

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d{1,3}[\s-]?)?\(?\d{3,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}/;
const YEARS_RE = /(\d{1,2})\+?\s*(?:years|yrs)/i;
const BULLET_PREFIX_RE = /^[•\-*‣▪●◦○]\s*/;

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s+.#-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter(Boolean);
}

function significantWords(text) {
  return tokenize(text).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

// Lightweight suffix-stripping stemmer. Not linguistically exhaustive, but
// collapses the common cases that were previously causing false negatives
// in keyword/skill matching (plurals, -ing, -ed) so "manage" on a resume
// still counts as a match for a job description that says "managing" or
// "managed", etc.
function stem(word) {
  let w = String(word || "");
  if (w.length > 6 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.length > 5 && w.endsWith("ied")) w = w.slice(0, -3) + "y";
  else if (w.length > 5 && (w.endsWith("ing") || w.endsWith("ers") || w.endsWith("ors"))) w = w.slice(0, -3);
  else if (w.length > 4 && (w.endsWith("ed") || w.endsWith("es") || w.endsWith("er") || w.endsWith("or"))) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) w = w.slice(0, -1);

  // Normalize a trailing "e" too, so a base form like "manage" and a
  // suffix-stripped conjugation like "managing" -> "manag" land on the same
  // stem instead of missing each other by one silent letter.
  if (w.length > 4 && w.endsWith("e") && !w.endsWith("ee")) w = w.slice(0, -1);

  return w;
}

function stemSet(tokens) {
  return new Set(Array.from(tokens, stem));
}

function extractKeywords(jobDescriptionText, limit = 25) {
  const words = significantWords(jobDescriptionText);
  const freq = new Map();
  for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}

function matchAgainstResume(candidates, resumeTokenSet, resumeStemSet) {
  const matched = [];
  const missing = [];
  for (const c of candidates) {
    const tokens = tokenize(c);
    // A candidate phrase counts as present if every one of its words
    // appears in the resume either verbatim or in stemmed form — this is
    // what lets "manages"/"managing"/"managed" on a resume satisfy a job
    // description that says "manage", and vice versa.
    const hit =
      tokens.length > 0 &&
      tokens.every((t) => resumeTokenSet.has(t) || (resumeStemSet && resumeStemSet.has(stem(t))));
    (hit ? matched : missing).push(c);
  }
  const total = candidates.length;
  const matchPercent = total ? Math.round((matched.length / total) * 100) : 0;
  return { matched, missing, matchPercent };
}

function detectSections(resumeText) {
  const detected = [];
  for (const [key, pattern] of Object.entries(SECTION_PATTERNS)) {
    if (pattern.test(resumeText)) detected.push(key);
  }
  return detected;
}

function detectFormattingWarnings(resumeText, sectionsDetected, fileSizeBytes) {
  const warnings = [];
  const textLength = resumeText.trim().length;

  if (!EMAIL_RE.test(resumeText)) {
    warnings.push("No email address detected — ATS systems may fail to extract your contact info.");
  }
  if (!PHONE_RE.test(resumeText)) {
    warnings.push("No phone number detected.");
  }
  if (textLength < 200) {
    warnings.push("Very little text could be extracted from this file — it may be image-based or scanned, which most ATS software cannot read.");
  } else if (fileSizeBytes > 0 && textLength / fileSizeBytes < 0.002) {
    warnings.push("Text density is unusually low for this file size — check that the file isn't a scanned image or heavily uses text boxes/graphics.");
  }
  if (textLength > 12000) {
    warnings.push("Resume content is quite long — consider trimming to what's most relevant for a typical 1-2 page resume.");
  }
  const coreSections = ["experience", "education", "skills"];
  const missingCore = coreSections.filter((s) => !sectionsDetected.includes(s));
  if (missingCore.length) {
    warnings.push(`Couldn't find a clearly labeled "${missingCore.join('", "')}" section — use standard section headers so ATS software can categorize your content.`);
  }

  // Crude proxy for tables/columns/icon-heavy layouts: a normal single-column
  // resume yields lines of varied, moderate length. Many short fixed-width
  // lines in a row (common when a PDF extractor reads a multi-column layout
  // left-to-right, row by row) is a signal worth flagging.
  const lines = resumeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 20) {
    const shortLines = lines.filter((l) => l.length > 0 && l.length <= 3).length;
    if (shortLines / lines.length > 0.15) {
      warnings.push("Detected many very short lines, which can indicate a multi-column layout, tables, or heavy icon use — these often confuse ATS parsers. A single-column layout is safest.");
    }
  }

  return warnings;
}

function detectExperienceYears(resumeText, jobDescriptionText) {
  const resumeYears = resumeText.match(YEARS_RE);
  const jdYears = jobDescriptionText.match(YEARS_RE);
  const resumeYearsFound = resumeYears ? Number(resumeYears[1]) : null;
  const jdYearsRequired = jdYears ? Number(jdYears[1]) : null;

  let note;
  let score = 70; // neutral default when there's nothing concrete to compare
  if (jdYearsRequired == null) {
    note = "The job description doesn't specify a required number of years of experience.";
  } else if (resumeYearsFound == null) {
    note = `The job asks for ${jdYearsRequired}+ years of experience, but no years-of-experience figure was found in the resume text.`;
    score = 40;
  } else if (resumeYearsFound >= jdYearsRequired) {
    note = `The job asks for ${jdYearsRequired}+ years; your resume mentions ${resumeYearsFound} years, which meets that bar.`;
    score = 100;
  } else {
    note = `The job asks for ${jdYearsRequired}+ years; your resume mentions ${resumeYearsFound} years, which is below that.`;
    score = 30;
  }

  return { resumeYearsFound, jdYearsRequired, note, score };
}

function detectTitleAlignment(resumeText, jobTitle) {
  if (!jobTitle || !jobTitle.trim()) {
    return { score: null, note: "No target job title was provided to compare against.", matchedWords: [] };
  }
  const jdWords = Array.from(new Set(significantWords(jobTitle)));
  const resumeWords = new Set(significantWords(resumeText));
  const matchedWords = jdWords.filter((w) => resumeWords.has(w));
  const score = jdWords.length ? Math.round((matchedWords.length / jdWords.length) * 100) : 70;
  const note =
    score >= 60
      ? "Your resume text closely reflects the target job title's language."
      : score > 0
      ? "Your resume only partially reflects the target job title's language."
      : "Your resume doesn't contain language matching the target job title — consider aligning your headline or most recent title if it's accurate.";
  return { score, note, matchedWords };
}

function detectBulletLines(resumeText) {
  return resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8 && BULLET_PREFIX_RE.test(l))
    .map((l) => l.replace(BULLET_PREFIX_RE, "").trim());
}

const ACTION_VERBS_STEMMED = stemSet(ACTION_VERBS);

function analyzeAchievementQuality(resumeText) {
  const bulletLines = detectBulletLines(resumeText);
  if (!bulletLines.length) {
    return {
      score: 40,
      bulletsFound: 0,
      strongBullets: 0,
      weakExamples: [],
      note: "No clearly bulleted achievement lines were detected. Using bullet points (•) with action verbs and metrics for experience/project highlights helps both ATS parsing and human readability.",
    };
  }

  let strong = 0;
  const weakExamples = [];
  for (const line of bulletLines) {
    const firstWord = line.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "");
    // Accept the base form ("led") as well as conjugated forms the stemmer
    // reduces to the same root ("leading", "leads") — previously only the
    // exact base verb counted, which undercounted a lot of real bullets.
    const hasVerb = ACTION_VERBS.has(firstWord) || (firstWord && ACTION_VERBS_STEMMED.has(stem(firstWord)));
    const hasNumber = /\d/.test(line);
    if (hasVerb && hasNumber) {
      strong += 1;
    } else if (weakExamples.length < 5) {
      weakExamples.push({ text: line, hasActionVerb: hasVerb, hasNumber });
    }
  }

  const score = Math.round((strong / bulletLines.length) * 100);
  const note =
    score >= 70
      ? "Most of your bullet points use strong action verbs and include numbers."
      : score >= 40
      ? "Some bullet points could be stronger — start with an action verb and quantify the impact where possible."
      : "Most bullet points are missing an action verb, a quantified result, or both.";

  return { score, bulletsFound: bulletLines.length, strongBullets: strong, weakExamples, note };
}

function buildSuggestions({ keywordMatch, skillsMatch, sectionsDetected, formattingWarnings, achievementQuality, titleAlignment }) {
  const suggestions = [];

  for (const w of formattingWarnings) {
    suggestions.push({ type: "formatting", category: "atsReadability", severity: "critical", message: w });
  }

  const coreSections = ["contact", "summary", "experience", "education", "skills"];
  const missingCore = coreSections.filter((s) => !sectionsDetected.includes(s));
  for (const s of missingCore) {
    suggestions.push({
      type: "structure",
      category: "resumeStructure",
      severity: s === "summary" ? "medium" : "high",
      message: `Add a clearly labeled "${s}" section — ATS software and recruiters both look for standard section headers.`,
    });
  }

  if (skillsMatch.missing.length) {
    suggestions.push({
      type: "skills",
      category: "skillsAlignment",
      severity: "high",
      message: `The job description mentions these skills that weren't found in your resume: ${skillsMatch.missing.slice(0, 8).join(", ")}. Add them only if they genuinely apply to you.`,
    });
  }

  if (keywordMatch.missing.length) {
    suggestions.push({
      type: "keywords",
      category: "keywordAlignment",
      severity: "medium",
      message: `Consider working these frequently-used terms from the job description into your resume where accurate: ${keywordMatch.missing.slice(0, 8).join(", ")}.`,
    });
  }

  if (achievementQuality.bulletsFound === 0) {
    suggestions.push({
      type: "achievements",
      category: "achievementQuality",
      severity: "high",
      message: achievementQuality.note,
    });
  } else if (achievementQuality.weakExamples.length) {
    const ex = achievementQuality.weakExamples[0];
    suggestions.push({
      type: "achievements",
      category: "achievementQuality",
      severity: "medium",
      message: `Strengthen bullet points like "${ex.text}" — ${!ex.hasActionVerb ? "start with an action verb" : ""}${
        !ex.hasActionVerb && !ex.hasNumber ? " and " : ""
      }${!ex.hasNumber ? "add a number to quantify the impact" : ""}.`,
      before: ex.text,
    });
  }

  if (titleAlignment.score != null && titleAlignment.score < 40) {
    suggestions.push({
      type: "title",
      category: "experienceRelevance",
      severity: "low",
      message: titleAlignment.note,
    });
  }

  suggestions.push({
    type: "bullet-example",
    category: "achievementQuality",
    severity: "low",
    message: "Strengthen bullet points by starting with an action verb and including a number.",
    before: "Worked on backend features for the product.",
    after: "Built and shipped 5 backend features, reducing average API response time by 30%.",
  });

  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 };
  return suggestions.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}

const CATEGORY_WEIGHTS = {
  keywordAlignment: 0.2,
  skillsAlignment: 0.25,
  experienceRelevance: 0.15,
  resumeStructure: 0.15,
  achievementQuality: 0.15,
  atsReadability: 0.1,
};

function analyzeResume({ resumeText, jobDescriptionText, jobTitle = "", fileSizeBytes = 0 }) {
  const resumeTokens = tokenize(resumeText);
  const resumeTokenSet = new Set(resumeTokens);
  const resumeStemSet = stemSet(resumeTokens);
  const sectionsDetected = detectSections(resumeText);

  const keywords = extractKeywords(jobDescriptionText, 25);
  const keywordMatch = matchAgainstResume(keywords, resumeTokenSet, resumeStemSet);

  const jdSkills = COMMON_SKILLS.filter((s, i) => jobDescriptionText.toLowerCase().includes(COMMON_SKILLS_LOWER[i]));
  const skillsMatch = matchAgainstResume(jdSkills, resumeTokenSet, resumeStemSet);

  const formattingWarnings = detectFormattingWarnings(resumeText, sectionsDetected, fileSizeBytes);
  const experienceYears = detectExperienceYears(resumeText, jobDescriptionText);
  const titleAlignment = detectTitleAlignment(resumeText, jobTitle);
  const achievementQuality = analyzeAchievementQuality(resumeText);

  const coreSections = ["contact", "summary", "experience", "education", "skills"];
  const structureScore = Math.round((sectionsDetected.filter((s) => coreSections.includes(s)).length / coreSections.length) * 100);

  const readabilityScore = Math.max(0, 100 - formattingWarnings.length * 20);

  const experienceScore =
    titleAlignment.score != null ? Math.round((experienceYears.score + titleAlignment.score) / 2) : experienceYears.score;

  const categories = {
    keywordAlignment: {
      label: "Keyword Alignment",
      score: keywordMatch.matchPercent,
      explanation: "How many frequently-used terms from the job description also appear in your resume.",
      matched: keywordMatch.matched,
      missing: keywordMatch.missing,
    },
    skillsAlignment: {
      label: "Skills Alignment",
      score: skillsMatch.matchPercent,
      explanation: "How many specific skills the job description asks for are present in your resume.",
      matched: skillsMatch.matched,
      missing: skillsMatch.missing,
    },
    experienceRelevance: {
      label: "Experience Relevance",
      score: experienceScore,
      explanation: "Whether your years of experience meet what's asked for, and whether your resume's language matches the target job title.",
      yearsNote: experienceYears.note,
      titleNote: titleAlignment.note,
    },
    resumeStructure: {
      label: "Resume Structure",
      score: structureScore,
      explanation: "Whether standard resume sections (contact, summary, experience, education, skills) are clearly present.",
      sectionsDetected,
      missingSections: coreSections.filter((s) => !sectionsDetected.includes(s)),
    },
    achievementQuality: {
      label: "Achievement Quality",
      score: achievementQuality.score,
      explanation: "Whether your bullet points use strong action verbs and quantify impact with numbers.",
      bulletsFound: achievementQuality.bulletsFound,
      strongBullets: achievementQuality.strongBullets,
      note: achievementQuality.note,
    },
    atsReadability: {
      label: "ATS Readability",
      score: readabilityScore,
      explanation: "Whether the file's formatting (contact info detectable, no scanned images, no multi-column/table layout) is ATS-friendly.",
      warnings: formattingWarnings,
    },
  };

  const atsScore = Math.round(
    Object.entries(CATEGORY_WEIGHTS).reduce((sum, [key, weight]) => sum + categories[key].score * weight, 0)
  );

  const suggestions = buildSuggestions({ keywordMatch, skillsMatch, sectionsDetected, formattingWarnings, achievementQuality, titleAlignment });
  const fixTheseFirst = suggestions.filter((s) => s.severity === "critical" || s.severity === "high").slice(0, 5);

  return {
    atsScore,
    categories,
    keywordMatch,
    skillsMatch,
    experienceMatch: { resumeYearsFound: experienceYears.resumeYearsFound, jdYearsRequired: experienceYears.jdYearsRequired, note: experienceYears.note },
    titleAlignment,
    sectionsDetected,
    formattingWarnings,
    achievementQuality,
    suggestions,
    fixTheseFirst,
  };
}

module.exports = { analyzeResume, tokenize, stem, stemSet, significantWords, detectSections, detectFormattingWarnings, analyzeAchievementQuality, detectTitleAlignment, detectBulletLines, ACTION_VERBS, STOPWORDS };
