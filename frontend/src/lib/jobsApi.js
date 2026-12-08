import { extractAvailableCities, normalizeCity, searchJobs } from "./feed";

const DATA_SOURCE = import.meta.env.VITE_DATA_SOURCE || "api";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

let cachedRawJobs = null;

async function fetchStaticJobs(signal) {
  if (cachedRawJobs) {
    return cachedRawJobs;
  }
  const response = await fetch("./data/jobs.json", { signal });
  if (!response.ok) {
    throw new Error(`Failed to load job dataset (${response.status})`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error("Unexpected job dataset format.");
  }
  cachedRawJobs = payload;
  return payload;
}

export async function fetchJobs({ city = "", q = "", signal } = {}) {
  const cleanCity = city.trim() ? normalizeCity(city) : "";
  const cleanQuery = q.trim();

  if (DATA_SOURCE === "static") {
    const rawJobs = await fetchStaticJobs(signal);
    const availableCities = extractAvailableCities(rawJobs, { fresherOnly: true });
    const jobs = searchJobs(rawJobs, {
      city: cleanCity || null,
      q: cleanQuery || null,
      fresherOnly: true,
    });
    return {
      count: jobs.length,
      filters: {
        city: cleanCity || null,
        q: cleanQuery || null,
        fresher_only: true,
      },
      available_cities: availableCities,
      jobs,
    };
  }

  const params = new URLSearchParams();
  if (cleanCity) params.set("city", cleanCity);
  if (cleanQuery) params.set("q", cleanQuery);

  const queryString = params.toString();
  const url = `${API_BASE_URL}/jobs${queryString ? `?${queryString}` : ""}`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    let message = `Unable to load jobs (HTTP ${response.status})`;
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
