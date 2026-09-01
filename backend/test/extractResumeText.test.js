const PDFDocument = require("pdfkit");
const { extractResumeText, cleanExtractedText } = require("../src/utils/extractResumeText");

function makePdfBuffer(text) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.text(text);
    doc.end();
  });
}

describe("cleanExtractedText", () => {
  it("strips pdf-parse page-boundary markers", () => {
    const cleaned = cleanExtractedText("Some resume text\n\n-- 1 of 1 --\n\nMore text");
    expect(cleaned).not.toContain("-- 1 of 1 --");
    expect(cleaned).toContain("Some resume text");
    expect(cleaned).toContain("More text");
  });

  it("leaves ordinary lines untouched", () => {
    const cleaned = cleanExtractedText("Line one\nLine two\nLine three");
    expect(cleaned).toBe("Line one\nLine two\nLine three");
  });
});

describe("extractResumeText", () => {
  it("extracts real text from a generated PDF", async () => {
    const buffer = await makePdfBuffer("Jane Doe\njane@example.com\nBackend Engineer");
    const text = await extractResumeText({ mimetype: "application/pdf", originalname: "resume.pdf", buffer });
    expect(text).toContain("Jane Doe");
    expect(text).toContain("jane@example.com");
  });

  it("extracts text from a plain .txt resume", async () => {
    const text = await extractResumeText({ mimetype: "text/plain", originalname: "resume.txt", buffer: Buffer.from("Jane Doe\njane@example.com") });
    expect(text).toContain("Jane Doe");
    expect(text).toContain("jane@example.com");
  });

  it("rejects an unsupported file type", async () => {
    await expect(
      extractResumeText({ mimetype: "application/zip", originalname: "notes.zip", buffer: Buffer.from("hi") })
    ).rejects.toThrow();
  });

  it("throws (rather than crashing the process) on a corrupt/malformed PDF", async () => {
    const buffer = Buffer.from("this is not a real pdf file, just random bytes 12345");
    await expect(
      extractResumeText({ mimetype: "application/pdf", originalname: "fake.pdf", buffer })
    ).rejects.toThrow();
  });
});
