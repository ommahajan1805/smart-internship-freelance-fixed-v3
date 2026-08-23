const request = require("supertest");
const PDFDocument = require("pdfkit");
const { connectDb, disconnectDb } = require("../src/config/db");
const { createApp } = require("../src/app");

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

describe("API integration", () => {
  let app;

  beforeAll(async () => {
    await connectDb({ useInMemory: true });
    ({ app } = createApp());
  });

  afterAll(async () => {
    await disconnectDb();
  });

  async function signup(overrides = {}) {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({
        role: "student",
        name: "Test Student",
        email: `test-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
        password: "secret123",
        ...overrides,
      });
    expect(res.status).toBe(201);
    return res.body.token;
  }

  describe("Resume Builder", () => {
    it("creates, reads, updates, duplicates, and deletes a resume", async () => {
      const token = await signup();

      const create = await request(app)
        .post("/api/resumes")
        .set("Authorization", `Bearer ${token}`)
        .send({ title: "My Resume", templateId: "modern" });
      expect(create.status).toBe(201);
      const resumeId = create.body.resume._id;
      expect(create.body.resume.sectionOrder).toContain("achievements");
      expect(create.body.resume.sectionOrder).toContain("languages");
      expect(create.body.resume.sectionOrder).toContain("links");

      const get = await request(app).get(`/api/resumes/${resumeId}`).set("Authorization", `Bearer ${token}`);
      expect(get.status).toBe(200);
      expect(get.body.resume.title).toBe("My Resume");

      const patch = await request(app)
        .patch(`/api/resumes/${resumeId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          summary: "Backend engineer.",
          achievements: [{ title: "Hackathon winner", description: "1st place" }],
          languages: [{ name: "English", proficiency: "native" }],
          customSections: [{ title: "Volunteer Work", items: ["Taught coding"] }],
        });
      expect(patch.status).toBe(200);
      expect(patch.body.resume.summary).toBe("Backend engineer.");
      expect(patch.body.resume.customSections.length).toBe(1);
      const customId = patch.body.resume.customSections[0]._id;
      expect(patch.body.resume.sectionOrder).toContain(`custom:${customId}`);

      // Re-save with the same custom section _id echoed back — its position
      // in sectionOrder must stay stable rather than being re-appended.
      const patch2 = await request(app)
        .patch(`/api/resumes/${resumeId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ customSections: [{ _id: customId, title: "Volunteer Work", items: ["Taught coding"] }] });
      expect(patch2.status).toBe(200);
      expect(patch2.body.resume.customSections[0]._id).toBe(customId);
      expect(patch2.body.resume.sectionOrder.filter((k) => k === `custom:${customId}`).length).toBe(1);

      // Reorder sections (move "skills" to the front)
      const reordered = ["skills", ...patch2.body.resume.sectionOrder.filter((k) => k !== "skills")];
      const patchOrder = await request(app)
        .patch(`/api/resumes/${resumeId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ sectionOrder: reordered });
      expect(patchOrder.body.resume.sectionOrder[0]).toBe("skills");

      const duplicate = await request(app).post(`/api/resumes/${resumeId}/duplicate`).set("Authorization", `Bearer ${token}`);
      expect(duplicate.status).toBe(201);
      expect(duplicate.body.resume._id).not.toBe(resumeId);
      expect(duplicate.body.resume.title).toContain("(copy)");

      const list = await request(app).get("/api/resumes").set("Authorization", `Bearer ${token}`);
      expect(list.body.items.length).toBe(2);

      const del = await request(app).delete(`/api/resumes/${resumeId}`).set("Authorization", `Bearer ${token}`);
      expect(del.status).toBe(200);

      const listAfter = await request(app).get("/api/resumes").set("Authorization", `Bearer ${token}`);
      expect(listAfter.body.items.length).toBe(1);
    });

    it("prevents one user from reading or modifying another user's resume", async () => {
      const tokenA = await signup();
      const tokenB = await signup();

      const create = await request(app).post("/api/resumes").set("Authorization", `Bearer ${tokenA}`).send({ title: "Private" });
      const resumeId = create.body.resume._id;

      const readAsB = await request(app).get(`/api/resumes/${resumeId}`).set("Authorization", `Bearer ${tokenB}`);
      expect(readAsB.status).toBe(403);

      const patchAsB = await request(app).patch(`/api/resumes/${resumeId}`).set("Authorization", `Bearer ${tokenB}`).send({ title: "Hijacked" });
      expect(patchAsB.status).toBe(403);

      const deleteAsB = await request(app).delete(`/api/resumes/${resumeId}`).set("Authorization", `Bearer ${tokenB}`);
      expect(deleteAsB.status).toBe(403);
    });

    it("rejects an invalid resume id with a clean 400 instead of a 500", async () => {
      const token = await signup();
      const res = await request(app).get("/api/resumes/not-a-valid-id").set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(400);
    });

    it("validates resume fields (rejects an experience entry missing a required field)", async () => {
      const token = await signup();
      const create = await request(app).post("/api/resumes").set("Authorization", `Bearer ${token}`).send({});
      const resumeId = create.body.resume._id;

      const patch = await request(app)
        .patch(`/api/resumes/${resumeId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ experience: [{ title: "Engineer" }] }); // missing required "company"
      expect(patch.status).toBe(400);
    });

    it("exports a PDF and applies suggestions back onto the resume", async () => {
      const token = await signup();
      const create = await request(app).post("/api/resumes").set("Authorization", `Bearer ${token}`).send({ title: "Export Me" });
      const resumeId = create.body.resume._id;

      const pdf = await request(app).get(`/api/resumes/${resumeId}/export.pdf`).set("Authorization", `Bearer ${token}`);
      expect(pdf.status).toBe(200);
      expect(pdf.headers["content-type"]).toBe("application/pdf");
      expect(Buffer.from(pdf.body).subarray(0, 5).toString()).toBe("%PDF-");

      const apply = await request(app)
        .post(`/api/resumes/${resumeId}/apply-suggestions`)
        .set("Authorization", `Bearer ${token}`)
        .send({ addSkills: ["Docker", "Docker"], summary: "Applied summary." });
      expect(apply.status).toBe(200);
      expect(apply.body.resume.skills).toEqual(["Docker"]);
      expect(apply.body.resume.summary).toBe("Applied summary.");
    });
  });

  describe("ATS Checker", () => {
    const jobDescription =
      "We are hiring a Backend Engineer with 3+ years of experience in Node.js, MongoDB, and AWS. " +
      "Build REST APIs and work with Docker.";

    it("analyzes an uploaded resume and returns a category-scored report", async () => {
      const token = await signup();
      const pdfBuffer = await makePdfBuffer(
        "Jane Doe\njane@example.com | 555-123-4567\nSUMMARY\nBackend engineer.\nEXPERIENCE\n" +
          "Backend Engineer at Acme\n- Built and shipped 5 REST APIs using Node.js, cutting latency by 30%\n" +
          "EDUCATION\nState University\nSKILLS\nNode.js, AWS"
      );

      const res = await request(app)
        .post("/api/ats/analyze")
        .set("Authorization", `Bearer ${token}`)
        .field("jobDescription", jobDescription)
        .field("jobTitle", "Backend Engineer")
        .attach("resume", pdfBuffer, { filename: "resume.pdf", contentType: "application/pdf" });

      expect(res.status).toBe(201);
      expect(res.body.report.atsScore).toBeGreaterThanOrEqual(0);
      expect(res.body.report.categories.skillsAlignment).toBeDefined();
      expect(res.body.report.fixTheseFirst).toBeInstanceOf(Array);

      const reportId = res.body.report._id;

      const list = await request(app).get("/api/ats/reports").set("Authorization", `Bearer ${token}`);
      expect(list.body.items.length).toBe(1);

      const create = await request(app).post("/api/resumes").set("Authorization", `Bearer ${token}`).send({ title: "Target Resume" });
      const resumeId = create.body.resume._id;

      const apply = await request(app)
        .post(`/api/ats/reports/${reportId}/apply`)
        .set("Authorization", `Bearer ${token}`)
        .send({ resumeId, addSkills: res.body.report.skillsMatch.missing.slice(0, 2) });
      expect(apply.status).toBe(200);
    });

    it("rejects a non-PDF/DOCX file", async () => {
      const token = await signup();
      const res = await request(app)
        .post("/api/ats/analyze")
        .set("Authorization", `Bearer ${token}`)
        .field("jobDescription", jobDescription)
        .attach("resume", Buffer.from("just text"), { filename: "notes.txt", contentType: "text/plain" });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("UNSUPPORTED_FILE_TYPE");
    });

    it("handles a corrupt/malformed PDF without crashing", async () => {
      const token = await signup();
      const res = await request(app)
        .post("/api/ats/analyze")
        .set("Authorization", `Bearer ${token}`)
        .field("jobDescription", jobDescription)
        .attach("resume", Buffer.from("not a real pdf, just random bytes"), { filename: "fake.pdf", contentType: "application/pdf" });
      expect(res.status).toBe(400);
    });

    it("rejects a request with no file attached", async () => {
      const token = await signup();
      const res = await request(app).post("/api/ats/analyze").set("Authorization", `Bearer ${token}`).field("jobDescription", jobDescription);
      expect(res.status).toBe(400);
    });

    it("prevents one user from reading or deleting another user's ATS report", async () => {
      const tokenA = await signup();
      const tokenB = await signup();
      const pdfBuffer = await makePdfBuffer("Jane Doe\njane@example.com\nSKILLS\nNode.js");

      const res = await request(app)
        .post("/api/ats/analyze")
        .set("Authorization", `Bearer ${tokenA}`)
        .field("jobDescription", jobDescription)
        .attach("resume", pdfBuffer, { filename: "resume.pdf", contentType: "application/pdf" });
      const reportId = res.body.report._id;

      const readAsB = await request(app).get(`/api/ats/reports/${reportId}`).set("Authorization", `Bearer ${tokenB}`);
      expect(readAsB.status).toBe(403);

      const deleteAsB = await request(app).delete(`/api/ats/reports/${reportId}`).set("Authorization", `Bearer ${tokenB}`);
      expect(deleteAsB.status).toBe(403);
    });
  });

  describe("AI routes degrade gracefully without an API key", () => {
    it("returns 503 AI_NOT_CONFIGURED rather than crashing", async () => {
      const token = await signup();
      const create = await request(app).post("/api/resumes").set("Authorization", `Bearer ${token}`).send({ title: "R" });
      const resumeId = create.body.resume._id;

      const res = await request(app)
        .post("/api/ai/improve-summary")
        .set("Authorization", `Bearer ${token}`)
        .send({ resumeId });
      expect(res.status).toBe(503);
      expect(res.body.error).toBe("AI_NOT_CONFIGURED");
    });
  });
});
