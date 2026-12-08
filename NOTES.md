# Engineering Notes
- **What broke:** `normalize_city` missed capitalized city aliases; `min_years` picked `nums[-1]` instead of the minimum (dropping `0-2 yrs` and `1-3 years`); `dedupe` was case-sensitive and did not normalize tracking URLs.
- **What was fixed:** Lowercased alias lookup and normalized whitespace in `normalize_city`, used `min(...)` in `min_years`, and updated `dedupe` for case-insensitive `(company, title, normalized_city)` and tracking-param stripping without editing `tests/test_feed.py`.
- **What was added:** `search(jobs, city, role_contains, fresher_only)` in `jobfeed/feed.py`, FastAPI `GET /jobs` + `/health` in `jobfeed/api.py`, `pyproject.toml`, `tests/test_search_api.py`, and a mobile-first React + Vite UI (`frontend/`).
- **What was discarded:** Replaced horizontal-scrolling mobile city chips and card footer dividers after 390px review clipped `Pune` off-screen; kept card fields strictly to `data/jobs.json` without fabricating salary or descriptions.
- **Not completed:** Cloud deployment for the FastAPI backend (no Python PaaS CLI/account configured here; backend runs locally while the frontend static build deploys via GitHub Pages).
- **Testing performed:** `pytest -v` (7/7 passed), `npm run build` + `npm run build:static`, JS/Python parity check, and browser verification at 1280×800 and 390×844 across all filter states.
