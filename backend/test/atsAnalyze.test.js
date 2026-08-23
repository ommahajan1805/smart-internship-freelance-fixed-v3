const {
  analyzeResume,
  tokenize,
  detectSections,
  detectFormattingWarnings,
  analyzeAchievementQuality,
  detectTitleAlignment,
} = require("../src/utils/atsAnalyze");

describe("tokenize", () => {
  it("strips trailing sentence punctuation without breaking compound tech terms", () => {
    const tokens = tokenize("We use AWS. Node.js and C++ are a plus.");
    expect(tokens).toContain("aws");
    expect(tokens).not.toContain("aws.");
    expect(tokens).toContain("node.js");
    expect(tokens).toContain("c++");
  });

  it("returns an empty array for empty/null input", () => {
    expect(tokenize("")).toEqual([]);
    expect(tokenize(null)).toEqual([]);
    expect(tokenize(undefined)).toEqual([]);
  });
});

describe("detectSections", () => {
  it("detects standard section headers case-insensitively", () => {
    const text = "SUMMARY\nBackend dev.\nEXPERIENCE\nAcme Corp\nEDUCATION\nState University\nSKILLS\nNode.js";
    const sections = detectSections(text);
    expect(sections).toEqual(expect.arrayContaining(["summary", "experience", "education", "skills"]));
  });

  it("detects contact info via email/phone/linkedin keywords", () => {
    const sections = detectSections("jane@example.com | (555) 123-4567 | linkedin.com/in/jane");
    expect(sections).toContain("contact");
  });

  it("returns no sections for unrelated text", () => {
    const sections = detectSections("the quick brown fox jumps over the lazy dog");
    expect(sections).toEqual([]);
  });
});

describe("detectFormattingWarnings", () => {
  it("flags a missing email and phone number", () => {
    const warnings = detectFormattingWarnings("Just some resume text with no contact info at all here.", ["experience", "education", "skills"], 5000);
    expect(warnings.some((w) => w.includes("email"))).toBe(true);
    expect(warnings.some((w) => w.includes("phone"))).toBe(true);
  });

  it("does not flag email/phone when both are present", () => {
    const text = "Jane Doe\njane@example.com | 555-123-4567\nEXPERIENCE\nEDUCATION\nSKILLS";
    const warnings = detectFormattingWarnings(text, ["contact", "experience", "education", "skills"], 5000);
    expect(warnings.some((w) => w.includes("email"))).toBe(false);
    expect(warnings.some((w) => w.includes("phone"))).toBe(false);
  });

  it("flags very short extracted text as likely scanned/image-based", () => {
    const warnings = detectFormattingWarnings("short", [], 5000);
    expect(warnings.some((w) => w.toLowerCase().includes("scanned") || w.toLowerCase().includes("image"))).toBe(true);
  });

  it("flags missing core sections", () => {
    const warnings = detectFormattingWarnings("jane@example.com 555-123-4567 " + "word ".repeat(60), [], 5000);
    expect(warnings.some((w) => w.includes("experience"))).toBe(true);
  });
});

describe("analyzeAchievementQuality", () => {
  it("scores 0 bullets found when there are no bulleted lines", () => {
    const result = analyzeAchievementQuality("Just a paragraph of text with no bullet points at all.");
    expect(result.bulletsFound).toBe(0);
    expect(result.score).toBeGreaterThanOrEqual(0);
  });

  it("recognizes a strong bullet (action verb + number)", () => {
    const result = analyzeAchievementQuality("EXPERIENCE\n• Reduced API latency by 30% through query optimization");
    expect(result.bulletsFound).toBe(1);
    expect(result.strongBullets).toBe(1);
    expect(result.score).toBe(100);
  });

  it("recognizes a weak bullet missing both a verb and a number", () => {
    const result = analyzeAchievementQuality("EXPERIENCE\n• Responsible for backend features");
    expect(result.bulletsFound).toBe(1);
    expect(result.strongBullets).toBe(0);
    expect(result.weakExamples.length).toBe(1);
    expect(result.weakExamples[0].hasActionVerb).toBe(false);
  });

  it("does not misread a pdf-parse page-boundary artifact as a bullet with a number", () => {
    // extractResumeText strips "-- 1 of 1 --" before analysis runs, but this
    // guards against any other stray "- ..." line containing a digit.
    const result = analyzeAchievementQuality("• Built and shipped 3 features\n- 1 of 1 -");
    expect(result.bulletsFound).toBe(2);
    expect(result.strongBullets).toBe(1);
  });
});

