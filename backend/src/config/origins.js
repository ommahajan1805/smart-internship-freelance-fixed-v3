const { env } = require('./env');

function getAllowedOrigins() {
  return String(env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const allowed = new Set(getAllowedOrigins());
  if (allowed.has(origin)) return true;
  return /^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/i.test(origin);
}

module.exports = { getAllowedOrigins, isAllowedOrigin };
