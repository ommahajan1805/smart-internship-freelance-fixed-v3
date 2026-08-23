import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "../../../ui/Alert";
import { api } from "../../../utils/api";

export default function CompanyApplicants() {
  const [searchParams] = useSearchParams();
  const [internships, setInternships] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedInternshipId, setSelectedInternshipId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [applicants, setApplicants] = useState([]);
  const [bids, setBids] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError("");
      try {
        const [i, p] = await Promise.all([api.companyInternshipsMine(), api.companyProjectsMine()]);
        if (cancelled) return;
        setInternships(i.items || []);
        setProjects(p.items || []);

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

  return (
    <div>
      <h2 className="text-xl font-bold">Applicants & bids</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Select a listing to view applicants or bids.
      </p>

      {error ? <div className="mt-4"><Alert tone="error">{error}</Alert></div> : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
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
                <div key={a._id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="font-semibold">{a.studentId?.name || "Student"}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">{a.studentId?.email}</div>
                  <div className="mt-2 text-sm text-slate-700 dark:text-slate-300">{a.message}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">Project bids</div>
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
              <Alert>No bids yet.</Alert>
            ) : (
              bids.map((b) => (
                <div key={b._id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold">{b.studentId?.name || "Student"}</div>
                    <div className="text-sm font-bold">₹{b.amount}</div>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">{b.studentId?.email}</div>
                  <div className="mt-2 text-sm text-slate-700 dark:text-slate-300">{b.message}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

