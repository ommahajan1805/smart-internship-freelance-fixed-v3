const { env, assertEnv } = require("./config/env");
const { connectDb } = require("./config/db");
const { ensureSeedData } = require("./seed/seed");
const { ensureSeedAssessments } = require("./seed/seedAssessments");
const { createApp } = require("./app");

async function main() {
  assertEnv();
  const dbInfo = await connectDb({ mongoUri: env.MONGO_URI, useInMemory: env.USE_IN_MEMORY_DB });
  try {
    const seeded = await ensureSeedData();
    if (seeded.seeded) console.log(`Seeded internships: ${seeded.count}`);
  } catch (e) {
    console.warn("Seed skipped:", e?.message || e);
  }
  try {
    const seeded = await ensureSeedAssessments();
    if (seeded.seeded) console.log(`Seeded assessments: ${seeded.count}`);
  } catch (e) {
    console.warn("Assessment seed skipped:", e?.message || e);
  }

  const { server } = createApp();

  server.listen(env.PORT, () => {
    console.log(`Backend running on http://localhost:${env.PORT}`);
    console.log(`DB: ${dbInfo.engine || (dbInfo.inMemory ? "in-memory MongoDB" : "MongoDB")} (${dbInfo.uri})`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
