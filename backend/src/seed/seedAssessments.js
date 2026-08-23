const AssessmentTest = require("../models/AssessmentTest");

async function ensureSeedAssessments() {
  const existing = await AssessmentTest.countDocuments();
  if (existing > 0) return { seeded: false };

  const tests = [
    {
      title: "Aptitude Mini Test",
      category: "aptitude",
      difficulty: "easy",
      questions: [
        { prompt: "What is 15% of 200?", options: ["15", "25", "30", "35"], correctIndex: 2 },
        { prompt: "Find the next number: 2, 4, 8, 16, ?", options: ["18", "24", "30", "32"], correctIndex: 3 },
        { prompt: "If A=1, B=2, then Z=?", options: ["24", "25", "26", "27"], correctIndex: 2 },
        { prompt: "Time: 3:15. Angle between hands is closest to?", options: ["0°", "7.5°", "15°", "22.5°"], correctIndex: 1 },
      ],
    },
    {
      title: "Web Basics (HTML/CSS/JS)",
      category: "web",
      difficulty: "easy",
      questions: [
        { prompt: "Which tag is used for the largest heading?", options: ["<h6>", "<h3>", "<h1>", "<header>"], correctIndex: 2 },
        { prompt: "CSS property to make text bold?", options: ["font-style", "font-weight", "text-weight", "weight"], correctIndex: 1 },
        { prompt: "Which is NOT a JS primitive type?", options: ["string", "boolean", "object", "number"], correctIndex: 2 },
        { prompt: "HTTP status code for success?", options: ["200", "301", "404", "500"], correctIndex: 0 },
      ],
    },
  ];

  await AssessmentTest.insertMany(tests);
  return { seeded: true, count: tests.length };
}

module.exports = { ensureSeedAssessments };

