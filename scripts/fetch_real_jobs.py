"""Fetch authentic early-career and fresher jobs from official ATS career APIs."""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import html
import json
from pathlib import Path
import re
import urllib.error
import urllib.request

from jobfeed.feed import normalize_city

HEADERS = {"User-Agent": "BeepJobFeed/2.0 (+https://github.com/naufils/beep-job-feed)"}

BOARD_SOURCES = [
    ("gh", "stripe", "Stripe", "stripe.com"),
    ("gh", "pubmatic", "PubMatic", "pubmatic.com"),
    ("gh", "groww", "Groww", "groww.in"),
    ("gh", "rubrik", "Rubrik", "rubrik.com"),
    ("gh", "airbnb", "Airbnb", "airbnb.com"),
    ("gh", "mongodb", "MongoDB", "mongodb.com"),
    ("gh", "elastic", "Elastic", "elastic.co"),
    ("gh", "gitlab", "GitLab", "gitlab.com"),
    ("gh", "coinbase", "Coinbase", "coinbase.com"),
    ("gh", "zscaler", "Zscaler", "zscaler.com"),
    ("gh", "okta", "Okta", "okta.com"),
    ("gh", "nice", "NICE", "nice.com"),
    ("gh", "doordashusa", "DoorDash", "doordash.com"),
    ("gh", "flexport", "Flexport", "flexport.com"),
    ("lever", "cred", "CRED", "cred.club"),
    ("ashby", "notion", "Notion", "notion.so"),
    ("ashby", "supabase", "Supabase", "supabase.com"),
    ("ashby", "headout", "Headout", "headout.com"),
    ("sr", "NielsenIQ", "NielsenIQ", "nielseniq.com"),
    ("sr", "Freshworks", "Freshworks", "freshworks.com"),
]

INDIA_OR_GLOBAL_LOC = (
    "india",
    "pune",
    "bangalore",
    "bengaluru",
    "mumbai",
    "hyderabad",
    "delhi",
    "gurugram",
    "gurgaon",
    "noida",
    "chennai",
    "remote, global",
    "global remote",
    "anywhere",
)

EARLY_TITLE_TERMS = (
    "intern",
    "fresher",
    "new grad",
    "graduate",
    "junior",
    "entry",
    "associate",
    "analyst",
    "trainee",
    "apprentice",
    "campus",
    "early career",
    "university",
    "coordinator",
    "specialist",
    "developer",
    "designer",
    "marketing",
    "engineer i",
    "engineer 1",
    "software test engineer",
)

SENIOR_TITLE_TERMS = (
    "senior",
    "staff",
    "principal",
    "director",
    "vp ",
    "head of",
    "lead",
    "manager",
    "architect",
    "iii",
    "iv",
    "sr.",
    "sr ",
    "ii",
    " 2",
    " 3",
)

CITY_MAP = [
    ("pune", "Pune"),
    ("bengaluru", "Bengaluru"),
    ("bangalore", "Bengaluru"),
    ("mumbai", "Mumbai"),
    ("navi mumbai", "Mumbai"),
    ("gurugram", "Gurugram"),
    ("gurgaon", "Gurugram"),
    ("new delhi", "New Delhi"),
    ("delhi", "New Delhi"),
    ("noida", "Noida"),
    ("hyderabad", "Hyderabad"),
    ("chennai", "Chennai"),
    ("mohali", "Mohali"),
    ("remote", "Remote"),
]

