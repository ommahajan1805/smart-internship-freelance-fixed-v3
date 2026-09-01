const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const http = require("http");
const { errorHandler } = require("./middleware/errorHandler");
const { createSocketServer } = require("./socket/socket");
const { createNotifier } = require("./socket/notify");
const { isAllowedOrigin } = require("./config/origins");

const authRoutes = require("./routes/auth");
const internshipRoutes = require("./routes/internships");
const projectRoutes = require("./routes/projects");
const adminRoutes = require("./routes/admin");
const bookmarkRoutes = require("./routes/bookmarks");
const notificationRoutes = require("./routes/notifications");
const assessmentRoutes = require("./routes/assessments");
const recommendationRoutes = require("./routes/recommendations");
const chatRoutes = require("./routes/chat");
const profileRoutes = require("./routes/profile");
const dashboardRoutes = require("./routes/dashboard");
const resumeRoutes = require("./routes/resumes");
const atsRoutes = require("./routes/ats");
const aiRoutes = require("./routes/ai");
const applicationRoutes = require("./routes/applications");
const portfolioRoutes = require("./routes/portfolio");
const contractRoutes = require("./routes/contracts");
const shortlistRoutes = require("./routes/shortlists");
const interviewRoutes = require("./routes/interviews");
const talentRoutes = require("./routes/talent");
const aiRecruiterRoutes = require("./routes/aiRecruiter");
const billingRoutes = require("./routes/billing");

// Builds the Express app + HTTP/socket server without starting to listen —
// callers (server.js for real runs, tests for supertest) own that step.
function createApp() {
  const app = express();
  const server = http.createServer(app);
  const io = createSocketServer(server);
  const notifier = createNotifier(io);
  app.set("io", io);
  app.set("notifier", notifier);
  app.use(
    cors({
      origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

  app.get("/health", (req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRoutes);
  app.use("/api/internships", internshipRoutes);
  app.use("/api/projects", projectRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/bookmarks", bookmarkRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/assessments", assessmentRoutes);
  app.use("/api/recommendations", recommendationRoutes);
  app.use("/api/chat", chatRoutes);
  app.use("/api/profile", profileRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/resumes", resumeRoutes);
  app.use("/api/ats", atsRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/portfolio", portfolioRoutes);
  app.use("/api/contracts", contractRoutes);
  app.use("/api/shortlists", shortlistRoutes);
  app.use("/api/interviews", interviewRoutes);
  app.use("/api/talent", talentRoutes);
  app.use("/api/ai-recruiter", aiRecruiterRoutes);
  app.use("/api/billing", billingRoutes);

  app.use(errorHandler);

  return { app, server, io };
}

module.exports = { createApp };
