// Central registry of resume section types. Fixed sections are referenced by
// their literal key in sectionOrder; custom sections are referenced by
// `custom:<subdocument _id>` since there can be any number of them.
const FIXED_SECTION_KEYS = [
  'summary',
  'skills',
  'experience',
  'projects',
  'education',
  'certifications',
  'achievements',
  'languages',
  'links',
];

const DEFAULT_SECTION_ORDER = [
  'summary',
  'skills',
  'experience',
  'projects',
  'education',
  'certifications',
  'achievements',
  'languages',
  'links',
];

function customKey(id) {
  return `custom:${id}`;
}

function isCustomKey(key) {
  return typeof key === 'string' && key.startsWith('custom:');
}

// Ensures sectionOrder contains exactly one entry per fixed section plus one
// entry per current custom section (adding any missing, dropping stale
// references to deleted custom sections), while preserving the caller's
// relative ordering wherever possible.
function reconcileSectionOrder(order, customSections) {
  const customIds = (customSections || []).map((c) => customKey(c._id));
  const validKeys = new Set([...FIXED_SECTION_KEYS, ...customIds]);

  const deduped = [];
  const seen = new Set();
  for (const key of order || []) {
    if (validKeys.has(key) && !seen.has(key)) {
      deduped.push(key);
      seen.add(key);
    }
  }
  for (const key of validKeys) {
    if (!seen.has(key)) {
      deduped.push(key);
      seen.add(key);
    }
  }
  return deduped;
}

module.exports = { FIXED_SECTION_KEYS, DEFAULT_SECTION_ORDER, customKey, isCustomKey, reconcileSectionOrder };
