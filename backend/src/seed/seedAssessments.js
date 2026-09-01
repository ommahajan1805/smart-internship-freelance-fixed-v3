const AssessmentTest = require("../models/AssessmentTest");

const TESTS = [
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
  {
    title: "Freelancing Basics",
    category: "freelancing",
    difficulty: "easy",
    questions: [
      {
        prompt: "A client asks for unpaid 'sample work' before agreeing to a contract. What's the safest response?",
        options: [
          "Do the full project for free to prove your skills",
          "Politely decline, and offer a paid trial task or point to your portfolio instead",
          "Ignore the client",
          "Ask a friend to do it for you",
        ],
        correctIndex: 1,
      },
      {
        prompt: "What should a freelance proposal focus on first?",
        options: [
          "Your full life story",
          "The client's specific problem and how you'll solve it",
          "Your lowest possible price",
          "A generic template with no changes",
        ],
        correctIndex: 1,
      },
      {
        prompt: "Why is a written contract or scope of work important for freelance projects?",
        options: [
          "It's not important for small projects",
          "It only protects the client",
          "It sets clear expectations on deliverables, timeline, and payment for both sides",
          "It's only needed for projects over a year long",
        ],
        correctIndex: 2,
      },
      {
        prompt: "A client keeps adding new requests outside the original agreement without extra pay. This is best described as:",
        options: ["Normal collaboration", "Scope creep", "A bonus opportunity", "Quality assurance"],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Professional Communication",
    category: "communication",
    difficulty: "easy",
    questions: [
      {
        prompt: "You're going to miss a deadline. What's the best approach?",
        options: [
          "Say nothing and deliver late without explanation",
          "Tell the client as early as possible with a revised timeline",
          "Blame the client for unclear requirements",
          "Disappear until it's done",
        ],
        correctIndex: 1,
      },
      {
        prompt: "In a professional email, which subject line is most effective?",
        options: ["Hi", "(no subject)", "Question about the Q3 report deadline", "URGENT!!!"],
        correctIndex: 2,
      },
      {
        prompt: "During a video interview, what's generally the best practice?",
        options: [
          "Join a few minutes early, camera on, minimal background noise",
          "Join exactly when it starts with camera off",
          "Multitask on other work during the call",
          "Skip introductions and get straight to salary",
        ],
        correctIndex: 0,
      },
      {
        prompt: "A teammate gives you critical feedback on your work. The most professional response is to:",
        options: [
          "Get defensive and explain why they're wrong",
          "Ignore it",
          "Thank them, ask clarifying questions, and consider it seriously",
          "Complain about them to others",
        ],
        correctIndex: 2,
      },
    ],
  },
];

/** Inserts any tests from TESTS whose title isn't already in the database,
 * so new quizzes added here still show up even on a database that was
 * seeded before. Existing tests (and any attempts against them) are left
 * untouched. */
async function ensureSeedAssessments() {
  const existingTitles = new Set((await AssessmentTest.find({}).select("title").lean()).map((t) => t.title));
  const missing = TESTS.filter((t) => !existingTitles.has(t.title));
  if (missing.length === 0) return { seeded: false, count: 0 };

  await AssessmentTest.insertMany(missing);
  return { seeded: true, count: missing.length };
}

module.exports = { ensureSeedAssessments };
