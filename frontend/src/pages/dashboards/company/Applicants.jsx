import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { Input } from "../../../ui/Form";
import { api } from "../../../utils/api";

const APPLICANT_STATUSES = ["reviewing", "assessment", "shortlisted", "interview", "offer", "hired", "rejected"];
const BID_STATUSES = ["viewed", "shortlisted", "interview", "accepted", "rejected"];

function MatchBadge({ percent }) {
  if (percent === null || percent === undefined) return null;
  const tone =
    percent >= 70
      ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
      : percent >= 40
      ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
      : "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400";
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${tone}`}>{percent}% match</span>;
}

function Stars({ value, onChange }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(value === n ? null : n)}
          className={n <= (value || 0) ? "text-amber-500" : "text-slate-300 dark:text-slate-700"}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function CandidateCard({ person, statuses, status, matchPercent, message, extra, onStatusChange, onSaveNotes, onShortlist, onSchedule }) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState(person.notes || person.recruiterNotes || "");
  const [rating, setRating] = useState(person.recruiterRating ?? null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await onSaveNotes(notes, rating);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="font-semibold">{person.name || "Candidate"}</div>
            <MatchBadge percent={matchPercent} />
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400">{person.email}</div>
        </div>
        {extra}
      </div>
      <div className="mt-2 text-sm text-slate-700 dark:text-slate-300">{message}</div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select
          value={statuses.includes(status) ? status : statuses[0]}
          onChange={(e) => onStatusChange(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s === "accepted" ? "Accept (creates contract)" : s[0].toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onShortlist(person.id)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          + Shortlist
        </button>
        <button
          type="button"
          onClick={() => onSchedule(person.id)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          Schedule interview
        </button>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-xs font-semibold text-accent-600 hover:underline dark:text-accent-400"
        >
          {expanded ? "Hide notes" : "Notes & rating"}
        </button>
      </div>

      {expanded ? (
        <div className="mt-2 space-y-2 rounded-xl border border-slate-200 p-2 dark:border-slate-800">
          <Stars value={rating} onChange={setRating} />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Internal notes — only visible to your team"
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          />
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-accent-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-accent-500 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ScheduleModal({ open, onClose, onSubmit }) {
  const [scheduledAt, setScheduledAt] = useState("");
  const [interviewType, setInterviewType] = useState("video");
  const [meetingLink, setMeetingLink] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ scheduledAt, interviewType, meetingLink, note });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-x-0 top-10 mx-auto w-[92%] max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-950">
        <h3 className="text-lg font-bold">Schedule interview</h3>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200">Date & time</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200">Type</label>
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
            >
              <option value="video">Video call</option>
              <option value="phone">Phone</option>
              <option value="onsite">Onsite</option>
              <option value="technical">Technical</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200">Meeting link (optional)</label>
            <Input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="https://..." />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800 dark:text-slate-200">Note (optional)</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-accent-600 px-3 py-2 text-sm font-semibold text-white hover:bg-accent-500 disabled:opacity-60"
            >
              {saving ? "Scheduling…" : "Schedule"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CompanyApplicants() {
  const [searchParams] = useSearchParams();
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedInternshipId, setSelectedInternshipId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [applicants, setApplicants] = useState([]);
  const [bids, setBids] = useState([]);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [shortlists, setShortlists] = useState([]);
  const [scheduleFor, setScheduleFor] = useState(null); // { candidateId, kind }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError("");
      try {
        const [i, p, s] = await Promise.all([api.companyInternshipsMine(), api.companyProjectsMine(), api.listShortlists()]);
        if (cancelled) return;
        setInternships(i.items || []);
        setProjects(p.items || []);
        setShortlists(s.items || []);

        const internshipIdFromUrl = searchParams.get("internshipId") || "";
        const projectIdFromUrl = searchParams.get("projectId") || "";
        if (internshipIdFromUrl) {
          setSelectedProjectId("");
          setSelectedInternshipId(internshipIdFromUrl);
          setApplicants([]);
          loadApplicants(internshipIdFromUrl);
        }
        if (projectIdFromUrl) {
          setSelectedInternshipId("");
          setSelectedProjectId(projectIdFromUrl);
          setBids([]);
          loadBids(projectIdFromUrl);
        }
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to load.");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  async function loadApplicants(id) {
    setError("");
    try {
      const res = await api.companyApplicants(id);
      setApplicants(res.applicants || []);
    } catch (e) {
      setError(e.message || "Failed.");
    }
  }

  async function loadBids(id) {
    setError("");
    try {
      const res = await api.companyBids(id);
      setBids(res.bids || []);
    } catch (e) {
      setError(e.message || "Failed.");
    }
  }

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function onApplicantStatus(app, status) {
    setError("");
    try {
      const res = await api.updateApplicantStatus(selectedInternshipId, app._id, { status });
      setApplicants((cur) => cur.map((a) => (a._id === app._id ? { ...a, status: res.application.status } : a)));
    } catch (e) {
      setError(e.message || "Failed to update status.");
    }
  }

  async function onBidStatusChange(bid, status) {
    if (status === "accepted" && !window.confirm("Accept this proposal? This creates a contract with this freelancer.")) {
      return;
    }
    setError("");
    try {
      const res = await api.updateBidStatus(selectedProjectId, bid._id, { status });
      setBids((cur) => cur.map((b) => (b._id === bid._id ? { ...b, status: res.bid.status } : b)));
    } catch (e) {
      setError(e.message || "Failed to update proposal status.");
    }
  }

  async function onApplicantNotes(app, notes, recruiterRating) {
    await api.updateApplicantNotes(selectedInternshipId, app._id, { notes, recruiterRating });
    notify("Notes saved.");
  }

  async function onBidNotes(bid, recruiterNotes, recruiterRating) {
    await api.updateBidNotes(selectedProjectId, bid._id, { recruiterNotes, recruiterRating });
    notify("Notes saved.");
  }

  async function onShortlist(candidateId) {
    let listId = shortlists[0]?._id;
    if (!listId) {
      const name = window.prompt("Name this shortlist (e.g. \"Frontend Intern — Sept 2026\"):");
      if (!name) return;
      const res = await api.createShortlist({ name });
      setShortlists((cur) => [res.item, ...cur]);
      listId = res.item._id;
    }
    try {
      await api.addToShortlist(listId, candidateId);
      notify("Added to shortlist.");
    } catch (e) {
      setError(e.message || "Failed to shortlist.");
    }
  }

  async function onScheduleSubmit(form) {
    try {
      await api.createInterview({
        studentId: scheduleFor.candidateId,
        kind: scheduleFor.kind,
        internshipId: scheduleFor.kind === "internship" ? selectedInternshipId : undefined,
        projectId: scheduleFor.kind === "project" ? selectedProjectId : undefined,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        interviewType: form.interviewType,
        meetingLink: form.meetingLink,
        note: form.note,
      });
      setScheduleFor(null);
      notify("Interview scheduled.");
    } catch (e) {
      setError(e.message || "Failed to schedule interview.");
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold">Applications</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Review candidates and freelancer proposals — see match scores, add notes, shortlist, and schedule interviews.
      </p>

      {toast ? <div className="mt-4"><Alert tone="success">{toast}</Alert></div> : null}
      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Internship applicants</div>
          <select
            value={selectedInternshipId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedInternshipId(id);
              setApplicants([]);
              if (id) loadApplicants(id);
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            <option value="">Select internship…</option>
            {internships.map((it) => (
              <option key={it._id} value={it._id}>
                {it.title}
              </option>
            ))}
          </select>

          <div className="mt-3 space-y-2">
            {selectedInternshipId && applicants.length === 0 ? (
              <Alert>No applicants yet.</Alert>
            ) : (
              applicants.map((a) => (
                <CandidateCard
                  key={a._id}
                  person={{
                    id: a.studentId?._id,
                    name: a.studentId?.name,
                    email: a.studentId?.email,
                    notes: a.notes,
                    recruiterRating: a.recruiterRating,
                  }}
                  statuses={APPLICANT_STATUSES}
                  status={a.status}
                  matchPercent={a.matchPercent}
                  message={a.message}
                  onStatusChange={(status) => onApplicantStatus(a, status)}
                  onSaveNotes={(notes, rating) => onApplicantNotes(a, notes, rating)}
                  onShortlist={onShortlist}
                  onSchedule={(candidateId) => setScheduleFor({ candidateId, kind: "internship" })}
                />
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Project proposals</div>
          <select
            value={selectedProjectId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedProjectId(id);
              setBids([]);
              if (id) loadBids(id);
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-800 dark:bg-slate-950 dark:focus:border-accent-500 dark:focus:ring-accent-500/20"
          >
            <option value="">Select project…</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </select>

          <div className="mt-3 space-y-2">
            {selectedProjectId && bids.length === 0 ? (
              <Alert>No proposals yet.</Alert>
            ) : (
              bids.map((b) => (
                <CandidateCard
                  key={b._id}
                  person={{
                    id: b.studentId?._id,
                    name: b.studentId?.name,
                    email: b.studentId?.email,
                    recruiterNotes: b.recruiterNotes,
                    recruiterRating: b.recruiterRating,
                  }}
                  statuses={BID_STATUSES}
                  status={b.status}
                  matchPercent={b.matchPercent}
                  message={b.message}
                  extra={<div className="shrink-0 text-sm font-bold">₹{b.amount}</div>}
                  onStatusChange={(status) => onBidStatusChange(b, status)}
                  onSaveNotes={(notes, rating) => onBidNotes(b, notes, rating)}
                  onShortlist={onShortlist}
                  onSchedule={(candidateId) => setScheduleFor({ candidateId, kind: "project" })}
                />
              ))
            )}
          </div>
        </div>
      </div>

      <ScheduleModal open={Boolean(scheduleFor)} onClose={() => setScheduleFor(null)} onSubmit={onScheduleSubmit} />
    </div>
  );
}
