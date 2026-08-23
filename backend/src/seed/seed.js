const User = require("../models/User");
const Internship = require("../models/Internship");
const { internships } = require("./seedData");

async function ensureSeedData() {
  const existing = await Internship.countDocuments();
  if (existing > 0) return { seeded: false, reason: "already_has_internships" };

  // Create a single company user to own seeded internships.
  const company = await User.create({
    role: "company",
    name: "SmartHub Seed Company",
    email: `seed-company-${Date.now()}@example.com`,
    passwordHash: "seed-only-not-a-real-password-hash",
    companyProfile: { companyName: "SmartHub Seed Company" },
  });

  const docs = internships.map((it) => ({
    ...it,
    companyId: company._id,
    status: "open",
    deadlineAt: it.deadlineAt ? new Date(it.deadlineAt) : null,
  }));

  await Internship.insertMany(docs);
  return { seeded: true, count: docs.length };
}

module.exports = { ensureSeedData };

