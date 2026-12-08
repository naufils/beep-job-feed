from copy import deepcopy
from fastapi.testclient import TestClient

from jobfeed.api import app
from jobfeed.feed import fresher_feed, load, search

client = TestClient(app)


def test_search_filters_and_preserves_input():
    jobs = load()
    snapshot = deepcopy(jobs)

    all_fresher = search(jobs)
    assert len(all_fresher) == len(fresher_feed(jobs))
    assert jobs == snapshot  # input collection and dicts remain unmutated

    # Sorted newest first
    dates = [j["posted_on"] for j in all_fresher]
    assert dates == sorted(dates, reverse=True)

    # City filter (including alias and case insensitivity)
    pune_jobs = search(jobs, city="pune")
    assert len(pune_jobs) > 0
    assert all(j["city"] == "Pune" for j in pune_jobs)

    bengaluru_from_alias = search(jobs, city="Bangalore")
    bengaluru_direct = search(jobs, city="Bengaluru")
    assert bengaluru_from_alias == bengaluru_direct
    assert len(bengaluru_direct) > 0

    # Role search
    analysts = search(jobs, role_contains="analyst")
    assert len(analysts) > 0
    assert all("analyst" in j["title"].lower() for j in analysts)

    # Combined filters
    pune_analysts = search(jobs, city="Pune", role_contains="analyst", fresher_only=True)
    assert len(pune_analysts) >= 1
    assert all(
        j["city"] == "Pune" and "analyst" in j["title"].lower() for j in pune_analysts
    )

    # Empty result
    assert search(jobs, city="Pune", role_contains="astronaut") == []

    # fresher_only=False includes non-fresher roles
    all_roles = search(jobs, fresher_only=False)
    assert len(all_roles) > len(all_fresher)


def test_search_handles_missing_city_and_blank_queries():
    sample = [
        {"company": "A", "title": "Business Analyst", "city": "", "experience": "Fresher"},
        {"company": "B", "title": "Product Designer", "city": None, "experience": "0-1 years"},
        {"company": "C", "title": "Frontend Developer", "city": "Pune", "experience": "0-2 yrs"},
    ]
    assert len(search(sample)) == 3
    assert len(search(sample, city="   ", role_contains="   ")) == 3
    pune = search(sample, city="Pune")
    assert len(pune) == 1
    assert pune[0]["company"] == "C"


def test_get_jobs_endpoint():
    resp = client.get("/jobs")
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] == len(data["jobs"])
    assert data["filters"]["fresher_only"] is True
    assert "Pune" in data["available_cities"]
    dates = [j["posted_on"] for j in data["jobs"]]
    assert dates == sorted(dates, reverse=True)

    resp_pune_analyst = client.get("/jobs", params={"city": "Pune", "q": "analyst"})
    assert resp_pune_analyst.status_code == 200
    pa = resp_pune_analyst.json()
    assert pa["count"] >= 1
    assert pa["filters"] == {"city": "Pune", "q": "analyst", "fresher_only": True}
    assert all(
        j["city"] == "Pune" and "analyst" in j["title"].lower() for j in pa["jobs"]
    )

    resp_empty = client.get("/jobs", params={"city": "Pune", "q": "nonexistentrole"})
    assert resp_empty.status_code == 200
    assert resp_empty.json()["count"] == 0
    assert resp_empty.json()["jobs"] == []

    resp_all = client.get("/jobs", params={"fresher_only": "false"})
    assert resp_all.status_code == 200
    assert resp_all.json()["count"] > data["count"]


def test_get_jobs_invalid_params():
    bad_bool = client.get("/jobs", params={"fresher_only": "notabool"})
    assert bad_bool.status_code == 422

    too_long = client.get("/jobs", params={"q": "x" * 101})
    assert too_long.status_code == 422


def test_get_live_jobs_endpoint():
    resp = client.get("/live-jobs")
    assert resp.status_code == 200
    data = resp.json()
    assert data["source"] == "live-ats"
    assert data["count"] == len(data["jobs"])
    assert data["count"] > 0
    assert "Pune" in data["available_cities"]
    dates = [j["posted_on"] for j in data["jobs"]]
    assert dates == sorted(dates, reverse=True)
    assert all(j.get("is_authentic") is True and j.get("url", "").startswith("https://") for j in data["jobs"])

    pune_resp = client.get("/live-jobs", params={"city": "Pune"})
    assert pune_resp.status_code == 200
    pune_data = pune_resp.json()
    assert pune_data["count"] >= 1
    assert all(j["city"] == "Pune" for j in pune_data["jobs"])

    fresher_resp = client.get("/live-jobs", params={"fresher_only": "true"})
    assert fresher_resp.status_code == 200
    assert fresher_resp.json()["count"] <= data["count"]
    assert all(j.get("fresher_tier") is True for j in fresher_resp.json()["jobs"])
