function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s+.#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreItem({ itemText, skills, interests, historyText }) {
  const t = normalize(itemText);
  let score = 0;

  for (const s of skills) {
    const k = normalize(s);
    if (k && t.includes(k)) score += 6;
  }
  for (const it of interests) {
    const k = normalize(it);
    if (k && t.includes(k)) score += 4;
  }
  for (const h of historyText) {
    const k = normalize(h);
    if (k && t.includes(k)) score += 2;
  }

  return score;
}

function recommend({ items, studentSkills, studentInterests, recentAppliedTitles, limit = 6 }) {
  const skills = Array.isArray(studentSkills) ? studentSkills : [];
  const interests = Array.isArray(studentInterests) ? studentInterests : [];
  const historyText = Array.isArray(recentAppliedTitles) ? recentAppliedTitles : [];

  const scored = items
    .map((it) => {
      const text = [it.title, it.companyName || it.clientName, it.category, (it.skills || []).join(" "), it.description].join(
        " "
      );
      return { item: it, score: scoreItem({ itemText: text, skills, interests, historyText }) };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored.filter((s) => s.score > 0).slice(0, limit);
  return top.map((x) => ({ ...x.item, _recommendScore: x.score }));
}

module.exports = { recommend };

