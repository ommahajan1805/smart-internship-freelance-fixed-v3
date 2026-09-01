const { ALIAS_TO_ID, BY_ID, ALIASES_LONGEST_FIRST } = require("./skillTaxonomy");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Word-boundary regex per alias. \b doesn't work well around "." or "#"
// (C#, Node.js), so boundaries are asserted with lookaround against
// alphanumerics instead of relying on \b for every alias.
const ALIAS_PATTERNS = ALIASES_LONGEST_FIRST.map((alias) => ({
  alias,
  id: ALIAS_TO_ID.get(alias),
  re: new RegExp(`(?<![a-z0-9])${escapeRegex(alias)}(?![a-z0-9])`, "gi"),
}));

/**
 * @typedef {Object} SkillMention
 * @property {string} skillId
 * @property {string} label
 * @property {string} alias - the exact alias text matched
 * @property {number} index - character offset in the original text
 * @property {string} lineText - the full line the mention occurred on
 * @property {number} lineNumber - 0-based line index
 */

/**
 * Scan raw text for every taxonomy skill mention. Longest aliases are
 * matched first and claim their character range so a shorter alias that is
 * a substring of an already-matched longer alias doesn't also fire (e.g.
 * "Spring Boot" matching wouldn't also separately register a bare "Spring"
 * hit at the same location).
 * @param {string} text
 * @returns {SkillMention[]}
 */
function scanSkillMentions(text) {
  const raw = String(text || "");
  const lines = raw.split(/\r?\n/);
  const lineStartOffsets = [];
  let acc = 0;
  for (const line of lines) {
    lineStartOffsets.push(acc);
    acc += line.length + 1; // +1 for the split newline
  }

  function lineNumberForIndex(idx) {
    // binary search would be overkill for resume-sized text; linear is fine
    let lo = 0;
    for (let i = 0; i < lineStartOffsets.length; i++) {
      if (lineStartOffsets[i] <= idx) lo = i;
      else break;
    }
    return lo;
  }

  const claimed = []; // [start, end) ranges already matched by a longer alias
  const mentions = [];

  for (const { alias, id, re } of ALIAS_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(raw))) {
      const start = m.index;
      const end = start + m[0].length;
      const overlaps = claimed.some(([cs, ce]) => start < ce && end > cs);
      if (!overlaps) {
        claimed.push([start, end]);
        const ln = lineNumberForIndex(start);
        mentions.push({
          skillId: id,
          label: BY_ID.get(id).label,
          alias: m[0],
          index: start,
          lineNumber: ln,
          lineText: (lines[ln] || "").trim(),
        });
      }
    }
  }

  mentions.sort((a, b) => a.index - b.index);
  return mentions;
}

/**
 * Group scanned mentions by skillId.
 * @param {SkillMention[]} mentions
 * @returns {Map<string, SkillMention[]>}
 */
function groupMentionsBySkill(mentions) {
  const map = new Map();
  for (const m of mentions) {
    if (!map.has(m.skillId)) map.set(m.skillId, []);
    map.get(m.skillId).push(m);
  }
  return map;
}

module.exports = { scanSkillMentions, groupMentionsBySkill, escapeRegex };
