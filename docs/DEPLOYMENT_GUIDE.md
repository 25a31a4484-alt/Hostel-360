# Deploying HOSTEL 360 on Vercel

## What Runs on Vercel
- **Frontend**: React + Vite + Tailwind CSS static build served from `dist/`.
- **Backend (`/api/*`)**: Stateless Node.js Express API mounted as a Vercel Serverless Function (`api/index.ts` → `server/apiApp.ts`), powering:
  - `GET /api/health`
  - `POST /api/ai/categorize-complaint`
  - `POST /api/ai/analyze-feedback`
  - `POST /api/ai/hostel-insights`
  - `POST /api/ai/management-report`
  - `POST /api/ai/assistant`
  - `GET /api/export/files`, `/api/export/file`, `/api/export/download` (bundled via `includeFiles` in `vercel.json`)

## Steps to Deploy on Vercel
1. Push this repository to GitHub (e.g., `hostel-360`).
2. Import the repository in **Vercel** (`Add New...` → `Project`).
3. Keep the detected **Vite** settings (`vercel.json` automatically configures `buildCommand: "npm run build"`, `outputDirectory: "dist"`, and `/api/*` serverless routing).
4. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY`: your server-side Gemini API key (never prefixed with `VITE_`).
   - `APP_URL`: your deployed Vercel URL (optional, used for reference).
5. Click **Deploy**.
6. Verify your live backend at `https://<your-vercel-domain>/api/health` — it should return `{"status":"ok","runtime":"vercel-serverless","geminiConfigured":true,...}`.

## Important Note About the PHP & MySQL Backend
- Vercel natively runs the **Node.js serverless `/api/*` backend**, **not** Apache/PHP/MySQL.
- The interactive web preview runs in-browser with sample data (`localStorage`) backed by the live Gemini AI serverless routes on Vercel.
- To run the separate **`/php-backend/`** (`database.sql`, PDO, PHP sessions, `password_hash()`), deploy that folder to a PHP 8+ & MySQL host (such as local **XAMPP**, cPanel shared hosting, or a PHP container with managed MySQL) following `docs/INSTALLATION_XAMPP.md`.