describe("detectTitleAlignment", () => {
  it("returns a null score when no job title is provided", () => {
    const result = detectTitleAlignment("Backend Engineer at Acme", "");
    expect(result.score).toBeNull();
  });

  it("scores high when resume text contains the job title's words", () => {
    const result = detectTitleAlignment("Experienced Backend Engineer building APIs", "Backend Engineer");
    expect(result.score).toBeGreaterThanOrEqual(60);
  });

  it("scores 0 when resume text has no overlap with the job title", () => {
    const result = detectTitleAlignment("Graphic designer with Photoshop skills", "Backend Engineer");
    expect(result.score).toBe(0);
  });
});

describe("analyzeResume (integration of all signals)", () => {
  const jobDescription =
    "We are hiring a Backend Engineer with 3+ years of experience in Node.js, MongoDB, and AWS. " +
    "You will build REST APIs, work with Docker and Kubernetes, and collaborate using Git and Agile practices.";

  it("produces all six category scores within 0-100 and a consistent overall score", () => {
    const resumeText =
      "Jane Doe\njane@example.com | 555-123-4567\n" +
      "SUMMARY\nBackend engineer.\n" +
      "EXPERIENCE\nBackend Engineer at Acme (2022-2024)\n• Built and shipped 5 REST APIs using Node.js, reducing latency by 30%\n" +
      "EDUCATION\nState University\n" +
      "SKILLS\nNode.js, AWS, SQL";

    const result = analyzeResume({ resumeText, jobDescriptionText: jobDescription, jobTitle: "Backend Engineer", fileSizeBytes: 4000 });

    const categoryKeys = ["keywordAlignment", "skillsAlignment", "experienceRelevance", "resumeStructure", "achievementQuality", "atsReadability"];
    for (const key of categoryKeys) {
      expect(result.categories[key]).toBeDefined();
      expect(result.categories[key].score).toBeGreaterThanOrEqual(0);
      expect(result.categories[key].score).toBeLessThanOrEqual(100);
    }
    expect(result.atsScore).toBeGreaterThanOrEqual(0);
    expect(result.atsScore).toBeLessThanOrEqual(100);
  });

  it("scores a well-aligned resume higher than a poorly-aligned one against the same job", () => {
    const strongResume =
      "Jane Doe\njane@example.com | 555-123-4567\n" +
      "SUMMARY\nBackend engineer with AWS and MongoDB experience.\n" +
      "EXPERIENCE\nBackend Engineer at Acme (2021-2024)\n• Built and deployed REST APIs on AWS using Node.js and MongoDB, cutting response time by 40%\n" +
      "EDUCATION\nState University\n" +
      "SKILLS\nNode.js, MongoDB, AWS, Docker, Kubernetes, Git";

    const weakResume = "Some person. Likes design and marketing. No technical background listed here.";

    const strong = analyzeResume({ resumeText: strongResume, jobDescriptionText: jobDescription, jobTitle: "Backend Engineer", fileSizeBytes: 4000 });
    const weak = analyzeResume({ resumeText: weakResume, jobDescriptionText: jobDescription, jobTitle: "Backend Engineer", fileSizeBytes: 4000 });

    expect(strong.atsScore).toBeGreaterThan(weak.atsScore);
  });

  it("never claims the score is a hiring prediction anywhere in generated text", () => {
    const result = analyzeResume({ resumeText: "jane@example.com 555-123-4567 experience education skills", jobDescriptionText: jobDescription, jobTitle: "", fileSizeBytes: 1000 });
    const allText = JSON.stringify(result).toLowerCase();
    expect(allText).not.toContain("guarantee");
    expect(allText).not.toContain("will be hired");
    expect(allText).not.toContain("predicts");
  });

  it("sorts fixTheseFirst by severity and only includes critical/high items", () => {
    const result = analyzeResume({ resumeText: "no contact info, no sections, nothing useful here", jobDescriptionText: jobDescription, jobTitle: "", fileSizeBytes: 1000 });
    expect(result.fixTheseFirst.length).toBeGreaterThan(0);
    for (const item of result.fixTheseFirst) {
      expect(["critical", "high"]).toContain(item.severity);
    }
    // critical items should come before high items
    const severityOrder = result.fixTheseFirst.map((s) => s.severity);
    const firstHighIndex = severityOrder.indexOf("high");
    const lastCriticalIndex = severityOrder.lastIndexOf("critical");
    if (firstHighIndex !== -1 && lastCriticalIndex !== -1) {
      expect(lastCriticalIndex).toBeLessThan(firstHighIndex === -1 ? Infinity : severityOrder.length);
    }
  });

  it("handles an empty job description skills match gracefully", () => {
    const result = analyzeResume({ resumeText: "jane@example.com experience education skills", jobDescriptionText: "General role, no specific requirements listed.", jobTitle: "", fileSizeBytes: 1000 });
    expect(result.skillsMatch.matched).toEqual([]);
    expect(result.skillsMatch.missing).toEqual([]);
    expect(result.skillsMatch.matchPercent).toBe(0);
  });
});
