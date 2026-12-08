# Beep — Next-Gen Early-Career Job Discovery

A mobile-first job discovery app and Python data-processing API designed for freshers and early-career talent, paired with Taste Skill design principles and live job data sourced directly from official company career boards.

- **Repository:** https://github.com/naufils/beep-job-feed
- **Live Frontend (GitHub Pages):** https://naufils.github.io/beep-job-feed/

## Overview

1. **Starter Engine & Bug Fixes (`jobfeed/feed.py`):** Fixes city alias case-folding, minimum experience parsing (`0-2 yrs`, `1-3 years`), and case-insensitive / tracking-param deduplication on `data/jobs.json`, while adding `search(jobs, city=None, role_contains=None, fresher_only=True)`.
2. **Authentic Live Career Pipeline (`scripts/fetch_real_jobs.py` -> `data/live_jobs.json`):** Fetches real early-career roles directly from official Greenhouse, Lever, Ashby, and SmartRecruiters career endpoints (`Stripe`, `NielsenIQ`, `NICE`, `Rubrik`, `Okta`, `Elastic`, `Groww`, `MongoDB`, `Zscaler`, `Supabase`, `Airbnb`, `GitLab`, `CRED`, `Notion`), parses actual experience requirements from job descriptions, strips boilerplate, and verifies URLs are active (filtering out 404/410 postings).
3. **End-to-End Mobile App (`frontend/`):** Guided by `.agents/skills/taste-skill/`, opens with an animated Obsidian Ink + Electric Lime splash screen, lightweight city/track onboarding (no signup wall), editorial job cards with company marks, full job detail view, and a transparent external career-page handoff modal.

## Tech Stack

- **Backend:** Python 3, FastAPI, Uvicorn, Pytest, HTTPX
- **Frontend:** React 18, Vite 5, Vanilla CSS (`Space Grotesk` + `Inter`, design tokens)
- **Data Sources:** Official Greenhouse, Lever, Ashby, and SmartRecruiters public career APIs (`data/live_jobs.json`), plus preserved `data/jobs.json` for starter unit tests

## Installation

### 1. Backend Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Refresh Live Career Jobs (Optional)

```bash
PYTHONPATH=. .venv/bin/python scripts/fetch_real_jobs.py
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

## Running Locally

### Backend API (FastAPI)

Start the API server from the repository root:

```bash
uvicorn jobfeed.api:app --reload --port 8000
```

- Serves `GET /jobs` (starter feed from `data/jobs.json`), `GET /live-jobs` (authentic career-board feed from `data/live_jobs.json`), and `GET /health`.
- If `frontend/dist` has been built (`cd frontend && npm run build`), FastAPI also serves the app at `http://127.0.0.1:8000/`.

### Frontend Dev Server (Vite + API Proxy)

In a second terminal (with the backend running on port `8000`):

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/jobs`, `/live-jobs`, and `/health` to `http://127.0.0.1:8000`.

### Frontend Standalone Static Build

To build a standalone static bundle that reads synced `./data/live_jobs.json` directly:

```bash
cd frontend
npm run build:static
```

## Running Tests

From the repository root:

```bash
pytest -v
```

## API Endpoint Examples

Starter endpoint:
```bash
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst"
```

Live career-board endpoint:
```bash
curl "http://127.0.0.1:8000/live-jobs?city=Pune&fresher_only=true"
```

Example `/jobs` response (`200 OK`):

```json
{
  "count": 1,
  "filters": {
    "city": "Pune",
    "q": "analyst",
    "fresher_only": true
  },
  "available_cities": ["Bengaluru", "Gurugram", "Hyderabad", "Mumbai", "New Delhi", "Pune", "Remote"],
  "jobs": [
    {
      "id": "J156",
      "title": "Data Analyst",
      "company": "Acme Labs",
      "city": "Pune",
      "experience": "0-2 yrs",
      "posted_on": "2026-11-13",
      "url": "https://jobs.example.com/156"
    }
  ]
}
```

## Known Limitations

- **Unavailable ATS fields:** Most companies in Greenhouse, Lever, and SmartRecruiters do not publish structured salary ranges or explicit years-of-experience fields in API metadata; the UI displays compensation only when disclosed and marks unstated fields transparently rather than fabricating data.
- **Static snapshot on GitHub Pages:** The GitHub Pages deployment serves the verified `data/live_jobs.json` snapshot built via `scripts/fetch_real_jobs.py` rather than hitting a hosted Python server; refreshing live jobs requires running `scripts/fetch_real_jobs.py` or calling the local FastAPI backend.
- **Bot-protected corporate pages:** Some corporate career domains (e.g., `rubrik.com`) return HTTP 403 to automated headless `HEAD` probes even when their Greenhouse ATS API confirms the role is active; those active postings are kept and open cleanly in a real user browser.
- **Backend hosting:** No Python PaaS CLI/account is configured in this environment, so the FastAPI backend is documented for local execution (`uvicorn`).
