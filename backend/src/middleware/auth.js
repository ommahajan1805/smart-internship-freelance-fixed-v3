const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");
const { env } = require("../config/env");

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");
    if (type !== "Bearer" || !token) {
      return res.status(401).json({ error: "UNAUTHORIZED" });
    }

    const payload = verifyToken(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub).lean();
    if (!user) return res.status(401).json({ error: "UNAUTHORIZED" });
    req.user = { id: String(user._id), role: user.role, plan: user.plan || "free", email: user.email, name: user.name };
    next();
  } catch (e) {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }
}

/** Like requireAuth, but never rejects — sets req.user when a valid token
 * is present, otherwise leaves it undefined and continues. Used on public
 * listing routes that add a personalized field (e.g. match %) only for
 * signed-in users, without requiring login to view listings at all. */
async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");
    if (type !== "Bearer" || !token) return next();

    const payload = verifyToken(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub).lean();
    if (user) req.user = { id: String(user._id), role: user.role, plan: user.plan || "free", email: user.email, name: user.name };
    next();
  } catch (e) {
    next();
  }
}

function requireRole(roles) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "UNAUTHORIZED" });
    if (!allowed.includes(req.user.role)) return res.status(403).json({ error: "FORBIDDEN" });
    next();
  };
}

/** Gates a route behind the Pro plan. Must run after requireAuth. */
function requirePro(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "UNAUTHORIZED" });
  if (req.user.plan !== "pro") {
    return res.status(402).json({ error: "PRO_REQUIRED", message: "This feature requires a Pro plan." });
  }
  next();
}

module.exports = { requireAuth, optionalAuth, requireRole, requirePro };

