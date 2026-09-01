const { analyzeResumeAgainstJob } = require("../../src/ats/index");
const { scanSkillMentions } = require("../../src/ats/skillScanner");

const GOOD_RESUME = `Jane Doe
jane.doe@example.com | (555) 123-4567 | San Francisco, CA
linkedin.com/in/janedoe | github.com/janedoe

SUMMARY
Backend engineer focused on building reliable, scalable APIs for high-traffic products.

WORK EXPERIENCE
Backend Developer - Acme Corp
Jan 2022 - Present
- Built RESTful APIs using Spring Boot, reducing average response time by 30%
- Containerized services with Docker and deployed to AWS, cutting deploy time by 50%
- Led migration of legacy monolith to microservices

Software Engineer, Beta Inc
Jun 2019 - Dec 2021
- Developed backend features in Java and PostgreSQL, improving query speed by 25%
- Wrote unit tests using JUnit, increasing coverage to 85%

EDUCATION
B.S. Computer Science, State University
2015 - 2019

TECHNICAL SKILLS
Java, Spring Boot, PostgreSQL, Docker, AWS, Git, SQL, REST APIs

PROJECTS
Personal blog engine using Node.js and MongoDB
`;

const GOOD_JD = `
Senior Backend Engineer

Requirements:
- 3+ years of experience with Java and Spring Boot
- Strong SQL and PostgreSQL knowledge
- Experience building REST APIs
- Bachelor's degree in Computer Science

Preferred:
- Experience with Kubernetes
- Familiarity with GraphQL

Responsibilities:
- Design and develop REST APIs
- Containerize and deploy services with Docker
`;

