/**
 * Controlled skill taxonomy for the ATS analyzer.
 *
 * Each entry is a canonical skill with an explicit, hand-curated list of
 * aliases (abbreviations, alternate spellings, product-name variants).
 * This is the ONLY mechanism used to treat two different strings as "the
 * same skill" — there is no fuzzy/embedding-based similarity here, on
 * purpose, so that matching stays deterministic and explainable, and so
 * that clearly-different skills never get silently conflated (Java and
 * JavaScript are separate entries with no shared alias; Python and PyTorch
 * are separate entries — PyTorch is a *tool that uses* Python, not a
 * synonym for it).
 *
 * @typedef {Object} SkillDef
 * @property {string} id - stable canonical id
 * @property {string} label - display label
 * @property {string[]} aliases - lowercase alias strings (may be multi-word)
 * @property {"language"|"framework"|"database"|"cloud"|"tool"|"platform"|"methodology"|"softskill"|"domain"} category
 */

/** @type {SkillDef[]} */
const SKILLS = [
  // Languages
  { id: "javascript", label: "JavaScript", aliases: ["javascript", "js", "es6", "ecmascript", "vanilla js"], category: "language" },
  { id: "typescript", label: "TypeScript", aliases: ["typescript", "ts"], category: "language" },
  { id: "python", label: "Python", aliases: ["python", "python3", "py"], category: "language" },
  { id: "java", label: "Java", aliases: ["java"], category: "language" },
  { id: "csharp", label: "C#", aliases: ["c#", "c sharp", "csharp"], category: "language" },
  { id: "cpp", label: "C++", aliases: ["c++", "cpp"], category: "language" },
  { id: "c", label: "C", aliases: ["c programming"], category: "language" },
  { id: "go", label: "Go", aliases: ["go", "golang"], category: "language" },
  { id: "rust", label: "Rust", aliases: ["rust"], category: "language" },
  { id: "php", label: "PHP", aliases: ["php"], category: "language" },
  { id: "ruby", label: "Ruby", aliases: ["ruby"], category: "language" },
  { id: "swift", label: "Swift", aliases: ["swift"], category: "language" },
  { id: "kotlin", label: "Kotlin", aliases: ["kotlin"], category: "language" },
  { id: "dart", label: "Dart", aliases: ["dart"], category: "language" },
  { id: "sql", label: "SQL", aliases: ["sql", "structured query language"], category: "language" },
  { id: "r_lang", label: "R", aliases: ["r language", "r programming"], category: "language" },
  { id: "scala", label: "Scala", aliases: ["scala"], category: "language" },

  // Frontend frameworks/libraries
  { id: "react", label: "React", aliases: ["react", "react.js", "reactjs"], category: "framework" },
  { id: "react_native", label: "React Native", aliases: ["react native", "react-native"], category: "framework" },
  { id: "angular", label: "Angular", aliases: ["angular", "angular.js", "angularjs"], category: "framework" },
  { id: "vue", label: "Vue", aliases: ["vue", "vue.js", "vuejs"], category: "framework" },
  { id: "nextjs", label: "Next.js", aliases: ["next.js", "nextjs", "next js"], category: "framework" },
  { id: "html", label: "HTML", aliases: ["html", "html5"], category: "language" },
  { id: "css", label: "CSS", aliases: ["css", "css3"], category: "language" },
  { id: "tailwind", label: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"], category: "framework" },
  { id: "sass", label: "Sass", aliases: ["sass", "scss"], category: "framework" },
  { id: "redux", label: "Redux", aliases: ["redux"], category: "framework" },

  // Backend frameworks
  { id: "nodejs", label: "Node.js", aliases: ["node.js", "nodejs", "node js", "node"], category: "framework" },
  { id: "express", label: "Express", aliases: ["express", "express.js", "expressjs"], category: "framework" },
  { id: "django", label: "Django", aliases: ["django"], category: "framework" },
  { id: "flask", label: "Flask", aliases: ["flask"], category: "framework" },
  { id: "fastapi", label: "FastAPI", aliases: ["fastapi", "fast api"], category: "framework" },
  { id: "spring", label: "Spring", aliases: ["spring framework"], category: "framework" },
  { id: "spring_boot", label: "Spring Boot", aliases: ["spring boot", "springboot"], category: "framework" },
  { id: "dotnet", label: ".NET", aliases: [".net", "dotnet", "asp.net", "asp.net core"], category: "framework" },
  { id: "graphql", label: "GraphQL", aliases: ["graphql"], category: "tool" },
  { id: "rest_api", label: "REST APIs", aliases: ["rest api", "rest apis", "restful api", "restful apis", "rest"], category: "tool" },

  // Data / databases
  { id: "mysql", label: "MySQL", aliases: ["mysql"], category: "database" },
  { id: "postgresql", label: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"], category: "database" },
  { id: "mongodb", label: "MongoDB", aliases: ["mongodb", "mongo"], category: "database" },
  { id: "redis", label: "Redis", aliases: ["redis"], category: "database" },
  { id: "elasticsearch", label: "Elasticsearch", aliases: ["elasticsearch", "elastic search"], category: "database" },
  { id: "firebase", label: "Firebase", aliases: ["firebase", "firestore"], category: "platform" },
  { id: "dynamodb", label: "DynamoDB", aliases: ["dynamodb"], category: "database" },
  { id: "sqlite", label: "SQLite", aliases: ["sqlite"], category: "database" },

  // Cloud / infra
  { id: "aws", label: "AWS", aliases: ["aws", "amazon web services"], category: "cloud" },
  { id: "azure", label: "Azure", aliases: ["azure", "microsoft azure"], category: "cloud" },
  { id: "gcp", label: "Google Cloud", aliases: ["gcp", "google cloud", "google cloud platform"], category: "cloud" },
  { id: "docker", label: "Docker", aliases: ["docker", "docker compose", "containerization"], category: "tool" },
  { id: "kubernetes", label: "Kubernetes", aliases: ["kubernetes", "k8s"], category: "tool" },
  { id: "ci_cd", label: "CI/CD", aliases: ["ci/cd", "ci cd", "continuous integration", "continuous deployment", "continuous delivery"], category: "methodology" },
  { id: "jenkins", label: "Jenkins", aliases: ["jenkins"], category: "tool" },
  { id: "terraform", label: "Terraform", aliases: ["terraform", "iac", "infrastructure as code"], category: "tool" },
  { id: "linux", label: "Linux", aliases: ["linux", "unix"], category: "platform" },
  { id: "nginx", label: "Nginx", aliases: ["nginx"], category: "tool" },

  // Dev tools / methodology
  { id: "git", label: "Git", aliases: ["git"], category: "tool" },
  { id: "github", label: "GitHub", aliases: ["github"], category: "tool" },
  { id: "gitlab", label: "GitLab", aliases: ["gitlab"], category: "tool" },
  { id: "jira", label: "Jira", aliases: ["jira"], category: "tool" },
  { id: "agile", label: "Agile", aliases: ["agile"], category: "methodology" },
  { id: "scrum", label: "Scrum", aliases: ["scrum"], category: "methodology" },
  { id: "testing", label: "Automated Testing", aliases: ["unit testing", "automated testing", "test automation"], category: "methodology" },
  { id: "jest", label: "Jest", aliases: ["jest"], category: "tool" },
  { id: "cypress", label: "Cypress", aliases: ["cypress"], category: "tool" },
  { id: "selenium", label: "Selenium", aliases: ["selenium"], category: "tool" },

  // Data / ML
  { id: "machine_learning", label: "Machine Learning", aliases: ["machine learning", "ml"], category: "domain" },
  { id: "deep_learning", label: "Deep Learning", aliases: ["deep learning", "dl"], category: "domain" },
  { id: "tensorflow", label: "TensorFlow", aliases: ["tensorflow"], category: "tool" },
  { id: "pytorch", label: "PyTorch", aliases: ["pytorch", "torch"], category: "tool" },
  { id: "pandas", label: "Pandas", aliases: ["pandas"], category: "tool" },
  { id: "numpy", label: "NumPy", aliases: ["numpy"], category: "tool" },
  { id: "data_analysis", label: "Data Analysis", aliases: ["data analysis", "data analytics"], category: "domain" },
  { id: "power_bi", label: "Power BI", aliases: ["power bi", "powerbi"], category: "tool" },
  { id: "tableau", label: "Tableau", aliases: ["tableau"], category: "tool" },
  { id: "excel", label: "Excel", aliases: ["excel", "ms excel", "microsoft excel"], category: "tool" },

  // Design
  { id: "figma", label: "Figma", aliases: ["figma"], category: "tool" },
  { id: "ui_ux", label: "UI/UX Design", aliases: ["ui/ux", "ui ux", "user experience design", "user interface design"], category: "domain" },
  { id: "wireframing", label: "Wireframing", aliases: ["wireframing", "wireframes"], category: "tool" },
  { id: "photoshop", label: "Photoshop", aliases: ["photoshop", "adobe photoshop"], category: "tool" },

  // Soft skills (kept separate so scoring can treat them lightly rather
  // than as hard technical requirements)
  { id: "communication", label: "Communication", aliases: ["communication", "communication skills"], category: "softskill" },
  { id: "leadership", label: "Leadership", aliases: ["leadership"], category: "softskill" },
  { id: "teamwork", label: "Teamwork", aliases: ["teamwork", "collaboration", "cross-functional collaboration"], category: "softskill" },
  { id: "problem_solving", label: "Problem Solving", aliases: ["problem solving", "problem-solving", "analytical skills"], category: "softskill" },
  { id: "time_management", label: "Time Management", aliases: ["time management"], category: "softskill" },
  { id: "project_management", label: "Project Management", aliases: ["project management"], category: "domain" },
  { id: "mentoring", label: "Mentoring", aliases: ["mentoring", "mentorship"], category: "softskill" },
];

/**
 * alias (lowercase, normalized whitespace) -> skill id.
 * Built once; longer/more-specific aliases are matched before shorter ones
 * by the matcher (see skillMatcher.js), not by ordering here.
 */
const ALIAS_TO_ID = new Map();
for (const skill of SKILLS) {
  for (const alias of skill.aliases) {
    ALIAS_TO_ID.set(alias.toLowerCase(), skill.id);
  }
}

const BY_ID = new Map(SKILLS.map((s) => [s.id, s]));

/** All aliases sorted longest-first so multi-word aliases are tried before their shorter substrings (e.g. "spring boot" before "spring"). */
const ALIASES_LONGEST_FIRST = Array.from(ALIAS_TO_ID.keys()).sort((a, b) => b.length - a.length);

module.exports = { SKILLS, ALIAS_TO_ID, BY_ID, ALIASES_LONGEST_FIRST };
