# Smart Internship + Freelance (Fixed)

## Database
The backend uses real MongoDB via Mongoose. For local development, no setup is required:
if `MONGO_URI` is not set (or `USE_IN_MEMORY_DB=true`), the backend automatically starts an
in-process MongoDB engine via `mongodb-memory-server` — a real MongoDB, just not one you have
to install or run yourself. Data does not persist across restarts in this mode.

For a real deployment, set `MONGO_URI` to a real MongoDB connection string (self-hosted or
Atlas) and leave `USE_IN_MEMORY_DB` unset/`false`.

## What was fixed
- CORS was fixed so the frontend can talk to the backend even if Vite starts on `5174`, `5175`, or another localhost port.
- The broken copied `node_modules` issue was removed from the project package. Install dependencies fresh on your machine.

## Run on Windows
Open **3 terminals** in the project folder.

### Terminal 1 (root)
```powershell
npm install
```

### Terminal 2 (backend)
```powershell
cd backend
npm install
npm run dev
```
Backend health check: `http://localhost:8787/health`

### Terminal 3 (frontend)
```powershell
cd frontend
npm install
npm run dev
```

Then open the frontend URL shown by Vite.

## Important
- Do **not** use old copied `node_modules` folders from another system.
- If you still get a frontend startup error, delete `frontend/node_modules` and run `npm install` again.
- Signup and login now work without installing MongoDB.

## Frontend API base
The frontend defaults to:
```env
VITE_API_BASE=http://localhost:8787
```
If needed, create `frontend/.env` with that value.
