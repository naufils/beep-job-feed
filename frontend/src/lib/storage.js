const KEYS = {
  prefs: "beep_prefs_v3",
  saved: "beep_saved_v3",
  activity: "beep_activity_v3",
  recent: "beep_recent_searches_v3",
  pendingReturn: "beep_pending_return_v3",
};

export const DEFAULT_PREFS = {
  status: "unstarted", // "unstarted" | "in_progress" | "skipped" | "completed"
  currentStep: 1,
  roles: [],
  cities: [],
  relocate: false,
  experienceStage: "all", // "all" | "internship-newgrad" | "fresher" | "early-career"
  education: "", // "" | "student" | "graduate"
  workModes: [],
  skills: [],
};

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function loadPrefs() {
  const stored = safeRead(KEYS.prefs, null);
  if (!stored || typeof stored !== "object") {
    return { ...DEFAULT_PREFS };
  }
  return {
    ...DEFAULT_PREFS,
    ...stored,
    roles: Array.isArray(stored.roles) ? stored.roles : [],
    cities: Array.isArray(stored.cities) ? stored.cities : [],
    workModes: Array.isArray(stored.workModes) ? stored.workModes : [],
    skills: Array.isArray(stored.skills) ? stored.skills : [],
  };
}

export function savePrefs(prefs) {
  safeWrite(KEYS.prefs, prefs);
  return prefs;
}

export function resetPrefs() {
  const next = { ...DEFAULT_PREFS };
  safeWrite(KEYS.prefs, next);
  return next;
}

export function makeJobSnapshot(job) {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    company_domain: job.company_domain,
    city: job.city,
    location_raw: job.location_raw,
    experience: job.experience,
    job_type: job.job_type,
    work_mode: job.work_mode,
    tags: job.tags || [],
    skills: job.skills || [],
    posted_on: job.posted_on,
    url: job.url,
    source_ats: job.source_ats,
  };
}

export function loadSavedMap() {
  const raw = safeRead(KEYS.saved, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export function saveSavedMap(map) {
  safeWrite(KEYS.saved, map);
  return map;
}

export function loadActivityMap() {
  const raw = safeRead(KEYS.activity, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export function saveActivityMap(map) {
  safeWrite(KEYS.activity, map);
  return map;
}

export function loadRecentSearches() {
  const raw = safeRead(KEYS.recent, []);
  return Array.isArray(raw) ? raw : [];
}

export function saveRecentSearches(list) {
  safeWrite(KEYS.recent, list.slice(0, 6));
  return list.slice(0, 6);
}

export function loadPendingReturn() {
  try {
    const raw = window.sessionStorage.getItem(KEYS.pendingReturn);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function savePendingReturn(job) {
  try {
    if (!job) {
      window.sessionStorage.removeItem(KEYS.pendingReturn);
      return;
    }
    window.sessionStorage.setItem(KEYS.pendingReturn, JSON.stringify(makeJobSnapshot(job)));
  } catch {
    // Ignore storage issues
  }
}

export function clearAllUserData() {
  try {
    Object.values(KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    });
  } catch {
    // Ignore storage issues
  }
}
