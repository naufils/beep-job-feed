# Beep — Next-Gen Early-Career Job Discovery

A mobile-first consumer job discovery app and Python data-processing API designed for freshers, students, and early-career candidates, built with Taste Skill design principles and live postings from official company career boards.

- **Repository:** https://github.com/naufils/beep-job-feed
- **Live Frontend (GitHub Pages):** https://naufils.github.io/beep-job-feed/

## Overview

1. **Starter Engine & Bug Fixes (`jobfeed/feed.py`):** Fixes city alias case-folding, minimum experience parsing (`0-2 yrs`, `1-3 years`), and case-insensitive / tracking-param deduplication on `data/jobs.json`, while adding `search(jobs, city=None, role_contains=None, fresher_only=True)`.
2. **Authentic Live Career Pipeline (`scripts/fetch_real_jobs.py` → `data/live_jobs.json`):** Aggregates active early-career openings directly from official Greenhouse, Lever, Ashby, and SmartRecruiters career endpoints (`Stripe`, `NielsenIQ`, `NICE`, `Rubrik`, `Okta`, `Elastic`, `Groww`, `MongoDB`, `Zscaler`, `Supabase`, `Airbnb`, `GitLab`, `Notion`), extracts verified skills and work modes (`Remote`, `Hybrid`, `Onsite` where disclosed), removes boilerplate, filters `3+` yr roles, and excludes closed `404`/`410` URLs.
3. **Complete End-to-End Mobile Experience (`frontend/`):** Guided by `.agents/skills/taste-skill/`, connects a 6-screen FTUX, 5-tab IA (`Discover`, `Search`, `Saved`, `Activity`, `Profile`), progressive preference tuning with resume-on-return, Job Detail with Save/Share/Similar Roles, and a 3-stage External Career Application & Return tracking flow.

## Tech Stack

- **Backend:** Python 3, FastAPI, Uvicorn, Pytest, HTTPX
- **Frontend:** React 18, Vite 5, Vanilla CSS (`Space Grotesk` + `Inter`, design tokens), Browser `localStorage`/`sessionStorage`
- **Data Sources:** Official Greenhouse, Lever, Ashby, and SmartRecruiters public career APIs (`data/live_jobs.json`), plus preserved `data/jobs.json` for starter unit tests

## Candidate Journey & Screen Inventory

- **FTUX:** `SplashScreen` → `IntroWelcomeScreen` (supports resuming abandoned onboarding) → `PreferenceTuningFlow` (4 progressive steps with skip & explain-why context + Step 5 Confirmation summary) → `PersonalizedLoadingScreen` → Personalized `Discover` (or `Home Zero State` if skipped).
- **Primary Navigation (Mobile Bottom Nav / Desktop Top Nav):**
  - `Discover`: Personalized or unpersonalized feed, search, city/track/eligibility filters, smart alternative suggestions on empty results, offline & error/retry states.
  - `Search`: Search landing with recent searches, popular keywords, track tiles, and location tiles.
  - `Saved`: Bookmarked opportunities with Undo removal and expired/unavailable saved-listing detection.
  - `Activity`: Transparent application log distinguishing `Initiated`, `Redirected`, and `Applied (self-reported)`.
  - `Profile`: Preference summary, guided re-tuning, reset, intro replay, and full local data deletion.
- **Evaluation & Apply Flow:** `JobDetailView` (facts grid, extracted skills, highlights, Save, Share, Similar Roles) → `ApplyHandoffModal` (external destination preview → external launch → Post-Redirect Return prompt).

## Installation & Running Locally

### 1. Backend Setup & Tests

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest -v
```

### 2. Refresh Live Career Jobs (Optional)

```bash
PYTHONPATH=. .venv/bin/python scripts/fetch_real_jobs.py
```

### 3. Run Backend & Frontend

```bash
uvicorn jobfeed.api:app --reload --port 8000
```

In a second terminal:
```bash
cd frontend
npm install
npm run dev
```

- FastAPI serves `GET /jobs`, `GET /live-jobs`, `GET /health`, and `frontend/dist` at `http://127.0.0.1:8000/`.
- Vite dev server runs at `http://localhost:5173` with API proxies.
- For standalone static hosting (`./data/live_jobs.json`): `cd frontend && npm run build:static`.

## API Endpoint Examples

```bash
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst"
curl "http://127.0.0.1:8000/live-jobs?city=Pune&fresher_only=true"
```

## Known Limitations

- **External application tracking:** Because Beep redirects candidates to employer ATS portals (`stripe.com`, `jobs.smartrecruiters.com`, etc.), it cannot automatically verify submission; application completion relies on explicit candidate confirmation (`Applied (self-reported)`).
- **Unavailable ATS fields:** Companies rarely publish salary ranges or uniform work modes in public ATS feeds; Beep displays verified values where present and states `"Not disclosed"` / `"Not specified"` otherwise.
- **No server accounts:** Preferences, saved jobs, recent searches, and activity live locally in browser storage (`localStorage`/`sessionStorage`) and do not sync across devices.
- **Static snapshot on GitHub Pages:** `https://naufils.github.io/beep-job-feed/` serves the synced `data/live_jobs.json` snapshot rather than a live Python server; backend hosting is local-only via `uvicorn`.
