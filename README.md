# SkillBridge AI

Career skill-gap app: static frontend (Netlify) + Flask API (Render) + PostgreSQL.

```
index.html  styles.css  app.js  admin.js     <- frontend (Netlify)
backend/app.py  requirements.txt  Procfile   <- Flask API (Render)
.gitignore
```

## What the app does
- Students create an account, pick a target career and list skills they already have.
- The **Learning path** orders skills into Foundation, Core, Advanced and Job-ready phases. Each skill has YouTube course searches, a free website, and a copy-paste AI tutor prompt.
- Students set each skill to To learn / Learning / Done and log study hours. The **Progress** page shows readiness %, streak, 7-day hours, phase progress, estimated weeks to finish and recent activity. Everything starts from zero for each student.
- **Resume analyzer** (students): finds skills in a text PDF, scores resume completeness and suggests fixes, then can add the skills to the profile.
- **Admin**: password login showing every student, readiness, hours and last activity.
- Add or change careers, skills and resources in `backend/data.py`.

## Deploy backend (Render)
1. Push this whole folder to GitHub.
2. Render > New Web Service > your repo. Root Directory: `backend`.
3. Build: `pip install -r requirements.txt`  Start: `gunicorn app:app`
4. Environment variables:

| Variable | Value |
|---|---|
| `FRONTEND_ORIGIN` | your Netlify URL, e.g. `https://app-file-199772.netlify.app` (https, no trailing slash) |
| `SECRET_KEY` | 32+ random characters (changing it logs everyone out) |
| `ADMIN_PASSWORD` | strong password (or `ADMIN_PASSWORD_HASH`) |
| `DATABASE_URL` | PostgreSQL internal URL from Render |

Open `https://YOUR-RENDER-URL/api/health`: you should see `{"status":"ok"}`. Tables are created automatically (new tables: `students`, `progress`, `study_logs`).

Login uses signed tokens sent in an `Authorization` header, so it works across Netlify and Render without third-party cookies.

## Deploy frontend (Netlify)
Publish directory = repo root (the folder with `index.html`). The API URL is set once at the top of `app.js`.

## Local development
```bash
cd backend
python -m venv .venv && .venv\Scripts\activate     # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
set FRONTEND_ORIGIN=http://127.0.0.1:5500
set ADMIN_PASSWORD=local-admin-password
python app.py
```
Set `window.SKILLBRIDGE_API = "http://127.0.0.1:5000"` in `app.js` and serve the frontend with Live Server (port 5500).

## Notes
- Render's free tier sleeps when idle; the first request can take up to a minute.
- Resume PDFs must contain selectable text (no OCR) and are never stored.
- Study days use UTC. Tell students what data you store and get consent.
