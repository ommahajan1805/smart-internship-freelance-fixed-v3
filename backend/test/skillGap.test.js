const { connectDb, disconnectDb } = require("../src/config/db");
const Internship = require("../src/models/Internship");
const FreelanceProject = require("../src/models/FreelanceProject");
const { computeSkillGap } = require("../src/utils/skillGap");

describe("computeSkillGap", () => {
  beforeAll(async () => {
    await connectDb({ useInMemory: true });
  });

  afterAll(async () => {
    await disconnectDb();
  });

  beforeEach(async () => {
    await Internship.deleteMany({});
    await FreelanceProject.deleteMany({});
  });

  it("ranks the most frequently requested missing skill first", async () => {
    await Internship.create([
      { companyId: "000000000000000000000001", title: "A", companyName: "X", description: "d".repeat(20), status: "open", skills: ["Python", "SQL"] },
      { companyId: "000000000000000000000001", title: "B", companyName: "X", description: "d".repeat(20), status: "open", skills: ["Python", "AWS"] },
      { companyId: "000000000000000000000001", title: "C", companyName: "X", description: "d".repeat(20), status: "open", skills: ["React"] },
    ]);

    const result = await computeSkillGap({ mySkills: new Set(), includeInternships: true });
    expect(result.topGaps[0].skill.toLowerCase()).toBe("python");
    expect(result.topGaps[0].count).toBe(2);
  });

  it("excludes skills the student already has from the gap list", async () => {
    await Internship.create({ companyId: "000000000000000000000001", title: "A", companyName: "X", description: "d".repeat(20), status: "open", skills: ["Python", "SQL"] });

    const result = await computeSkillGap({ mySkills: new Set(["python"]), includeInternships: true });
    expect(result.topGaps.some((g) => g.skill.toLowerCase() === "python")).toBe(false);
    expect(result.topGaps.some((g) => g.skill.toLowerCase() === "sql")).toBe(true);
  });

  it("excludes internships entirely when includeInternships is false (freelancer role)", async () => {
    await Internship.create({ companyId: "000000000000000000000001", title: "A", companyName: "X", description: "d".repeat(20), status: "open", skills: ["Python"] });
    await FreelanceProject.create({ companyId: "000000000000000000000001", title: "P", clientName: "X", description: "d".repeat(20), status: "open", skills: ["React"] });

    const result = await computeSkillGap({ mySkills: new Set(), includeInternships: false });
    expect(result.totalListingsAnalyzed).toBe(1);
    expect(result.topGaps.some((g) => g.skill.toLowerCase() === "python")).toBe(false);
    expect(result.topGaps.some((g) => g.skill.toLowerCase() === "react")).toBe(true);
  });

  it("returns an empty gap list when there are no open listings", async () => {
    const result = await computeSkillGap({ mySkills: new Set(), includeInternships: true });
    expect(result.topGaps).toEqual([]);
    expect(result.totalListingsAnalyzed).toBe(0);
  });
});
