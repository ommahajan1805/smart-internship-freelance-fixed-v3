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

