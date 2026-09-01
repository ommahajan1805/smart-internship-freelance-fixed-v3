const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");

// pdf-parse inserts "-- N of M --" page-boundary markers between pages,
// which otherwise gets misread as resume content (e.g. a stray bullet line).
const PAGE_MARKER_RE = /^--\s*\d+\s+of\s+\d+\s*--$/i;

function cleanExtractedText(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => !PAGE_MARKER_RE.test(line.trim()))
    .join("\n");
}

async function extractResumeText(file) {
  if (file.mimetype === "application/pdf") {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return cleanExtractedText(result.text);
    } finally {
      await parser.destroy();
    }
  }
  if (
    file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.originalname.toLowerCase().endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return cleanExtractedText(result.value);
  }
  if (file.mimetype === "text/plain" || file.originalname.toLowerCase().endsWith(".txt")) {
    return cleanExtractedText(file.buffer.toString("utf8"));
  }
  const err = new Error("Unsupported file type. Upload a PDF, DOCX, or TXT resume.");
  err.statusCode = 400;
  err.code = "UNSUPPORTED_FILE_TYPE";
  throw err;
}

module.exports = { extractResumeText, cleanExtractedText };