BOILERPLATE_PREFIXES = (
    "who we are",
    "about us",
    "about the company",
    "our mission",
    "stripe is a ",
    "stripe was built",
    "though people at stripe",
    "airbnb was born",
    "identity is the key",
    "secure every identity",
    "this is an opportunity to do career-defining work",
    "elastic, the search ai",
    "at nice, we",
    "are you as passionate about defying conventions",
    "we are a passionate group of people",
    "every individual deserves the knowledge",
    "the values that form our foundation",
    "ready to do the most impactful work",
    "notion is the collaborative ai workspace",
    "notinos (our employees)",
    "notions (our employees)",
    "supabase is the postgres",
    "gitlab is the intelligent",
    "rubrik (nyse:",
    "zscaler (nasdaq:",
    "every insight niq",
    "mount poonamallee road",
    "equal opportunity",
    "e-verify",
    "accommodation",
    "privacy notice",
    "cookie",
    "at okta",
    "at stripe",
    "at rubrik",
    "at coinbase",
    "at airbnb",
    "at mongodb",
    "disclaimer",
    "benefits",
    "perks",
    "we're committed to",
    "we are committed to",
)

HEADING_STOPWORDS = {
    "about the role",
    "about this role",
    "what you'll do",
    "what you will do",
    "responsibilities",
    "key responsibilities",
    "qualifications",
    "requirements",
    "who you are",
    "what we're looking for",
    "what we are looking for",
    "about the team",
    "the community you will join",
    "the difference you will make",
    "so, what’s the role all about?",
    "so, what's the role all about?",
    "how will you make an impact?",
    "what you need",
    "preferred qualifications",
    "minimum qualifications",
}


