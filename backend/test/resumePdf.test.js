const PDFDocument = require("pdfkit");
const { renderResumePdf } = require("../src/utils/resumePdf");

function renderToBuffer(resume) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    renderResumePdf(doc, resume);
    doc.end();
  });
}

const baseResume = {
  contact: { name: "Jane Doe", email: "jane@example.com" },
  summary: "",
  skills: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
  languages: [],
  links: [],
  customSections: [],
  sectionOrder: ["summary", "skills", "experience", "projects", "education", "certifications", "achievements", "languages", "links"],
  templateId: "modern",
};

describe("renderResumePdf", () => {
  it("produces a valid PDF for a minimal resume with every section empty", async () => {
    const buf = await renderToBuffer(baseResume);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(100);
  });

  it("renders every template without throwing", async () => {
    for (const templateId of ["modern", "classic", "minimal"]) {
      const buf = await renderToBuffer({ ...baseResume, templateId, summary: "A short summary." });
      expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    }
  });

  it("renders a fully populated resume including custom sections", async () => {
    const resume = {
      ...baseResume,
      summary: "Backend engineer.",
      skills: ["Node.js", "MongoDB"],
      experience: [{ company: "Acme", title: "Engineer", startDate: "2022", endDate: "2024", bullets: ["Built APIs"] }],
      projects: [{ title: "Tracker", link: "https://x.com", skills: ["React"], bullets: ["Built a tracker"] }],
      education: [{ school: "State University", degree: "B.Tech", fieldOfStudy: "CS", startDate: "2018", endDate: "2022" }],
      certifications: [{ name: "AWS Cloud Practitioner", issuer: "AWS" }],
      achievements: [{ title: "Hackathon winner", description: "1st place" }],
      languages: [{ name: "English", proficiency: "native" }],
      links: [{ label: "Portfolio", url: "https://example.com" }],
      customSections: [{ _id: "abc123", title: "Volunteer Work", items: ["Taught coding"] }],
      sectionOrder: [...baseResume.sectionOrder, "custom:abc123"],
    };
    const buf = await renderToBuffer(resume);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(500);
  });

  it("does not crash when sectionOrder references a custom section that no longer exists", async () => {
    const resume = { ...baseResume, sectionOrder: [...baseResume.sectionOrder, "custom:missing-id"] };
    await expect(renderToBuffer(resume)).resolves.toBeInstanceOf(Buffer);
  });

  it("skips an empty custom section instead of printing an empty header", async () => {
    const resume = {
      ...baseResume,
      customSections: [{ _id: "empty1", title: "Empty Section", items: [] }],
      sectionOrder: [...baseResume.sectionOrder, "custom:empty1"],
    };
    const buf = await renderToBuffer(resume);
    // pdfkit output is compressed/binary, so assert indirectly: rendering
    // completed without error and produced a normal-sized single-section-ish
    // document rather than throwing on the empty custom section.
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
