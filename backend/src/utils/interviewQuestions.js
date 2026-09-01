/**
 * A small curated bank of interview questions used as a fallback when the
 * AI provider is unavailable (rate-limited, misconfigured, or erroring), so
 * Mock Interview still works instead of failing outright. Also used to open
 * every session with an immediate first question rather than waiting on an
 * AI call.
 */

const BEHAVIORAL = [
  "Tell me about yourself and what you're looking for right now.",
  "Describe a time you had to learn something new quickly. How did you approach it?",
  "Tell me about a project you're proud of. What was your specific contribution?",
  "Describe a time you disagreed with a teammate or manager. How did you handle it?",
  "Tell me about a time you missed a deadline or made a mistake. What did you do next?",
  "How do you prioritize when you have more tasks than time?",
  "Describe a time you had to explain something technical to a non-technical person.",
  "What's a piece of feedback you received that changed how you work?",
  "Tell me about a time you had to work with limited information or an unclear spec.",
  "Why are you interested in this kind of role?",
];

const CATEGORIES = {
  software: [
    "Walk me through how you'd debug an API endpoint that's intermittently returning 500 errors.",
    "How do you decide between building something yourself versus using a library?",
    "Explain a technical decision you made and the trade-offs you considered.",
    "How do you approach writing tests for a new feature?",
    "Tell me about a bug that was hard to track down. How did you find it?",
  ],
  data: [
    "How would you explain a confusing dataset finding to someone non-technical?",
    "Tell me about a time your analysis changed a decision.",
    "How do you check whether your data or model results are actually trustworthy?",
    "Walk me through how you'd approach a dataset with a lot of missing values.",
  ],
  design: [
    "Walk me through your design process for a recent project, from brief to final.",
    "Tell me about a time user feedback changed a design you were confident in.",
    "How do you balance user needs with business or technical constraints?",
  ],
  marketing: [
    "Tell me about a campaign or piece of content you're proud of, and how you measured success.",
    "How do you decide which channel to focus on with a limited budget?",
    "Describe a time a campaign underperformed. What did you learn?",
  ],
  product: [
    "Walk me through how you'd prioritize a backlog with limited engineering time.",
    "Tell me about a feature you pushed back on, and why.",
    "How do you decide when a feature is 'done' versus needs more iteration?",
  ],
  general: [
    "What does a productive week look like for you?",
    "How do you stay organized across multiple things happening at once?",
    "What's something you've taught yourself outside of school or work?",
  ],
};

const ROLE_KEYWORDS = {
  software: ["engineer", "developer", "software", "backend", "frontend", "full stack", "swe", "programmer", "web", "app", "mobile", "flutter", "android", "ios"],
  data: ["data", "analyst", "ml", "machine learning", "ai", "scientist", "sql"],
  design: ["design", "ux", "ui", "product design", "graphic"],
  marketing: ["marketing", "growth", "seo", "content", "social media", "brand"],
  product: ["product manager", "product management", "pm ", " pm"],
};

function categoryForRole(targetRole = "") {
  const t = targetRole.toLowerCase();
  for (const [category, keywords] of Object.entries(ROLE_KEYWORDS)) {
    if (keywords.some((k) => t.includes(k))) return category;
  }
  return "general";
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Returns a single opening question — a category question if the target
 * role matches one, otherwise a behavioral question. */
function pickOpeningQuestion(targetRole) {
  const category = categoryForRole(targetRole);
  const pool = category === "general" ? BEHAVIORAL : [...CATEGORIES[category], ...BEHAVIORAL];
  return pickRandom(pool);
}

/** Returns a follow-up question different from any already asked in this
 * session (falls back to a random one if the pools are exhausted). */
function pickNextQuestion(targetRole, alreadyAsked = []) {
  const category = categoryForRole(targetRole);
  const pool = category === "general" ? BEHAVIORAL : [...CATEGORIES[category], ...BEHAVIORAL];
  const remaining = pool.filter((q) => !alreadyAsked.includes(q));
  return pickRandom(remaining.length ? remaining : pool);
}

module.exports = { BEHAVIORAL, CATEGORIES, categoryForRole, pickOpeningQuestion, pickNextQuestion };
