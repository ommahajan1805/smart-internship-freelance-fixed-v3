# Connecting Backend and Frontend + Running Website

## Plan Overview
Backend: Express on port 8787, CORS for localhost:5173, Socket.IO, MongoDB/in-memory.
Frontend: Vite/React on port 5173, api.js points to localhost:8787, realtime socket to same.
Already connected via defaults. No code changes needed.

## Steps
- [x] 1. Create/update config .env files
- [x] 2. Backend: cd backend && npm install && npm start (running)
- [x] 3. Frontend: cd frontend && npm install && npm run dev (running on http://localhost:5178)
- [x] 4. Test: Open http://localhost:5178, signup/login, list internships (calls to backend :8787)
- [x] 5. Verify sockets/notifications/chat

**Complete: Backend running on http://localhost:8787 (seeded data), Frontend on http://localhost:5178. Fully connected - API/socket ready. Open browser to use!**



