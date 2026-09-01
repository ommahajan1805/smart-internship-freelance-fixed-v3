const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/;

/**
 * @typedef {Object} FormatIssue
 * @property {string} message
 * @property {"critical"|"high"|"medium"|"low"} severity
 */

/**
 * Grade how reliably an ATS is likely to parse this resume, based only on
 * signals available from extracted plain text (we don't have the original
 * layout/fonts/graphics — visual-only risks like icon usage or font choice
 * genuinely can't be checked this way, and this module says so rather than
 * guessing).
 *
 * @param {string} resumeText
 * @param {string[]} sectionsDetected
 * @param {number} fileSizeBytes
 * @returns {{ rating: "Excellent"|"Good"|"Potential Risk"|"High Risk", score: number, issues: FormatIssue[], unableToAssess: string[] }}
 */
function analyzeFormatting(resumeText, sectionsDetected, fileSizeBytes) {
  const text = String(resumeText || "");
  const textLength = text.trim().length;
  /** @type {FormatIssue[]} */
  const issues = [];

  if (!EMAIL_RE.test(text)) {
    issues.push({ message: "No email address could be found in the extracted text — if it's in a text box, header, or image, most ATS parsers will miss it too.", severity: "critical" });
  }
  if (!PHONE_RE.test(text)) {
    issues.push({ message: "No phone number could be found in the extracted text.", severity: "medium" });
  }
  if (textLength < 200) {
    issues.push({ message: "Very little text could be extracted — the file may be image-based/scanned, which most ATS software cannot read at all.", severity: "critical" });
  } else if (fileSizeBytes > 0 && textLength / fileSizeBytes < 0.002) {
    issues.push({ message: "Text density is unusually low for this file size — check that the file isn't a scanned image or doesn't rely heavily on text boxes/graphics for content.", severity: "high" });
  }
  if (textLength > 12000) {
    issues.push({ message: "Resume content is quite long — most ATS systems parse it fine, but consider trimming to what's most relevant for a typical 1-2 page resume.", severity: "low" });
  }

  const coreSections = ["experience", "education", "skills"];
  const missingCore = coreSections.filter((s) => !sectionsDetected.includes(s));
  if (missingCore.length) {
    issues.push({
      message: `Couldn't find a clearly labeled "${missingCore.join('", "')}" section heading — ATS software and recruiters both rely on standard section headers to categorize content.`,
      severity: "high",
    });
  }

  // Multi-column / table layout proxy: a normal single-column resume has
  // lines of varied, moderate length. A PDF extractor reading a
  // multi-column layout left-to-right often produces many short,
  // similarly-sized lines in a row.
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 20) {
    const shortLines = lines.filter((l) => l.length > 0 && l.length <= 3).length;
    if (shortLines / lines.length > 0.15) {
      issues.push({
        message: "Detected many very short lines, which can indicate a multi-column layout, tables, or heavy icon use — these often confuse ATS parsers that read left-to-right, top-to-bottom. A single-column layout is safest.",
        severity: "high",
      });
    }
  }

  // Inconsistent date formatting: several distinct date "shapes" used
  // across the resume is a mild readability/consistency risk.
  const dateShapes = new Set();
  if (/\b\d{4}\s*(-|–|—)\s*\d{4}\b/.test(text)) dateShapes.add("yyyy-yyyy");
  if (/\b[A-Z][a-z]{2,8}\.?\s+\d{4}\b/.test(text)) dateShapes.add("mon-yyyy");
  if (/\b\d{1,2}\/\d{4}\b/.test(text)) dateShapes.add("mm/yyyy");
  if (/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(text)) dateShapes.add("mm/dd/yyyy");
  if (dateShapes.size >= 3) {
    issues.push({ message: "Multiple different date formats appear to be used across the resume — using one consistent format helps both ATS parsing and readability.", severity: "low" });
  }

  const severityWeight = { critical: 30, high: 18, medium: 10, low: 5 };
  const penalty = issues.reduce((sum, i) => sum + severityWeight[i.severity], 0);
  const score = Math.max(0, 100 - penalty);

  let rating;
  if (score >= 90) rating = "Excellent";
  else if (score >= 70) rating = "Good";
  else if (score >= 45) rating = "Potential Risk";
  else rating = "High Risk";

  const unableToAssess = [
    "Font choice and size (only extracted text is available, not the original layout)",
    "Presence of icons/logos in place of text",
    "Whether contact info is placed inside a header/footer region",
  ];

  return { rating, score, issues, unableToAssess };
}

module.exports = { analyzeFormatting };