describe("ATS engine — end to end", () => {
  it("1. scores an excellent resume against a matching JD highly", () => {
    const report = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer", fileSizeBytes: 3000 });
    expect(report.atsScore).toBeGreaterThanOrEqual(70);
    expect(report.formatAnalysis.rating).toBe("Excellent");
  });

  it("2. scores a poor resume against the same JD much lower", () => {
    const poorResume = `Sam
No email listed here.
Worked at a place. Did stuff.`;
    const report = analyzeResumeAgainstJob({ resumeText: poorResume, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer", fileSizeBytes: 500 });
    const good = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer", fileSizeBytes: 3000 });
    expect(report.atsScore).toBeLessThan(good.atsScore);
  });

  it("3. flags missing required skills distinctly from missing preferred skills", () => {
    const resumeMissingJava = GOOD_RESUME.replace(/Java/g, "Kotlin");
    const report = analyzeResumeAgainstJob({ resumeText: resumeMissingJava, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer" });
    const java = report.requiredSkills.matches.find((m) => m.skillId === "java");
    expect(java.status).toBe("missing");
  });

  it("4. detects keyword stuffing and flags it as a red flag", () => {
    const stuffedResume = `Jane Doe
jane@example.com

SKILLS
Java Java Java Java Java Java Java

EXPERIENCE
Backend Developer - Acme
Jan 2022 - Present
- Worked with Java.`;
    const report = analyzeResumeAgainstJob({ resumeText: stuffedResume, jobDescriptionText: GOOD_JD });
    const javaMatch = report.requiredSkills.matches.find((m) => m.skillId === "java");
    expect(javaMatch.possibleStuffing).toBe(true);
    expect(report.redFlags.some((f) => f.type === "keyword_stuffing")).toBe(true);
  });

  it("5/6. two-column-ish / table-ish resume is flagged as formatting risk", () => {
    const manyShortLines = Array.from({ length: 30 }, () => "Q1").join("\n");
    const report = analyzeResumeAgainstJob({ resumeText: `jane@example.com\n${manyShortLines}`, jobDescriptionText: GOOD_JD, fileSizeBytes: 3000 });
    expect(["Potential Risk", "High Risk"]).toContain(report.formatAnalysis.rating);
  });

  it("8. resume with no JD-extractable requirements still produces a report, not an error", () => {
    const vagueJd = "We are a great company. Join us!";
    const report = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: vagueJd });
    expect(typeof report.atsScore).toBe("number");
    expect(report.atsScore).toBeGreaterThanOrEqual(0);
  });

  it("9. handles a very long JD without crashing", () => {
    const longJd = GOOD_JD + "\n" + "Additional context about the team and culture. ".repeat(500);
    const report = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: longJd });
    expect(typeof report.atsScore).toBe("number");
  });

  it("10. abbreviation matching: AWS resume line satisfies 'Amazon Web Services' JD requirement", () => {
    const jd = "Requirements:\n- Experience with Amazon Web Services";
    const mentions = scanSkillMentions("Deployed services on AWS.");
    expect(mentions.some((m) => m.skillId === "aws")).toBe(true);
    const jdMentions = scanSkillMentions(jd);
    expect(jdMentions.some((m) => m.skillId === "aws")).toBe(true);
  });

  it("11. synonym matching: Postgres and PostgreSQL are the same skill", () => {
    const a = scanSkillMentions("Used Postgres in production.");
    const b = scanSkillMentions("Used PostgreSQL in production.");
    expect(a[0].skillId).toBe(b[0].skillId);
  });

  it("12. Java and JavaScript are never conflated", () => {
    const mentions = scanSkillMentions("Experienced in Java and JavaScript.");
    const ids = mentions.map((m) => m.skillId);
    expect(ids).toContain("java");
    expect(ids).toContain("javascript");
    expect(ids.filter((id) => id === "java").length).toBe(1);
  });

  it("Python and PyTorch are never conflated", () => {
    const mentions = scanSkillMentions("Used Python and PyTorch for training models.");
    const ids = mentions.map((m) => m.skillId);
    expect(ids).toContain("python");
    expect(ids).toContain("pytorch");
  });

  it("13. senior JD against a junior-looking resume produces a seniority note", () => {
    const juniorResume = `Sam Lee
sam@example.com

EXPERIENCE
Junior Developer - Startup
Jan 2024 - Present
- Wrote some code in Java.`;
    const report = analyzeResumeAgainstJob({ resumeText: juniorResume, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer" });
    expect(report.experienceMatch.seniorityNote).toBeTruthy();
  });

  it("15. fresh graduate with no work experience still produces a valid report", () => {
    const gradResume = `Alex Kim
alex@example.com

EDUCATION
B.S. Computer Science, University
2021 - 2025

PROJECTS
Built a REST API using Spring Boot and PostgreSQL for a class project.

TECHNICAL SKILLS
Java, Spring Boot, PostgreSQL, SQL`;
    const report = analyzeResumeAgainstJob({ resumeText: gradResume, jobDescriptionText: GOOD_JD });
    expect(typeof report.atsScore).toBe("number");
    expect(report.experienceMatch.resumeYearsFound).toBeNull();
  });

  it("18. unusual section names ('Career History', 'Core Competencies') are still recognized", () => {
    const resume = `Pat Rivera
pat@example.com

CAREER HISTORY
Backend Developer - Acme
Jan 2022 - Present
- Built APIs using Java.

CORE COMPETENCIES
Java, SQL`;
    const report = analyzeResumeAgainstJob({ resumeText: resume, jobDescriptionText: GOOD_JD });
    expect(report.resumeData.sectionsDetected).toContain("experience");
    expect(report.resumeData.sectionsDetected).toContain("skills");
  });

  it("reproducibility: identical inputs always produce an identical score", () => {
    const r1 = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer" });
    const r2 = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: GOOD_JD, jobTitle: "Senior Backend Engineer" });
    expect(r1.atsScore).toBe(r2.atsScore);
    expect(r1.categoryScores).toEqual(r2.categoryScores);
  });

  it("role-specific: the same resume scores differently against different JDs", () => {
    const frontendJd = "Requirements:\n- 3+ years with React and TypeScript\n- Experience with CSS and Figma";
    const backendReport = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: GOOD_JD });
    const frontendReport = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: frontendJd });
    expect(backendReport.atsScore).not.toBe(frontendReport.atsScore);
  });

  it("never claims to represent a specific ATS vendor's actual score, and never guarantees a real-world outcome", () => {
    const report = analyzeResumeAgainstJob({ resumeText: GOOD_RESUME, jobDescriptionText: GOOD_JD });
    // It's fine (expected, per spec) for the disclaimer to name vendors as
    // examples of what it does NOT claim to represent — the bar is that it
    // never asserts equivalence to one of them.
    expect(/does not (represent|guarantee)/i.test(report.disclaimer)).toBe(true);
    expect(/exact scoring behavior of any specific ats platform/i.test(report.disclaimer)).toBe(true);
  });

  it("recommendations never instruct adding a skill outright — always phrased conditionally", () => {
    const resumeMissingSkills = "Alex\nalex@example.com\n\nEXPERIENCE\nDeveloper - Co\n2022 - Present\n- Did some work.";
    const report = analyzeResumeAgainstJob({ resumeText: resumeMissingSkills, jobDescriptionText: GOOD_JD });
    const skillRecs = report.recommendations.filter((r) => r.category === "skillMatch");
    for (const rec of skillRecs) {
      expect(/if you|if accurate|only mention|only add/i.test(rec.message)).toBe(true);
    }
  });
});
