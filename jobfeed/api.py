"""HTTP API for the Beep fresher job feed."""
import json
from pathlib import Path
from typing import Optional
import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from jobfeed.feed import load, normalize_city, search

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DATA_PATH = BASE_DIR / "data" / "jobs.json"
DEFAULT_LIVE_DATA_PATH = BASE_DIR / "data" / "live_jobs.json"
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"


def _load_jobs():
    data_path = Path(os.environ.get("JOBS_DATA_PATH", DEFAULT_DATA_PATH))
    try:
        return load(str(data_path))
    except (OSError, ValueError) as exc:
        raise HTTPException(
            status_code=500, detail="Unable to load job feed data."
        ) from exc


def _load_live_payload():
    live_path = Path(os.environ.get("LIVE_JOBS_DATA_PATH", DEFAULT_LIVE_DATA_PATH))
    try:
        with open(live_path, encoding="utf-8") as f:
            payload = json.load(f)
        if isinstance(payload, list):
            return {"fetched_at": None, "jobs": payload}
        return payload
    except (OSError, ValueError) as exc:
        raise HTTPException(
            status_code=500, detail="Unable to load live career feed data."
        ) from exc


def _filter_live_jobs(
    jobs,
    city: Optional[str] = None,
    q: Optional[str] = None,
    track: Optional[str] = None,
    fresher_only: bool = True,
):
    target_city = normalize_city(city).lower() if (city and city.strip()) else ""
    query = " ".join((q or "").strip().lower().split())
    target_track = (track or "").strip().lower()

    results = []
    for job in jobs:
        if fresher_only and not job.get("fresher_tier", True):
            continue
        if target_city and normalize_city(job.get("city")).lower() != target_city:
            continue
        if target_track:
            tags_low = [str(t).lower() for t in job.get("tags") or []]
            exp_low = str(job.get("experience") or "").lower()
            if target_track == "internship-newgrad":
                if "internship" not in exp_low and "new grad" not in exp_low and "internship" not in tags_low and "new grad" not in tags_low:
                    continue
            elif target_track not in tags_low:
                continue
        if query:
            haystack = " ".join(
                [
                    str(job.get("title") or ""),
                    str(job.get("company") or ""),
                    str(job.get("description_preview") or ""),
                    " ".join(job.get("tags") or []),
                ]
            ).lower()
            if query not in haystack:
                continue
        results.append(job)

    results.sort(key=lambda j: str(j.get("posted_on") or ""), reverse=True)
    return results


def create_app():
    application = FastAPI(
        title="Beep Fresher Job Feed API",
        version="1.0.0",
        description="Clean, deduplicated entry-level job feed API.",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["GET"],
        allow_headers=["*"],
    )

    @application.get("/health")
    def health():
        return {"status": "ok"}

    @application.get("/jobs")
    def get_jobs(
        city: Optional[str] = Query(default=None, max_length=100),
        q: Optional[str] = Query(default=None, max_length=100),
        fresher_only: bool = Query(default=True),
    ):
        raw_jobs = _load_jobs()
        normalized_city = normalize_city(city) if (city and city.strip()) else None
        clean_query = q.strip() if (q and q.strip()) else None

        all_for_mode = search(raw_jobs, fresher_only=fresher_only)
        available_cities = sorted(
            {job["city"] for job in all_for_mode if job.get("city")}
        )
        matched = (
            all_for_mode
            if not normalized_city and not clean_query
            else search(
                raw_jobs,
                city=normalized_city,
                role_contains=clean_query,
                fresher_only=fresher_only,
            )
        )

        return {
            "count": len(matched),
            "filters": {
                "city": normalized_city,
                "q": clean_query,
                "fresher_only": fresher_only,
            },
            "available_cities": available_cities,
            "jobs": matched,
        }

    @application.get("/live-jobs")
    def get_live_jobs(
        city: Optional[str] = Query(default=None, max_length=100),
        q: Optional[str] = Query(default=None, max_length=100),
        track: Optional[str] = Query(default=None, max_length=60),
        fresher_only: bool = Query(default=False),
    ):
        payload = _load_live_payload()
        all_jobs = payload.get("jobs", [])
        normalized_city = normalize_city(city) if (city and city.strip()) else None
        clean_query = q.strip() if (q and q.strip()) else None
        clean_track = track.strip() if (track and track.strip()) else None

        pool_for_facets = _filter_live_jobs(all_jobs, fresher_only=fresher_only)
        available_cities = sorted(
            {job["city"] for job in pool_for_facets if job.get("city")}
        )
        matched = _filter_live_jobs(
            all_jobs,
            city=normalized_city,
            q=clean_query,
            track=clean_track,
            fresher_only=fresher_only,
        )

        return {
            "source": "live-ats",
            "fetched_at": payload.get("fetched_at"),
            "count": len(matched),
            "filters": {
                "city": normalized_city,
                "q": clean_query,
                "track": clean_track,
                "fresher_only": fresher_only,
            },
            "available_cities": available_cities,
            "jobs": matched,
        }

    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.is_dir():
        application.mount(
            "/assets", StaticFiles(directory=str(assets_dir)), name="assets"
        )

    @application.get("/", include_in_schema=False)
    def root():
        index_file = FRONTEND_DIST_DIR / "index.html"
        if index_file.is_file():
            return FileResponse(str(index_file))
        return {"service": "beep-job-feed", "endpoints": ["/jobs", "/health"]}

    return application


app = create_app()
