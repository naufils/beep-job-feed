"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json
import re
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}

_TRACKING_PARAMS = {"ref", "source", "fbclid", "gclid", "mc_cid", "mc_eid", "trk"}


def _clean_text(value):
    if value is None:
        return ""
    return " ".join(str(value).strip().split())


def _canonical_url(url):
    raw = _clean_text(url)
    if not raw:
        return ""
    parsed = urlparse(raw)
    query_items = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=True)
        if not k.lower().startswith("utm_") and k.lower() not in _TRACKING_PARAMS
    ]
    return urlunparse(
        (
            parsed.scheme.lower(),
            parsed.netloc.lower(),
            parsed.path.rstrip("/"),
            parsed.params,
            urlencode(sorted(query_items)),
            "",
        )
    )


def load(path="data/jobs.json"):
    with open(path) as f:
        return json.load(f)


def normalize_city(city):
    c = _clean_text(city)
    if not c:
        return ""
    return CITY_ALIASES.get(c.lower(), c.title())


def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    e = _clean_text(experience).lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    return min(int(n) for n in nums) if nums else None


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job.get("experience"))
    return y is not None and y <= 1


def dedupe(jobs):
    """Remove the same post listed twice (same company + title + city)."""
    seen_keys = set()
    seen_urls = set()
    out = []
    for job in jobs:
        key = (
            _clean_text(job.get("company")).lower(),
            _clean_text(job.get("title")).lower(),
            normalize_city(job.get("city")).lower(),
        )
        canonical = _canonical_url(job.get("url"))
        if key in seen_keys or (canonical and canonical in seen_urls):
            continue
        seen_keys.add(key)
        if canonical:
            seen_urls.add(canonical)
        out.append(job)
    return out


def fresher_feed(jobs):
    return [
        dict(j, city=normalize_city(j.get("city")))
        for j in dedupe(jobs)
        if is_fresher(j)
    ]


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Filter jobs by city, role substring, and fresher eligibility, sorted newest first."""
    base = (
        fresher_feed(jobs)
        if fresher_only
        else [dict(j, city=normalize_city(j.get("city"))) for j in dedupe(jobs)]
    )

    target_city = normalize_city(city).lower() if _clean_text(city) else ""
    role_query = _clean_text(role_contains).lower()

    results = []
    for job in base:
        if target_city and normalize_city(job.get("city")).lower() != target_city:
            continue
        if role_query and role_query not in _clean_text(job.get("title")).lower():
            continue
        results.append(job)

    results.sort(key=lambda j: str(j.get("posted_on") or ""), reverse=True)
    return results
