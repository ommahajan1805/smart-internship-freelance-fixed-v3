const { isCustomKey } = require("./resumeSections");

const SECTION_TITLES = {
  summary: "Summary",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
  languages: "Languages",
  links: "Links",
};

function dateRange(start, end, current) {
  const parts = [start, current ? "Present" : end].filter(Boolean);
  return parts.join(" – ");
}

function contactLine(contact) {
  return [contact.email, contact.phone, contact.location, contact.portfolio, contact.github, contact.linkedin]
    .filter(Boolean)
    .join("   |   ");
}

function findCustomSection(resume, key) {
  const id = key.slice("custom:".length);
  return (resume.customSections || []).find((c) => String(c._id) === id);
}

function isSectionEmpty(resume, key) {
  if (isCustomKey(key)) {
    const section = findCustomSection(resume, key);
    return !section || !(section.items || []).some((i) => i && i.trim());
  }
  if (key === "summary") return !resume.summary;
  const value = resume[key];
  return !Array.isArray(value) || value.length === 0;
}

function sectionTitle(resume, key) {
  if (isCustomKey(key)) return findCustomSection(resume, key)?.title || "Section";
  return SECTION_TITLES[key] || key;
}

function renderSectionBody(doc, resume, key, { bodyFont, bodySize, accent }) {
  doc.font(bodyFont).fontSize(bodySize).fillColor("#000000");

  if (key === "summary") {
    doc.text(resume.summary, { align: "left" });
    return;
  }

  if (key === "skills") {
    doc.text(resume.skills.join("  •  "));
    return;
  }

  if (key === "experience") {
    for (const item of resume.experience) {
      doc.font(bodyFont === "Times-Roman" ? "Times-Bold" : "Helvetica-Bold").fontSize(bodySize + 1);
      doc.text(`${item.title} — ${item.company}`, { continued: false });
      doc.font(bodyFont).fontSize(bodySize - 1).fillColor(accent);
      doc.text(dateRange(item.startDate, item.endDate, item.current));
      doc.fillColor("#000000").fontSize(bodySize);
      for (const bullet of item.bullets || []) {
        doc.text(`•  ${bullet}`, { indent: 10 });
      }
      doc.moveDown(0.5);
    }
    return;
  }

  if (key === "projects") {
    for (const item of resume.projects) {
      doc.font(bodyFont === "Times-Roman" ? "Times-Bold" : "Helvetica-Bold").fontSize(bodySize + 1);
      doc.text(item.title + (item.link ? `  (${item.link})` : ""));
      doc.font(bodyFont).fontSize(bodySize).fillColor("#000000");
      if (item.skills?.length) {
        doc.font(bodyFont).fontSize(bodySize - 1).fillColor(accent);
        doc.text(item.skills.join(", "));
        doc.fillColor("#000000").fontSize(bodySize);
      }
      for (const bullet of item.bullets || []) {
        doc.text(`•  ${bullet}`, { indent: 10 });
      }
      doc.moveDown(0.5);
    }
    return;
  }

  if (key === "education") {
    for (const item of resume.education) {
      doc.font(bodyFont === "Times-Roman" ? "Times-Bold" : "Helvetica-Bold").fontSize(bodySize + 1);
      doc.text(item.school);
      doc.font(bodyFont).fontSize(bodySize).fillColor("#000000");
      const line = [item.degree, item.fieldOfStudy].filter(Boolean).join(", ");
      if (line) doc.text(line);
      doc.font(bodyFont).fontSize(bodySize - 1).fillColor(accent);
      doc.text(dateRange(item.startDate, item.endDate, false));
      doc.fillColor("#000000").fontSize(bodySize);
      doc.moveDown(0.3);
    }
    return;
  }

  if (key === "certifications") {
    for (const item of resume.certifications) {
      const line = [item.name, item.issuer, item.issueDate].filter(Boolean).join(" — ");
      doc.text(line);
    }
    return;
  }

  if (key === "achievements") {
    for (const item of resume.achievements || []) {
      doc.font(bodyFont === "Times-Roman" ? "Times-Bold" : "Helvetica-Bold").fontSize(bodySize + 1);
      doc.text(item.title);
      if (item.description) {
        doc.font(bodyFont).fontSize(bodySize).fillColor("#000000");
        doc.text(item.description);
      }
      doc.moveDown(0.3);
    }
    return;
  }

  if (key === "languages") {
    const line = (resume.languages || []).map((l) => `${l.name} (${l.proficiency})`).join("  •  ");
    doc.text(line);
    return;
  }

  if (key === "links") {
    for (const item of resume.links || []) {
      doc.text(`${item.label}: ${item.url}`);
    }
    return;
  }

  if (isCustomKey(key)) {
    const section = findCustomSection(resume, key);
    for (const item of (section?.items || []).filter(Boolean)) {
      doc.text(`•  ${item}`, { indent: 10 });
    }
  }
}

function renderTemplate(doc, resume, opts) {
  const { headingFont, bodyFont, accent, rule } = opts;
  const contact = resume.contact || {};

  doc.font(headingFont).fontSize(22).fillColor("#000000").text(contact.name || "Untitled");
  const line = contactLine(contact);
  if (line) {
    doc.font(bodyFont).fontSize(9).fillColor(accent).text(line);
  }
  doc.moveDown(0.8);

  const order = resume.sectionOrder || [];
  for (const key of order) {
    if (isSectionEmpty(resume, key)) continue;

    doc.font(headingFont).fontSize(13).fillColor("#000000").text(sectionTitle(resume, key).toUpperCase());
    if (rule) {
      const y = doc.y + 2;
      doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.width - doc.page.margins.right, y).strokeColor(accent).lineWidth(1).stroke();
      doc.moveDown(0.5);
    } else {
      doc.moveDown(0.3);
    }

    renderSectionBody(doc, resume, key, { bodyFont, bodySize: 10, accent });
    doc.moveDown(0.6);
  }
}

const TEMPLATES = {
  modern: { headingFont: "Helvetica-Bold", bodyFont: "Helvetica", accent: "#4338ca", rule: true },
  classic: { headingFont: "Times-Bold", bodyFont: "Times-Roman", accent: "#444444", rule: true },
  minimal: { headingFont: "Helvetica-Bold", bodyFont: "Helvetica", accent: "#666666", rule: false },
};

function renderResumePdf(doc, resume) {
  const opts = TEMPLATES[resume.templateId] || TEMPLATES.modern;
  renderTemplate(doc, resume, opts);
}

module.exports = { renderResumePdf };
