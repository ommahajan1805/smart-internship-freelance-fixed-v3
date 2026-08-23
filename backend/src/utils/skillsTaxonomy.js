// A curated list of common resume/job-description skills used to distinguish
// a "skills match" signal from generic keyword overlap. Not exhaustive.
const COMMON_SKILLS = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "PHP", "Ruby",
  "React", "Angular", "Vue", "Node.js", "Express", "Next.js", "Django", "Flask", "Spring",
  "HTML", "CSS", "Tailwind", "Sass", "Redux", "GraphQL", "REST", "REST APIs",
  "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Elasticsearch", "Firebase",
  "AWS", "Azure", "GCP", "Docker", "Kubernetes", "CI/CD", "Jenkins", "Terraform", "Linux",
  "Git", "GitHub", "GitLab", "Jira", "Agile", "Scrum",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Pandas", "NumPy", "Data Analysis",
  "Excel", "Power BI", "Tableau", "SEO", "Google Analytics", "Content Marketing", "Copywriting",
  "Figma", "Sketch", "Photoshop", "Illustrator", "Canva", "Wireframing", "User Research", "UI/UX",
  "Project Management", "Communication", "Leadership", "Product Management", "User Stories",
  "Accounting", "Tally", "Bookkeeping", "Financial Modeling",
  "Networking", "OWASP", "Penetration Testing", "Security",
  "Swift", "Kotlin", "Flutter", "Dart", "React Native", "Android", "iOS",
  "Testing", "Jest", "Cypress", "Selenium", "QA",
];

const COMMON_SKILLS_LOWER = COMMON_SKILLS.map((s) => s.toLowerCase());

module.exports = { COMMON_SKILLS, COMMON_SKILLS_LOWER };
