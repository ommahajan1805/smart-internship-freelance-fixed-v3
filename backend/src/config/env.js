require("dotenv").config();

const env = {
  PORT: Number(process.env.PORT || 8787),
  MONGO_URI: process.env.MONGO_URI || "",
  USE_IN_MEMORY_DB: String(process.env.USE_IN_MEMORY_DB || "false") === "true",
  JWT_SECRET: process.env.JWT_SECRET || "",
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || "",
  ANTHROPIC_WORKSPACE_ID: process.env.ANTHROPIC_WORKSPACE_ID || "",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  NODE_ENV: process.env.NODE_ENV || "development",
};

function assertEnv() {
  const missing = [];
  if (!env.MONGO_URI && !env.USE_IN_MEMORY_DB) missing.push("MONGO_URI (or set USE_IN_MEMORY_DB=true)");
  if (!env.JWT_SECRET) missing.push("JWT_SECRET");
  if (missing.length) {
    throw new Error(`Missing required env vars: ${missing.join(", ")}`);
  }
}

module.exports = { env, assertEnv };

