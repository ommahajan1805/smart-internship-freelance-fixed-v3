import { useEffect, useState } from "react";
import Alert from "../../../ui/Alert";
import Modal from "../../../ui/Modal";
import { PrimaryButton } from "../../../ui/Form";
import { api } from "../../../utils/api";

function Option({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900">
      <input type="radio" checked={checked} onChange={onChange} className="mt-1" />
      <span>{children}</span>
    </label>
  );
}

export default function StudentAssessments() {
  const [tests, setTests] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [open, setOpen] = useState(false);
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [t, a] = await Promise.all([api.listAssessmentTests(), api.myAssessmentAttempts()]);
      setTests(t.items || []);
      setAttempts(a.items || []);
    } catch (e) {
      setError(e.message || "Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function start(testId) {
    setToast("");
    setError("");
    try {
      const res = await api.getAssessmentTest(testId);
      setTest(res.test);
      setAnswers(Array(res.test.questions.length).fill(-1));
      setOpen(true);
    } catch (e) {
      setError(e.message || "Failed to open test.");
    }
  }

  async function submit() {
    if (!test) return;
    setSubmitting(true);
    setToast("");
    try {
      const res = await api.submitAssessmentTest(test._id, { answers });
      setOpen(false);
      setToast(`Submitted. Score: ${res.attempt.score}/${res.attempt.maxScore} (${res.attempt.percentage}%)`);
      await load();
      setTimeout(() => setToast(""), 4500);
    } catch (e) {
      setToast(e.message || "Failed to submit.");
      setTimeout(() => setToast(""), 4500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Skill Assessments</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Take quick tests before applying. Your scorecards are saved.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      {loading ? (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Available tests</div>
            <div className="mt-3 space-y-2">
              {tests.map((t) => (
                <div key={t._id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {t.category} • {t.difficulty}
                  </div>
                  <div className="mt-2">
                    <button
                      onClick={() => start(t._id)}
                      className="rounded-xl bg-accent-600 px-3 py-2 text-xs font-semibold text-white hover:bg-accent-500"
                    >
                      Start test
                    </button>
                  </div>
                </div>
              ))}
              {tests.length === 0 ? <Alert>No tests available.</Alert> : null}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">My scorecards</div>
            <div className="mt-3 space-y-2">
              {attempts.length === 0 ? (
                <Alert>No attempts yet.</Alert>
              ) : (
                attempts.slice(0, 10).map((a) => (
                  <div key={a._id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="font-semibold">{a.testId?.title || "Test"}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {a.score}/{a.maxScore} • {a.percentage}%
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={open}
        title={test ? test.title : "Test"}
        subtitle="Answer all questions, then submit"
        onClose={() => setOpen(false)}
      >
        {test ? (
          <div className="space-y-4">
            {test.questions.map((q, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-sm font-bold">
                  Q{idx + 1}. {q.prompt}
                </div>
                <div className="mt-3 grid gap-2">
                  {q.options.map((opt, oi) => (
                    <Option
                      key={oi}
                      checked={answers[idx] === oi}
                      onChange={() =>
                        setAnswers((arr) => {
                          const next = [...arr];
                          next[idx] = oi;
                          return next;
                        })
                      }
                    >
                      {opt}
                    </Option>
                  ))}
                </div>
              </div>
            ))}
            <PrimaryButton disabled={submitting} onClick={submit} className="w-full">
              {submitting ? "Submitting…" : "Submit test"}
            </PrimaryButton>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