def _get_json(url: str, timeout: int = 5):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _strip_html(raw: str) -> str:
    text = html.unescape(raw or "")
    text = html.unescape(text)
    text = re.sub(r"<(li|p|br|h[1-6]|div|tr)[^>]*>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"[ \t]+", " ", text)
    lines = [line.strip(" \t\r•-") for line in text.splitlines()]
    cleaned = [line for line in lines if line]
    return "\n".join(cleaned)


def _extract_city(raw_location: str) -> str:
    low = (raw_location or "").lower()
    for token, canonical in CITY_MAP:
        if token in low:
            return canonical
    if "india" in low:
        return "India"
    return normalize_city(raw_location) or "Remote"


def _format_iso_date(raw_value: str | int | None) -> str:
    if raw_value is None:
        return ""
    if isinstance(raw_value, (int, float)) or str(raw_value).isdigit():
        ms = int(raw_value)
        dt = datetime.fromtimestamp(ms / 1000.0, tz=timezone.utc)
        return dt.strftime("%Y-%m-%d")
    match = re.search(r"(\d{4}-\d{2}-\d{2})", str(raw_value))
    return match.group(1) if match else ""


def _extract_experience(title: str, text: str, exp_level: str = "") -> tuple[str, bool]:
    """Return (verifiable_experience_label, is_entry_or_early_eligible)."""
    title_low = title.lower()
    text_low = text.lower()

    if "intern" in title_low or "internship" in title_low:
        return ("Internship", True)
    if "new grad" in title_low or "university grad" in title_low:
        return ("New Grad (0–1 yr)", True)
    if "fresher" in title_low:
        return ("Fresher", True)

    # Scan for any year-of-experience requirement, avoiding company age ("10+ years in business", "last 5 years")
    found_mins: list[tuple[int, str]] = []
    range_pat = r"(?<!last\s)(?<!past\s)\b(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b"
    plus_pat = r"(?<!last\s)(?<!past\s)(?<!over\s)\b(\d{1,2})\s*\+\s*(?:years?|yrs?)\b"
    min_pat = r"(?:minimum|at\s+least|with)\s+(?:of\s+)?(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:[a-z]+\s+){0,3}(?:experience|background|work)"

    for m in re.finditer(range_pat, text_low):
        ctx = text_low[max(0, m.start() - 35) : min(len(text_low), m.end() + 45)]
        if any(w in ctx for w in ("experience", "background", "working", "track record", "industry", "relevant", "role", "field")):
            lo, hi = int(m.group(1)), int(m.group(2))
            if lo <= hi <= 15:
                found_mins.append((lo, f"{lo}–{hi} years"))

    for m in re.finditer(plus_pat, text_low):
        ctx = text_low[max(0, m.start() - 35) : min(len(text_low), m.end() + 45)]
        if any(w in ctx for w in ("experience", "background", "working", "track record", "industry", "relevant", "role", "field")):
            lo = int(m.group(1))
            if lo <= 15:
                found_mins.append((lo, f"{lo}+ years"))

    for m in re.finditer(min_pat, text_low):
        lo = int(m.group(1))
        if lo <= 15:
            found_mins.append((lo, f"{lo}+ years"))

    if found_mins:
        min_req, label = min(found_mins, key=lambda x: x[0])
        # Keep genuine 0–2 yr early-career opportunities; exclude 3+ years roles
        return (label, min_req <= 2)

    if exp_level and "entry" in exp_level.lower():
        return ("Entry level", True)
    if any(k in title_low for k in ("associate", "trainee", "apprentice", "junior")):
        return ("Entry / Associate", True)
    return ("Early Career (not specified)", True)


def _is_boilerplate_or_heading(line: str) -> bool:
    low = line.lower().strip(" :.-")
    if low in HEADING_STOPWORDS:
        return True
    if any(low.startswith(prefix) for prefix in BOILERPLATE_PREFIXES):
        return True
    if "https://www.youtube.com" in low or "equal opportunity" in low or "protected class" in low:
        return True
    if len(line) < 30:
        return True
    return False


def _extract_details(text: str, title: str = "") -> tuple[str, list[str]]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    title_low = (title or "").lower().strip()
    meaningful = [
        ln
        for ln in lines
        if not _is_boilerplate_or_heading(ln)
        and ln.lower().strip() != title_low
        and not (title_low and ln.lower().startswith(title_low[:20]) and len(ln) < len(title_low) + 25)
    ]
    if not meaningful:
        meaningful = [ln for ln in lines if len(ln) >= 35 and ln.lower().strip() != title_low]

    preview = ""
    if meaningful:
        first = meaningful[0]
        preview = first[:200].rstrip(" ,;:") + ("…" if len(first) > 200 else "")

    highlights: list[str] = []
    for ln in meaningful:
        if len(ln) > 240:
            ln = ln[:237].rstrip(" ,;:") + "…"
        if ln not in highlights:
            highlights.append(ln)
        if len(highlights) >= 6:
            break

    return preview, highlights


def _is_fresher_tier(exp_label: str) -> bool:
    low = (exp_label or "").lower()
    if any(k in low for k in ("intern", "new grad", "fresher", "0–1", "0-1", "entry", "not specified")):
        return True
    return False


KNOWN_SKILLS = [
    ("Python", r"\bpython\b"),
    ("Java", r"\bjava\b"),
    ("Spring Boot", r"\bspring\s*boot\b"),
    ("JavaScript", r"\bjavascript\b"),
    ("TypeScript", r"\btypescript\b"),
    ("React", r"\breact(?:\.js)?\b"),
    ("SQL", r"\bsql\b"),
    ("PostgreSQL", r"\bpostgres(?:ql)?\b"),
    ("AWS", r"\baws\b"),
    ("Azure", r"\bazure\b"),
    ("Kubernetes", r"\bkubernetes\b|\baks\b|\beks\b"),
    ("Docker", r"\bdocker\b"),
    ("CI/CD", r"\bci/cd\b"),
    ("Linux", r"\blinux\b"),
    ("Excel", r"\bexcel\b|\bspreadsheets?\b"),
    ("Tableau", r"\btableau\b"),
    ("SPSS", r"\bspss\b"),
    ("Marketo", r"\bmarketo\b"),
    ("Salesforce", r"\bsalesforce\b"),
    ("Jira", r"\bjira\b"),
    ("Accounting", r"\baccounting\b|\bgaap\b|\breconciliation\b"),
    ("Data Analysis", r"\bdata\s+analy(?:sis|tics)\b"),
    ("Customer Support", r"\bcustomer\s+support\b|\btroubleshooting\b"),
]


def _extract_work_mode(loc_raw: str, text: str) -> str | None:
    loc_low = (loc_raw or "").lower()
    text_low = (text or "").lower()
    if "remote" in loc_low or "fully remote" in text_low or "100% remote" in text_low:
        return "Remote"
    if "hybrid" in loc_low or "hybrid working" in text_low or "hybrid model" in text_low or "hybrid work" in text_low:
        return "Hybrid"
    if "onsite" in loc_low or "on-site" in loc_low or "in-office" in text_low or "on-site" in text_low:
        return "Onsite"
    return None


def _extract_skills(title: str, text: str) -> list[str]:
    combined = f"{title}\n{text}"
    matched: list[str] = []
    for label, pattern in KNOWN_SKILLS:
        if re.search(pattern, combined, flags=re.I):
            matched.append(label)
        if len(matched) >= 6:
            break
    return matched


def _build_tags(title: str, department: str, experience: str, job_type: str) -> list[str]:
    tags: list[str] = []
    t = title.lower()
    if department and department.lower() not in {"general", "other"}:
        tags.append(department)
    if "intern" in t or experience == "Internship":
        tags.append("Internship")
    elif "new grad" in t:
        tags.append("New Grad")
    elif "associate" in t:
        tags.append("Associate")
    if any(k in t for k in ("analyst", "analytics", "intelligence", "data")):
        tags.append("Analytics")
    elif any(k in t for k in ("engineer", "developer", "test", "tse")):
        tags.append("Engineering")
    elif any(k in t for k in ("design", "ui", "ux")):
        tags.append("Design")
    elif any(k in t for k in ("marketing", "content", "brand")):
        tags.append("Marketing")
    elif any(k in t for k in ("support", "operations", "specialist")):
        tags.append("Operations")
    if job_type and job_type not in tags:
        tags.append(job_type)
    out: list[str] = []
    for tag in tags:
        if tag and tag not in out:
            out.append(tag)
    return out[:4]


def _is_candidate(title: str, loc: str) -> bool:
    t = (title or "").lower()
    l = (loc or "").lower()
    if not any(c in l for c in INDIA_OR_GLOBAL_LOC):
        return False
    if any(s in t for s in SENIOR_TITLE_TERMS):
        return False
    return any(k in t for k in EARLY_TITLE_TERMS)


def _fetch_board_jobs(source: tuple[str, str, str, str]) -> list[dict]:
    kind, slug, company, domain = source
    out: list[dict] = []

    try:
        if kind == "gh":
            data = _get_json(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs")
            candidates = [
                j
                for j in data.get("jobs", [])
                if _is_candidate(j.get("title", ""), (j.get("location") or {}).get("name", ""))
            ]
            for j in candidates[:15]:
                detail = _get_json(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs/{j['id']}")
                raw_text = _strip_html(detail.get("content", ""))
                title = detail.get("title") or j.get("title", "")
                loc_raw = (detail.get("location") or {}).get("name", "")
                exp_label, eligible = _extract_experience(title, raw_text)
                if not eligible:
                    continue
                depts = [d.get("name", "") for d in detail.get("departments", []) if d.get("name")]
                dept = depts[0] if depts else ""
                job_type = "Internship" if exp_label == "Internship" else "Full-time"
                preview, highlights = _extract_details(raw_text, title)
                out.append(
                    {
                        "id": f"gh-{slug}-{detail['id']}",
                        "title": title.strip(),
                        "company": company,
                        "company_domain": domain,
                        "city": _extract_city(loc_raw),
                        "location_raw": loc_raw.strip(),
                        "experience": exp_label,
                        "fresher_tier": _is_fresher_tier(exp_label),
                        "job_type": job_type,
                        "work_mode": _extract_work_mode(loc_raw, raw_text),
                        "department": dept or None,
                        "tags": _build_tags(title, dept, exp_label, job_type),
                        "skills": _extract_skills(title, raw_text),
                        "description_preview": preview,
                        "highlights": highlights,
                        "salary": None,
                        "posted_on": _format_iso_date(detail.get("updated_at")),
                        "url": detail.get("absolute_url") or j.get("absolute_url", ""),
                        "source_ats": "Greenhouse",
                        "is_authentic": True,
                    }
                )
        elif kind == "lever":
            data = _get_json(f"https://api.lever.co/v0/postings/{slug}?mode=json")
            for j in data:
                cats = j.get("categories") or {}
                loc_raw = cats.get("location", "")
                title = j.get("text", "")
                if not _is_candidate(title, loc_raw):
                    continue
                raw_text = "\n".join(
                    filter(
                        None,
                        [
                            j.get("descriptionPlain", ""),
                            *[
                                "\n".join([lst.get("text", ""), _strip_html(lst.get("content", ""))])
                                for lst in j.get("lists", [])
                            ],
                        ],
                    )
                )
                exp_label, eligible = _extract_experience(title, raw_text)
                if not eligible:
                    continue
                dept = cats.get("team") or cats.get("department") or ""
                job_type = cats.get("commitment") or ("Internship" if exp_label == "Internship" else "Full-time")
                preview, highlights = _extract_details(raw_text, title)
                out.append(
                    {
                        "id": f"lever-{slug}-{j['id']}",
                        "title": title.strip(),
                        "company": company,
                        "company_domain": domain,
                        "city": _extract_city(loc_raw),
                        "location_raw": loc_raw.strip(),
                        "experience": exp_label,
                        "fresher_tier": _is_fresher_tier(exp_label),
                        "job_type": job_type,
                        "work_mode": _extract_work_mode(loc_raw, raw_text),
                        "department": dept or None,
                        "tags": _build_tags(title, dept, exp_label, job_type),
                        "skills": _extract_skills(title, raw_text),
                        "description_preview": preview,
                        "highlights": highlights,
                        "salary": None,
                        "posted_on": _format_iso_date(j.get("createdAt")),
                        "url": j.get("hostedUrl", ""),
                        "source_ats": "Lever",
                        "is_authentic": True,
                    }
                )
        elif kind == "ashby":
            data = _get_json(f"https://api.ashbyhq.com/posting-api/job-board/{slug}")
            for j in data.get("jobs", []):
                loc_raw = j.get("location", "")
                title = j.get("title", "")
                if not _is_candidate(title, loc_raw):
                    continue
                raw_text = j.get("descriptionPlain") or _strip_html(j.get("descriptionHtml", ""))
                exp_label, eligible = _extract_experience(title, raw_text)
                if not eligible:
                    continue
                dept = j.get("department") or j.get("team") or ""
                job_type = j.get("employmentType") or ("Internship" if exp_label == "Internship" else "Full-time")
                comp = (j.get("compensation") or {}).get("compensationTierSummary")
                preview, highlights = _extract_details(raw_text, title)
                out.append(
                    {
                        "id": f"ashby-{slug}-{j['id']}",
                        "title": title.strip(),
                        "company": company,
                        "company_domain": domain,
                        "city": _extract_city(loc_raw),
                        "location_raw": loc_raw.strip(),
                        "experience": exp_label,
                        "fresher_tier": _is_fresher_tier(exp_label),
                        "job_type": job_type,
                        "work_mode": _extract_work_mode(loc_raw, raw_text),
                        "department": dept or None,
                        "tags": _build_tags(title, dept, exp_label, job_type),
                        "skills": _extract_skills(title, raw_text),
                        "description_preview": preview,
                        "highlights": highlights,
                        "salary": comp or None,
                        "posted_on": _format_iso_date(j.get("publishedAt")),
                        "url": j.get("jobUrl") or j.get("applyUrl", ""),
                        "source_ats": "Ashby",
                        "is_authentic": True,
                    }
                )
        elif kind == "sr":
            data = _get_json(f"https://api.smartrecruiters.com/v1/companies/{slug}/postings?limit=100")
            for j in data.get("content", []):
                loc_obj = j.get("location") or {}
                city_str = loc_obj.get("city", "")
                country_str = loc_obj.get("country", "")
                loc_raw = ", ".join(p for p in [city_str, "India" if country_str.lower() == "in" else country_str] if p)
                title = j.get("name", "")
                if not _is_candidate(title, loc_raw):
                    continue
                detail = _get_json(f"https://api.smartrecruiters.com/v1/companies/{slug}/postings/{j['id']}")
                sections = (detail.get("jobAd") or {}).get("sections") or {}
                raw_text = "\n".join(
                    _strip_html((sections.get(sec) or {}).get("text", ""))
                    for sec in ("jobDescription", "qualifications", "additionalInformation")
                )
                exp_obj = detail.get("experienceLevel") or {}
                exp_label, eligible = _extract_experience(title, raw_text, exp_obj.get("label", ""))
                if not eligible:
                    continue
                dept = (detail.get("function") or {}).get("label", "")
                job_type = (detail.get("typeOfEmployment") or {}).get("label") or "Full-time"
                preview, highlights = _extract_details(raw_text, title)
                out.append(
                    {
                        "id": f"sr-{slug}-{j['id']}",
                        "title": title.strip(),
                        "company": company,
                        "company_domain": domain,
                        "city": _extract_city(loc_raw),
                        "location_raw": loc_raw,
                        "experience": exp_label,
                        "fresher_tier": _is_fresher_tier(exp_label),
                        "job_type": job_type,
                        "work_mode": _extract_work_mode(loc_raw, raw_text),
                        "department": dept or None,
                        "tags": _build_tags(title, dept, exp_label, job_type),
                        "skills": _extract_skills(title, raw_text),
                        "description_preview": preview,
                        "highlights": highlights,
                        "salary": None,
                        "posted_on": _format_iso_date(detail.get("releasedDate") or j.get("releasedDate")),
                        "url": detail.get("postingUrl") or detail.get("applyUrl", ""),
                        "source_ats": "SmartRecruiters",
                        "is_authentic": True,
                    }
                )
    except Exception as exc:
        print(f"[warn] {kind}/{slug}: {exc}")
    return out


def _is_url_active(url: str) -> bool:
    """Verify the official job URL is active (filter out 404/410 closed postings)."""
    if not url:
        return False
    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"},
            method="HEAD",
        )
        with urllib.request.urlopen(req, timeout=4) as resp:
            return resp.status < 400
    except urllib.error.HTTPError as err:
        return err.code not in (404, 410)
    except Exception:
        return True


def fetch_all_live_jobs(verify_urls: bool = True) -> dict:
    collected: list[dict] = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        futures = [pool.submit(_fetch_board_jobs, src) for src in BOARD_SOURCES]
        for fut in as_completed(futures):
            collected.extend(fut.result())

    seen_urls: set[str] = set()
    unique: list[dict] = []
    for job in collected:
        url = job.get("url", "")
        if not url or url in seen_urls:
            continue
        seen_urls.add(url)
        unique.append(job)

    if verify_urls and unique:
        with ThreadPoolExecutor(max_workers=12) as pool:
            active_flags = list(pool.map(lambda j: _is_url_active(j["url"]), unique))
        unique = [job for job, is_ok in zip(unique, active_flags) if is_ok]

    unique.sort(key=lambda j: j.get("posted_on") or "", reverse=True)
    return {
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(unique),
        "jobs": unique,
    }


if __name__ == "__main__":
    payload = fetch_all_live_jobs()
    out_path = Path(__file__).resolve().parent.parent / "data" / "live_jobs.json"
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Saved {payload['count']} verified live jobs -> {out_path}")
    from collections import Counter
    print("By city:", Counter(j["city"] for j in payload["jobs"]))
    print("By experience:", Counter(j["experience"] for j in payload["jobs"]))
    print("By company:", Counter(j["company"] for j in payload["jobs"]))
