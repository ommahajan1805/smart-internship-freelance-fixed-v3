function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function unique(arr) {
  return Array.from(new Set(arr));
}

function matchPercentage({ resumeText, requiredSkills = [], itemText = "" }) {
  const resumeTokens = new Set(tokenize(resumeText));
  const itemTokens = new Set(tokenize(itemText));

  const skills = unique(requiredSkills.map((s) => String(s || "").trim()).filter(Boolean));
  let skillsHit = 0;
  for (const s of skills) {
    const t = tokenize(s);
    if (t.length && t.every((w) => resumeTokens.has(w))) skillsHit += 1;
  }

  const overlap = (() => {
    let hit = 0;
    for (const t of itemTokens) if (resumeTokens.has(t)) hit += 1;
    return itemTokens.size ? hit / itemTokens.size : 0;
  })();

  // Weight skills more heavily than generic token overlap.
  const skillPart = skills.length ? skillsHit / skills.length : 0;
  const pct = Math.round((skillPart * 0.75 + overlap * 0.25) * 100);
  return Math.max(0, Math.min(100, pct));
}

module.exports = { matchPercentage };

