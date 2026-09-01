import axios from "axios";

const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8787").replace(/\/$/, "");

const client = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 15000,
});

let token = "";
let onUnauthorized = null;

client.interceptors.request.use((config) => {
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const code = err?.response?.data?.error;
    const msg =
      err?.response?.data?.message ||
      (code === "VALIDATION_ERROR"
        ? "Please check your inputs."
        : code || (status ? `Request failed (${status})` : "Network error"));
    const hadAuthHeader = Boolean(err?.config?.headers?.Authorization);
    if (status === 401 && hadAuthHeader && onUnauthorized) onUnauthorized();
    const e = new Error(msg);
    e.status = status;
    e.code = code;
    throw e;
  }
);

export const api = {
  setToken(t) {
    token = t || "";
  },
  /** Called once by AuthProvider. Fires whenever an authenticated request
   * comes back 401 (expired/invalid token), so the whole app can react in
   * one place instead of every page handling session expiry separately. */
  setUnauthorizedHandler(fn) {
    onUnauthorized = fn;
  },
  async signup(payload) {
    const { data } = await client.post("/auth/signup", payload);
    return data;
  },
  async login(payload) {
    const { data } = await client.post("/auth/login", payload);
    return data;
  },
  async me() {
    const { data } = await client.get("/auth/me");
    return data;
  },
  async changePassword(payload) {
    const { data } = await client.post("/auth/change-password", payload);
    return data;
  },
  /** Placeholder upgrade flow — no real payment provider is connected yet.
   * Flips the account to the Pro plan directly so Pro-gated features can be
   * used and tested. Replace with a real checkout call once billing exists. */
  async devUpgrade() {
    const { data } = await client.post("/billing/dev-upgrade");
    return data;
  },
  async devDowngrade() {
    const { data } = await client.post("/billing/dev-downgrade");
    return data;
  },
  async listInternships(params) {
    const { data } = await client.get("/internships", { params });
    return data;
  },
  async listProjects(params) {
    const { data } = await client.get("/projects", { params });
    return data;
  },
  async applyInternship(id, payload) {
    const { data } = await client.post(`/internships/${id}/apply`, payload);
    return data;
  },
  async bidProject(id, payload) {
    const { data } = await client.post(`/projects/${id}/bid`, payload);
    return data;
  },
  async getProjectMatch(id) {
    const { data } = await client.get(`/projects/${id}/match`);
    return data;
  },
  async updateBidStatus(projectId, bidId, payload) {
    const { data } = await client.patch(`/projects/${projectId}/bids/${bidId}/status`, payload);
    return data;
  },
  async listMyProposals() {
    const { data } = await client.get("/projects/bids/mine");
    return data;
  },
  async updateProposal(bidId, payload) {
    const { data } = await client.patch(`/projects/bids/${bidId}`, payload);
    return data;
  },
  async companyInternshipsMine() {
    const { data } = await client.get("/internships/mine");
    return data;
  },
  async companyProjectsMine() {
    const { data } = await client.get("/projects/mine");
    return data;
  },
  async companyCreateInternship(payload) {
    const { data } = await client.post("/internships", payload);
    return data;
  },
  async companyCreateProject(payload) {
    const { data } = await client.post("/projects", payload);
    return data;
  },
  async companyUpdateInternship(id, payload) {
    const { data } = await client.patch(`/internships/${id}`, payload);
    return data;
  },
  async companyUpdateProject(id, payload) {
    const { data } = await client.patch(`/projects/${id}`, payload);
    return data;
  },
  async companyDeleteInternship(id) {
    const { data } = await client.delete(`/internships/${id}`);
    return data;
  },
  async companyDeleteProject(id) {
    const { data } = await client.delete(`/projects/${id}`);
    return data;
  },
  async companyApplicants(internshipId) {
    const { data } = await client.get(`/internships/${internshipId}/applicants`);
    return data;
  },
  async companyBids(projectId) {
    const { data } = await client.get(`/projects/${projectId}/bids`);
    return data;
  },
  async adminUsers() {
    const { data } = await client.get("/admin/users");
    return data;
  },
  async adminInternships() {
    const { data } = await client.get("/admin/internships");
    return data;
  },
  async adminProjects() {
    const { data } = await client.get("/admin/projects");
    return data;
  },

  // Advanced features
  async getRecommendations() {
    const { data } = await client.get("/recommendations");
    return data;
  },
  async getSkillGap() {
    const { data } = await client.get("/recommendations/skill-gap");
    return data;
  },
  async listAssessmentTests() {
    const { data } = await client.get("/assessments/tests");
    return data;
  },
  async getAssessmentTest(id) {
    const { data } = await client.get(`/assessments/tests/${id}`);
    return data;
  },
  async submitAssessmentTest(id, payload) {
    const { data } = await client.post(`/assessments/tests/${id}/submit`, payload);
    return data;
  },
  async myAssessmentAttempts() {
    const { data } = await client.get("/assessments/attempts/mine");
    return data;
  },
  async listBookmarks() {
    const { data } = await client.get("/bookmarks");
    return data;
  },
  async addBookmark(payload) {
    const { data } = await client.post("/bookmarks", payload);
    return data;
  },
  async removeBookmark(payload) {
    const { data } = await client.delete("/bookmarks", { data: payload });
    return data;
  },
  async listApplications() {
    const { data } = await client.get("/applications");
    return data;
  },
  async updateApplication(kind, id, payload) {
    const { data } = await client.patch(`/applications/${kind}/${id}`, payload);
    return data;
  },
  async listNotifications() {
    const { data } = await client.get("/notifications");
    return data;
  },
  async readAllNotifications() {
    const { data } = await client.post("/notifications/read-all");
    return data;
  },
  async listPortfolio() {
    const { data } = await client.get("/portfolio");
    return data;
  },
  async getPublicPortfolio(userId) {
    const { data } = await client.get(`/portfolio/public/${userId}`);
    return data;
  },
  async createPortfolioProject(payload) {
    const { data } = await client.post("/portfolio", payload);
    return data;
  },
  async updatePortfolioProject(id, payload) {
    const { data } = await client.patch(`/portfolio/${id}`, payload);
    return data;
  },
  async deletePortfolioProject(id) {
    const { data } = await client.delete(`/portfolio/${id}`);
    return data;
  },
  async listContracts() {
    const { data } = await client.get("/contracts");
    return data;
  },
  async getContract(id) {
    const { data } = await client.get(`/contracts/${id}`);
    return data;
  },
  async updateContractStatus(id, payload) {
    const { data } = await client.patch(`/contracts/${id}/status`, payload);
    return data;
  },
  async addMilestone(contractId, payload) {
    const { data } = await client.post(`/contracts/${contractId}/milestones`, payload);
    return data;
  },
  async updateMilestoneStatus(contractId, milestoneId, payload) {
    const { data } = await client.patch(`/contracts/${contractId}/milestones/${milestoneId}`, payload);
    return data;
  },
  async switchRole() {
    const { data } = await client.post("/profile/switch-role");
    return data;
  },
  async getFreelancerChat() {
    const { data } = await client.get("/ai/freelancer-chat");
    return data;
  },
  async sendFreelancerChat(message) {
    const { data } = await client.post("/ai/freelancer-chat", { message }, { timeout: 60000 });
    return data;
  },
  async draftProposal(payload) {
    const { data } = await client.post("/ai/proposal-draft", payload, { timeout: 60000 });
    return data;
  },
  async improveProposal(payload) {
    const { data } = await client.post("/ai/proposal-improve", payload, { timeout: 60000 });
    return data;
  },
  async checkProjectFit(projectId) {
    const { data } = await client.post("/ai/project-fit", { projectId }, { timeout: 60000 });
    return data;
  },

  // Recruiter Hub
  async getRecruiterDashboard() {
    const { data } = await client.get("/dashboard/recruiter");
    return data;
  },
  async updateApplicantStatus(internshipId, appId, payload) {
    const { data } = await client.patch(`/internships/${internshipId}/applicants/${appId}/status`, payload);
    return data;
  },
  async updateApplicantNotes(internshipId, appId, payload) {
    const { data } = await client.patch(`/internships/${internshipId}/applicants/${appId}/notes`, payload);
    return data;
  },
  async updateBidNotes(projectId, bidId, payload) {
    const { data } = await client.patch(`/projects/${projectId}/bids/${bidId}/notes`, payload);
    return data;
  },
  async listShortlists() {
    const { data } = await client.get("/shortlists");
    return data;
  },
  async getShortlist(id) {
    const { data } = await client.get(`/shortlists/${id}`);
    return data;
  },
  async createShortlist(payload) {
    const { data } = await client.post("/shortlists", payload);
    return data;
  },
  async deleteShortlist(id) {
    const { data } = await client.delete(`/shortlists/${id}`);
    return data;
  },
  async addToShortlist(id, candidateId) {
    const { data } = await client.post(`/shortlists/${id}/entries`, { candidateId });
    return data;
  },
  async removeFromShortlist(id, candidateId) {
    const { data } = await client.delete(`/shortlists/${id}/entries/${candidateId}`);
    return data;
  },
  async updateShortlistEntry(id, candidateId, payload) {
    const { data } = await client.patch(`/shortlists/${id}/entries/${candidateId}`, payload);
    return data;
  },
  async listInterviews() {
    const { data } = await client.get("/interviews");
    return data;
  },
  async createInterview(payload) {
    const { data } = await client.post("/interviews", payload);
    return data;
  },
  async updateInterview(id, payload) {
    const { data } = await client.patch(`/interviews/${id}`, payload);
    return data;
  },
  async searchTalent(params) {
    const { data } = await client.get("/talent", { params });
    return data;
  },
  async getPublicCompanyProfile(userId) {
    const { data } = await client.get(`/profile/company/${userId}`);
    return data;
  },
  async generateJobDescription(payload) {
    const { data } = await client.post("/ai-recruiter/job-description", payload, { timeout: 60000 });
    return data;
  },
  async explainCandidateMatch(payload) {
    const { data } = await client.post("/ai-recruiter/explain-match", payload, { timeout: 60000 });
    return data;
  },
  async getRecruiterChat() {
    const { data } = await client.get("/ai-recruiter/chat");
    return data;
  },
  async sendRecruiterChat(message) {
    const { data } = await client.post("/ai-recruiter/chat", { message }, { timeout: 60000 });
    return data;
  },

  // Profile + dashboard
  async getProfile() {
    const { data } = await client.get("/profile");
    return data;
  },
  async updateProfile(payload) {
    const { data } = await client.patch("/profile", payload);
    return data;
  },
  async getDashboard() {
    const { data } = await client.get("/dashboard");
    return data;
  },
  async getFreelancerDashboard() {
    const { data } = await client.get("/dashboard/freelancer");
    return data;
  },

  // Resumes
  async listResumes() {
    const { data } = await client.get("/resumes");
    return data;
  },
  async createResume(payload) {
    const { data } = await client.post("/resumes", payload);
    return data;
  },
  async getResume(id) {
    const { data } = await client.get(`/resumes/${id}`);
    return data;
  },
  async updateResume(id, payload) {
    const { data } = await client.patch(`/resumes/${id}`, payload);
    return data;
  },
  async deleteResume(id) {
    const { data } = await client.delete(`/resumes/${id}`);
    return data;
  },
  async duplicateResume(id) {
    const { data } = await client.post(`/resumes/${id}/duplicate`);
    return data;
  },
  async tailorResume(id, payload) {
    const { data } = await client.post(`/resumes/${id}/tailor`, payload);
    return data;
  },
  async exportResumePdf(id) {
    const { data } = await client.get(`/resumes/${id}/export.pdf`, { responseType: "blob" });
    return data;
  },
  async applyResumeSuggestions(id, payload) {
    const { data } = await client.post(`/resumes/${id}/apply-suggestions`, payload);
    return data;
  },

  // ATS Checker
  async analyzeResume({ file, jobDescription, jobTitle }) {
    const form = new FormData();
    form.append("resume", file);
    form.append("jobDescription", jobDescription);
    if (jobTitle) form.append("jobTitle", jobTitle);
    const { data } = await client.post("/ats/analyze", form);
    return data;
  },
  async listAtsReports() {
    const { data } = await client.get("/ats/reports");
    return data;
  },
  async getAtsReport(id) {
    const { data } = await client.get(`/ats/reports/${id}`);
    return data;
  },
  async deleteAtsReport(id) {
    const { data } = await client.delete(`/ats/reports/${id}`);
    return data;
  },
  async applyAtsSuggestions(reportId, payload) {
    const { data } = await client.post(`/ats/reports/${reportId}/apply`, payload);
    return data;
  },

  // AI Career Assistant
  async getCareerChat() {
    const { data } = await client.get("/ai/career-chat");
    return data;
  },
  async sendCareerChat(message) {
    const { data } = await client.post("/ai/career-chat", { message }, { timeout: 60000 });
    return data;
  },
  async generateCoverLetter(payload) {
    const { data } = await client.post("/ai/cover-letter", payload, { timeout: 60000 });
    return data;
  },
  async generateRoadmap(payload) {
    const { data } = await client.post("/ai/roadmap", payload, { timeout: 60000 });
    return data;
  },
  async reviewLinkedIn(payload) {
    const { data } = await client.post("/ai/linkedin-review", payload, { timeout: 60000 });
    return data;
  },
  async getResumeSuggestions(resumeId) {
    const { data } = await client.post("/ai/resume-suggestions", { resumeId }, { timeout: 60000 });
    return data;
  },
  async improveSummary(resumeId) {
    const { data } = await client.post("/ai/improve-summary", { resumeId }, { timeout: 60000 });
    return data;
  },
  async tailorResumeContent(payload) {
    const { data } = await client.post("/ai/tailor-resume", payload, { timeout: 60000 });
    return data;
  },
  async getMockInterview() {
    const { data } = await client.get("/ai/mock-interview");
    return data;
  },
  async startMockInterview(payload) {
    const { data } = await client.post("/ai/mock-interview/start", payload, { timeout: 60000 });
    return data;
  },
  async answerMockInterview(answer) {
    const { data } = await client.post("/ai/mock-interview", { answer }, { timeout: 60000 });
    return data;
  },
  async resetMockInterview() {
    const { data } = await client.delete("/ai/mock-interview");
    return data;
  },

  // Chat
  async listChatThreads() {
    const { data } = await client.get("/chat/threads");
    return data;
  },
  async createChatThread(payload) {
    const { data } = await client.post("/chat/threads", payload);
    return data;
  },
  async listChatMessages(threadId) {
    const { data } = await client.get(`/chat/threads/${threadId}/messages`);
    return data;
  },
  async sendChatMessage(threadId, payload) {
    const { data } = await client.post(`/chat/threads/${threadId}/messages`, payload);
    return data;
  },
};

