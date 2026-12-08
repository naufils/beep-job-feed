import { extractAvailableCities, filterLiveJobs, normalizeCity } from "./feed";

const DATA_SOURCE = import.meta.env.VITE_DATA_SOURCE || "api";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

let cachedLivePayload = null;

async function fetchStaticLivePayload(signal) {
  if (cachedLivePayload) {
    return cachedLivePayload;
  }
  const response = await fetch("./data/live_jobs.json", { signal });
  if (!response.ok) {
    throw new Error(`Failed to load verified job listings (${response.status})`);
  }
  const payload = await response.json();
  const jobs = Array.isArray(payload) ? payload : payload?.jobs;
  if (!Array.isArray(jobs)) {
    throw new Error("Unexpected live job feed format.");
  }
  cachedLivePayload = {
    fetched_at: Array.isArray(payload) ? null : payload?.fetched_at || null,
    jobs,
  };
  return cachedLivePayload;
}

export async function fetchJobs({
  city = "",
  q = "",
  track = "",
  fresherOnly = false,
  signal,
} = {}) {
  const cleanCity = city.trim() ? normalizeCity(city) : "";
  const cleanQuery = q.trim();
  const cleanTrack = track.trim();

  if (DATA_SOURCE === "static") {
    const payload = await fetchStaticLivePayload(signal);
    const availableCities = extractAvailableCities(payload.jobs, { fresherOnly });
    const jobs = filterLiveJobs(payload.jobs, {
      city: cleanCity || null,
      q: cleanQuery || null,
      track: cleanTrack || null,
      fresherOnly,
    });
    return {
      source: "live-ats",
      fetched_at: payload.fetched_at,
      count: jobs.length,
      filters: {
        city: cleanCity || null,
        q: cleanQuery || null,
        track: cleanTrack || null,
        fresher_only: fresherOnly,
      },
      available_cities: availableCities,
      jobs,
    };
  }

  const params = new URLSearchParams();
  if (cleanCity) params.set("city", cleanCity);
  if (cleanQuery) params.set("q", cleanQuery);
  if (cleanTrack) params.set("track", cleanTrack);
  if (fresherOnly) params.set("fresher_only", "true");

  const queryString = params.toString();
  const url = `${API_BASE_URL}/live-jobs${queryString ? `?${queryString}` : ""}`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    let message = `Unable to load live jobs (HTTP ${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.detail) message = String(errBody.detail);
    } catch {
      // Keep default HTTP error message
    }
    throw new Error(message);
  }

  return response.json();
}
