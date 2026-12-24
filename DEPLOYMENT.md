# Beyond Apply Deployment Guide

The frontend runs in local browser mode by default. API URLs in query parameters are ignored.

## Current Deployment Model

```text
Frontend: GitHub Pages
Backend: Render
Database: SQLite for prototype deployment
```

For a production multi-user version, move from SQLite to PostgreSQL and add authentication.

Current live backend:

```text
https://nexus-ai-api-upkl.onrender.com
```

## Deploy Backend On Render

Beyond Apply includes a Render blueprint at:

```text
render.yaml
```

Steps:

1. Go to Render.
2. Create a new Blueprint or Web Service from the GitHub repo.
3. Use the `render.yaml` configuration.
4. Confirm these environment variables:

```text
NEXUS_DB_PATH=/tmp/nexus.db
NEXUS_ALLOWED_ORIGINS=https://jasonbinong.github.io,http://127.0.0.1:8070,http://localhost:8070
```

5. Wait for the backend to deploy.
6. Open:

```text
https://YOUR-RENDER-SERVICE.onrender.com/health
```

Expected response:

```json
{"status":"ok","database":"/tmp/nexus.db"}
```

Note: Render free web services do not support persistent disks. The free deployment is suitable for public preview and testing, but data can reset when the service restarts. Use a paid persistent disk or PostgreSQL before real student users.

## Connect Frontend To Backend

For local development only, serve the frontend on http://127.0.0.1:8070. Export your workspace first. The API loads its own snapshot and has no per-user isolation. Use test data only.

In the developer console on that local origin, run `localStorage.setItem("nexus-ai-api-base", "http://127.0.0.1:8000")` and reload. To return to browser storage, run `localStorage.removeItem("nexus-ai-api-base")` and reload. Demo sessions always bypass the API.

## Deploy Backend On Railway

Railway can use the backend `Procfile`:

```text
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

Set the service root to:

```text
backend
```

Set environment variables:

```text
NEXUS_DB_PATH=/data/nexus.db
NEXUS_ALLOWED_ORIGINS=https://jasonbinong.github.io,http://127.0.0.1:8070,http://localhost:8070
```

If Railway does not provide persistent disk storage on the selected plan, use PostgreSQL instead of SQLite.

## Local Full-Stack Run

Backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload
```

Frontend:

```bash
python -m http.server 8070
```

Open:

```text
http://127.0.0.1:8070/
```

## Production Notes

Before real student users:

- Add authentication
- Add user-specific workspace ownership
- Move to PostgreSQL
- Add rate limiting
- Add clearer export/delete controls
- Add production logging
