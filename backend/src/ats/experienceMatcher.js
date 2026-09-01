const { significantWords } = require("../utils/atsAnalyze");

/**
 * Compare years of experience and seniority/title language between the
 * parsed resume and the analyzed JD. Deterministic, no invented facts —
 * when the resume doesn't state years explicitly, that's reported as
 * "not found", not assumed.
 *
 * @param {ReturnType<typeof import("./resumeParser").parseResume>} parsedResume
 * @param {ReturnType<typeof import("./jdAnalyzer").analyzeJobDescription>} jd
 */
function matchExperience(parsedResume, jd) {
  const resumeYears = parsedResume.totalYearsExperience;
  const req = jd.experienceRequirement;

  let yearsScore = 70; // neutral when nothing concrete to compare
  let yearsNote;
  if (!req) {
    yearsNote = "The job description doesn't specify a required number of years of experience.";
  } else if (resumeYears == null) {
    yearsNote = `The job asks for ${req.minYears}+ years of experience, but the resume's work-history dates didn't yield a computable total (dates may be missing, unusually formatted, or absent).`;
    yearsScore = 40;
  } else if (resumeYears >= req.minYears) {
    yearsNote = `The job asks for ${req.minYears}+ years; the resume's work history spans about ${resumeYears} year(s), which meets that bar.`;
    yearsScore = 100;
  } else {
    yearsNote = `The job asks for ${req.minYears}+ years; the resume's work history spans about ${resumeYears} year(s), which is below that.`;
    yearsScore = Math.max(20, Math.round((resumeYears / req.minYears) * 100));
  }

  // Title alignment: compare JD title/seniority language against resume
  // titles found in experience entries (most recent first) and the
  // resume's overall text.
  const jdTitleWords = jd.jobTitle ? new Set(significantWords(jd.jobTitle)) : new Set();
  const resumeTitles = (parsedResume.experienceEntries || []).map((e) => e.title).filter(Boolean);
  const resumeTitleWords = new Set(resumeTitles.flatMap((t) => significantWords(t)));

  let titleScore = null;
  let titleNote = "No target job title was provided to compare against.";
  if (jdTitleWords.size) {
    const overlap = Array.from(jdTitleWords).filter((w) => resumeTitleWords.has(w));
    titleScore = Math.round((overlap.length / jdTitleWords.size) * 100);
    titleNote =
      titleScore >= 60
        ? "The resume's job titles closely reflect the target job title's language."
        : titleScore > 0
        ? "The resume's job titles only partially reflect the target job title's language."
        : "None of the resume's job titles match the target job title's language — this may be intentional (a career change) or worth aligning if accurate.";
  }

  // Seniority: a soft signal only — flagged, never treated as disqualifying.
  let seniorityNote = null;
  if (jd.seniority && jd.seniority !== "unspecified") {
    const seniorTitleHit = resumeTitles.some((t) => /senior|lead|staff|principal/i.test(t));
    const juniorTitleHit = resumeTitles.some((t) => /junior|intern|associate/i.test(t));
    if (jd.seniority === "senior" && !seniorTitleHit && resumeYears != null && resumeYears < 4) {
      seniorityNote = `This is a senior-level posting; the resume shows about ${resumeYears} year(s) of experience and no senior-level titles, which is worth being aware of.`;
    } else if (jd.seniority === "junior" && seniorTitleHit) {
      seniorityNote = "This is a junior/entry-level posting, but the resume shows senior-level titles — worth confirming this is the intended level.";
    } else if (jd.seniority === "intern" && !juniorTitleHit) {
      seniorityNote = null;
    }
  }

  const combinedScore = titleScore != null ? Math.round((yearsScore + titleScore) / 2) : yearsScore;

  return {
    score: combinedScore,
    yearsScore,
    yearsNote,
    resumeYearsFound: resumeYears,
    jdYearsRequired: req?.minYears ?? null,
    titleScore,
    titleNote,
    seniorityNote,
  };
}

module.exports = { matchExperience };
