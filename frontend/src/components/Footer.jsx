export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-10 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Smart Hub
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
              A career platform for students and freelancers — discover opportunities, build a
              standout resume, and prep for interviews, all in one place.
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Features
            </div>
            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              <li>Smart Profile & Resume Builder</li>
              <li>ATS Resume Checker</li>
              <li>AI Career Assistant & Mock Interview</li>
              <li>Internships, freelance projects & applicant management</li>
            </ul>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tech
            </div>
            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
              <li>React + Tailwind</li>
              <li>Node/Express + MongoDB</li>
              <li>Claude AI</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 text-xs text-slate-500 dark:text-slate-500">
          © {new Date().getFullYear()} Smart Hub
        </div>
      </div>
    </footer>
  );
}
