const ACTION_VERBS = [
  "built", "led", "designed", "developed", "launched", "improved", "reduced", "increased",
  "created", "implemented", "optimized", "automated", "managed", "shipped", "delivered",
  "architected", "refactored", "migrated", "scaled", "mentored", "coordinated", "analyzed",
  "resolved", "streamlined", "drove", "owned", "spearheaded", "negotiated", "launched",
];

const HAS_NUMBER = /\d/;

export function analyzeBullet(text) {
  const trimmed = (text || "").trim();
  if (!trimmed) return null;

  const firstWord = trimmed.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "");
  const startsWithActionVerb = ACTION_VERBS.includes(firstWord);
  const hasNumber = HAS_NUMBER.test(trimmed);

  const tips = [];
  if (!startsWithActionVerb) tips.push("Start with an action verb (Built, Led, Reduced, Improved…).");
  if (!hasNumber) tips.push("Add a number to quantify the impact (%, time saved, users, etc.).");

  return { startsWithActionVerb, hasNumber, tips };
}
