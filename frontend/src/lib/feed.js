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

export function jobMatchesTrack(job, trackId) {
  const target = cleanText(trackId).toLowerCase();
  if (!target) return true;
  const tagsLow = (job.tags || []).map((t) => String(t).toLowerCase());
  const expLow = String(job.experience || "").toLowerCase();
  const titleLow = String(job.title || "").toLowerCase();

  if (target === "internship-newgrad") {
    return (
      expLow.includes("internship") ||
      expLow.includes("new grad") ||
      tagsLow.includes("internship") ||
      tagsLow.includes("new grad")
    );
  }
  if (target === "product-design") {
    return (
      tagsLow.includes("design") ||
      tagsLow.includes("product") ||
      titleLow.includes("product") ||
      titleLow.includes("design")
    );
  }
  return tagsLow.includes(target);
}

export function filterLiveJobs(
  jobs,
  { city = null, q = null, track = null, fresherOnly = false, workMode = null } = {}
) {
  const targetCity = cleanText(city) ? normalizeCity(city).toLowerCase() : "";
  const query = cleanText(q).toLowerCase();
  const targetTrack = cleanText(track).toLowerCase();
  const targetWork = cleanText(workMode).toLowerCase();

  const filtered = jobs.filter((job) => {
    if (fresherOnly && !isFresher(job)) {
      return false;
    }
    if (targetCity && normalizeCity(job.city).toLowerCase() !== targetCity) {
      return false;
    }
    if (targetTrack && !jobMatchesTrack(job, targetTrack)) {
      return false;
    }
    if (targetWork && String(job.work_mode || "").toLowerCase() !== targetWork) {
      return false;
    }
    if (query) {
      const haystack = [
        job.title || "",
        job.company || "",
        job.description_preview || "",
        ...(job.tags || []),
        ...(job.skills || []),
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

export function matchJobsToPreferences(jobs, prefs) {
  if (!prefs || prefs.status !== "completed") {
    return jobs;
  }

  const hasRoles = prefs.roles && prefs.roles.length > 0;
  const hasCities = prefs.cities && prefs.cities.length > 0 && !prefs.relocate;
  const hasWorkModes = prefs.workModes && prefs.workModes.length > 0;

  const filtered = jobs.filter((job) => {
    if (prefs.experienceStage === "internship-newgrad") {
      if (!jobMatchesTrack(job, "internship-newgrad")) return false;
    } else if (prefs.experienceStage === "fresher") {
      if (!isFresher(job)) return false;
    }

    if (hasCities) {
      const jobCity = normalizeCity(job.city).toLowerCase();
      const allowed = prefs.cities.map((c) => normalizeCity(c).toLowerCase());
      if (!allowed.includes(jobCity) && jobCity !== "remote") return false;
    }

    if (hasRoles) {
      const matchesAnyRole = prefs.roles.some((r) => jobMatchesTrack(job, r));
      if (!matchesAnyRole) return false;
    }

    if (hasWorkModes && job.work_mode) {
      const allowedModes = prefs.workModes.map((m) => m.toLowerCase());
      if (!allowedModes.includes(String(job.work_mode).toLowerCase())) return false;
    }

    return true;
  });

  // Rank by skill overlap + city preference, then newest first
  const userSkills = new Set((prefs.skills || []).map((s) => s.toLowerCase()));
  const userCities = new Set((prefs.cities || []).map((c) => normalizeCity(c).toLowerCase()));

  return [...filtered].sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;

    if (userCities.has(normalizeCity(a.city).toLowerCase())) scoreA += 2;
    if (userCities.has(normalizeCity(b.city).toLowerCase())) scoreB += 2;

    for (const sk of a.skills || []) {
      if (userSkills.has(sk.toLowerCase())) scoreA += 1;
    }
    for (const sk of b.skills || []) {
      if (userSkills.has(sk.toLowerCase())) scoreB += 1;
    }

    if (scoreB !== scoreA) return scoreB - scoreA;
    return String(b.posted_on || "").localeCompare(String(a.posted_on || ""));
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

export function extractCityCounts(jobs) {
  const counts = {};
  for (const job of jobs) {
    if (!job.city) continue;
    counts[job.city] = (counts[job.city] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}

export function extractSkillOptions(jobs) {
  const counts = {};
  for (const job of jobs) {
    for (const sk of job.skills || []) {
      counts[sk] = (counts[sk] || 0) + 1;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([skill, count]) => ({ skill, count }));
}

export function getSimilarJobs(targetJob, allJobs, limit = 3) {
  if (!targetJob || !Array.isArray(allJobs)) return [];
  const targetTags = new Set((targetJob.tags || []).map((t) => t.toLowerCase()));
  const targetCity = normalizeCity(targetJob.city).toLowerCase();

  return allJobs
    .filter((j) => j.id !== targetJob.id)
    .map((j) => {
      let score = 0;
      if (normalizeCity(j.city).toLowerCase() === targetCity) score += 2;
      for (const tag of j.tags || []) {
        if (targetTags.has(tag.toLowerCase())) score += 2;
      }
      if (j.company === targetJob.company) score += 1;
      return { job: j, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.job);
}

export function getAlternativeSuggestions(
  allJobs,
  { city = "", q = "", track = "", fresherOnly = false, workMode = "" }
) {
  const suggestions = [];

  if (city && (q || track)) {
    const allCitiesCount = filterLiveJobs(allJobs, { q, track, fresherOnly }).length;
    if (allCitiesCount > 0) {
      suggestions.push({
        id: "broaden-city",
        label: `See ${allCitiesCount} ${allCitiesCount === 1 ? "role" : "roles"} across all cities`,
        patch: { city: "" },
      });
    }
  }

  if (city && (q || track || fresherOnly || workMode)) {
    const cityOnlyCount = filterLiveJobs(allJobs, { city }).length;
    if (cityOnlyCount > 0) {
      suggestions.push({
        id: "all-in-city",
        label: `Explore all ${cityOnlyCount} openings in ${city}`,
        patch: { q: "", track: "", fresherOnly: false, workMode: "" },
      });
    }
  }

  if (fresherOnly) {
    const expandedCount = filterLiveJobs(allJobs, { city, q, track, fresherOnly: false }).length;
    if (expandedCount > 0) {
      suggestions.push({
        id: "include-early-career",
        label: `Include 2–3 yr early-career roles (${expandedCount})`,
        patch: { fresherOnly: false },
      });
    }
  }

  if (track && (city || q)) {
    const trackAllCount = filterLiveJobs(allJobs, { track }).length;
    if (trackAllCount > 0) {
      suggestions.push({
        id: "all-in-track",
        label: `See ${trackAllCount} ${track.replace("-", " / ")} roles anywhere`,
        patch: { city: "", q: "", fresherOnly: false, workMode: "" },
      });
    }
  }

  return suggestions.slice(0, 3);
}
