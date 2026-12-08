# Beep — Fresher Job Feed

A mobile-first job discovery application and Python data-processing API built to help freshers quickly find entry-level opportunities (0–1 year experience) by city and role.

## Overview

`jobfeed/feed.py` cleans, deduplicates, and filters `data/jobs.json` (325 job records, including 25 tracking-URL duplicates and mixed city casing/aliases) into a structured fresher-only feed sorted newest first. A FastAPI backend exposes the search logic over HTTP (`GET /jobs`), and a React + Vite frontend provides a clean, mobile-first discovery interface.

- **Repository:** https://github.com/naufils/beep-job-feed
- **Live Frontend (GitHub Pages):** https://naufils.github.io/beep-job-feed/

## Tech Stack

- **Backend:** Python 3, FastAPI, Uvicorn, Pytest, HTTPX
- **Frontend:** React 18, Vite 5, Vanilla CSS (mobile-first design tokens, Inter typography)
- **Data:** `data/jobs.json` (single source of truth; synced to `frontend/public/data/jobs.json` during frontend builds)

## Installation

### 1. Backend Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Frontend Setup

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

- If `frontend/dist` has been built (`cd frontend && npm run build`), FastAPI also serves the frontend at `http://127.0.0.1:8000/`.
- Health check: `GET http://127.0.0.1:8000/health`

### Frontend Dev Server (Vite + API Proxy)

In a second terminal (with the backend running on port `8000`):

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/jobs` and `/health` requests to `http://127.0.0.1:8000`.

### Frontend Standalone Static Build

To build a standalone static bundle that reads `./data/jobs.json` directly without a Python server:

```bash
cd frontend
npm run build:static
```

## Running Tests

From the repository root:

```bash
pytest -q
```

Or explicitly via the virtual environment:

```bash
.venv/bin/pytest -v
```

## API Endpoint Example

```bash
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst"
```

Example response (`200 OK`):

```json
{
  "count": 1,
  "filters": {
    "city": "Pune",
    "q": "analyst",
    "fresher_only": true
  },
  "available_cities": [
    "Bengaluru",
    "Gurugram",
    "Hyderabad",
    "Mumbai",
    "New Delhi",
    "Pune",
    "Remote"
  ],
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

Query parameters:
- `city` (optional, max 100 chars): Filters by normalized city name (e.g., `Pune`, `Bangalore` -> `Bengaluru`, `Delhi` -> `New Delhi`).
- `q` (optional, max 100 chars): Case-insensitive substring search against job titles.
- `fresher_only` (optional boolean, default `true`): Set `fresher_only=false` to include experienced roles.

## Known Limitations

- **Dataset scope:** `data/jobs.json` contains 325 synthetic records without salary, job type, or job description fields; the UI only renders fields present in the dataset and does not fabricate missing attributes.
- **Data edge cases in source JSON:** A small number of synthetic records combine senior titles with fresher eligibility (e.g., `Senior Software Engineer` with `Internship`). Also, `fresher_feed` deduplicates by `(company, title, normalized_city)` before checking `is_fresher`, preserving the starter contract.
- **Backend hosting:** No Python PaaS CLI/account is configured in this environment, so the FastAPI backend is documented for local execution (`uvicorn`), while the static frontend build can be hosted standalone via GitHub Pages.
