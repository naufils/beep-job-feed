"""HTTP API for the Beep fresher job feed."""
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
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"


def _load_jobs():
    data_path = Path(os.environ.get("JOBS_DATA_PATH", DEFAULT_DATA_PATH))
    try:
        return load(str(data_path))
    except (OSError, ValueError) as exc:
        raise HTTPException(
            status_code=500, detail="Unable to load job feed data."
        ) from exc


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
