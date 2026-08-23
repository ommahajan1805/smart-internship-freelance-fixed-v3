function formatProfileContext(user) {
  const sp = user?.studentProfile || {};
  const lines = [];

  if (sp.headline) lines.push(`Headline: ${sp.headline}`);
  if (sp.skills?.length) lines.push(`Skills: ${sp.skills.join(", ")}`);
  if (sp.location) lines.push(`Location: ${sp.location}`);
  if (sp.workMode) lines.push(`Work mode preference: ${sp.workMode}`);
  if (sp.expectedCompensation) lines.push(`Expected compensation: ${sp.expectedCompensation}`);
  if (sp.availability) lines.push(`Availability: ${sp.availability}`);
  if (sp.preferredRoles?.length) lines.push(`Preferred roles: ${sp.preferredRoles.join(", ")}`);
  if (sp.preferredLocations?.length) lines.push(`Preferred locations: ${sp.preferredLocations.join(", ")}`);

  if (sp.education?.length) {
    lines.push("Education:");
    for (const e of sp.education) {
      lines.push(`- ${[e.degree, e.fieldOfStudy].filter(Boolean).join(" ")} at ${e.school} (${e.startDate || "?"}-${e.endDate || "?"})`);
    }
  }
  if (sp.experience?.length) {
    lines.push("Experience:");
    for (const e of sp.experience) {
      lines.push(`- ${e.title} at ${e.company} (${e.startDate || "?"}-${e.current ? "Present" : e.endDate || "?"}): ${e.description || ""}`);
    }
  }
  if (sp.projects?.length) {
    lines.push("Projects:");
    for (const p of sp.projects) {
      lines.push(`- ${p.title}: ${p.description || ""} [${(p.skills || []).join(", ")}]`);
    }
  }
  if (sp.certifications?.length) {
    lines.push("Certifications:");
    for (const c of sp.certifications) {
      lines.push(`- ${c.name}${c.issuer ? ` (${c.issuer})` : ""}`);
    }
  }

  return lines.length ? lines.join("\n") : "(No profile information provided yet.)";
}

const SAFETY_RULES = [
  "Only reference facts explicitly provided to you about this person (their profile, resume, or messages).",
  "Never invent employers, job titles, dates, metrics, skills, or achievements they haven't stated.",
  "Give honest, constructive feedback. Never guarantee interview success, a job offer, or any specific outcome.",
  "Keep responses concise and actionable.",
].join(" ");

module.exports = { formatProfileContext, SAFETY_RULES };
