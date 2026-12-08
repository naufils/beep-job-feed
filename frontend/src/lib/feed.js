export const CITY_ALIASES = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  delhi: "New Delhi",
  "navi mumbai": "Mumbai",
};

const TRACKING_PARAMS = new Set([
  "ref",
  "source",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "trk",
]);

function cleanText(value) {
  if (value == null) return "";
  return String(value).trim().replace(/\s+/g, " ");
}

function toTitleCase(text) {
  return text.replace(/\w\S*/g, (word) => {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

export function normalizeCity(city) {
  const cleaned = cleanText(city);
  if (!cleaned) return "";
  return CITY_ALIASES[cleaned.toLowerCase()] || toTitleCase(cleaned);
}

export function minYears(experience) {
  const text = cleanText(experience).toLowerCase();
  if (!text) return null;
  if (text.includes("fresher") || text.includes("intern") || text.includes("new grad")) {
    return 0;
  }
  const matches = text.match(/\d+/g);
  if (!matches || matches.length === 0) return null;
  return Math.min(...matches.map((n) => Number.parseInt(n, 10)));
}

export function isFresher(job) {
  if (typeof job?.fresher_tier === "boolean") {
    return job.fresher_tier;
  }
  const years = minYears(job?.experience);
  return years !== null && years <= 1;
}

function canonicalUrl(rawUrl) {
  const cleaned = cleanText(rawUrl);
  if (!cleaned) return "";
  try {
    const parsed = new URL(cleaned);
    const keptParams = [];
    for (const [key, value] of parsed.searchParams.entries()) {
      const lower = key.toLowerCase();
      if (!lower.startsWith("utm_") && !TRACKING_PARAMS.has(lower)) {
        keptParams.push([key, value]);
      }
    }
    keptParams.sort(([a], [b]) => a.localeCompare(b));
    const search = new URLSearchParams(keptParams).toString();
    const path = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${path}${search ? `?${search}` : ""}`;
  } catch {
    return cleaned.split("?")[0].toLowerCase();
  }
}

export function dedupeJobs(jobs) {
  const seenKeys = new Set();
  const seenUrls = new Set();
  const out = [];

  for (const job of jobs) {
    const key = [
      cleanText(job?.company).toLowerCase(),
      cleanText(job?.title).toLowerCase(),
      normalizeCity(job?.city).toLowerCase(),
    ].join("\u0000");

    const urlKey = canonicalUrl(job?.url);
    if (seenKeys.has(key) || (urlKey && seenUrls.has(urlKey))) {
      continue;
    }
    seenKeys.add(key);
    if (urlKey) seenUrls.add(urlKey);
    out.push(job);
  }

  return out;
}

export function filterLiveJobs(
  jobs,
  { city = null, q = null, track = null, fresherOnly = false } = {}
) {
  const targetCity = cleanText(city) ? normalizeCity(city).toLowerCase() : "";
  const query = cleanText(q).toLowerCase();
  const targetTrack = cleanText(track).toLowerCase();

  const filtered = jobs.filter((job) => {
    if (fresherOnly && !isFresher(job)) {
      return false;
    }
    if (targetCity && normalizeCity(job.city).toLowerCase() !== targetCity) {
      return false;
    }
    if (targetTrack) {
      const tagsLow = (job.tags || []).map((t) => String(t).toLowerCase());
      const expLow = String(job.experience || "").toLowerCase();
      if (targetTrack === "internship-newgrad") {
        const match =
          expLow.includes("internship") ||
          expLow.includes("new grad") ||
          tagsLow.includes("internship") ||
          tagsLow.includes("new grad");
        if (!match) return false;
      } else if (!tagsLow.includes(targetTrack)) {
        return false;
      }
    }
    if (query) {
      const haystack = [
        job.title || "",
        job.company || "",
        job.description_preview || "",
        ...(job.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    const dateA = String(a?.posted_on || "");
    const dateB = String(b?.posted_on || "");
    return dateB.localeCompare(dateA);
  });
}

export function extractAvailableCities(jobs, { fresherOnly = false } = {}) {
  const base = filterLiveJobs(jobs, { fresherOnly });
  const cities = new Set();
  for (const job of base) {
    if (job.city) cities.add(job.city);
  }
  return Array.from(cities).sort((a, b) => a.localeCompare(b));
}
