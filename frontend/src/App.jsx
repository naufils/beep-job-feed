import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApplyHandoffModal } from "./components/ApplyHandoffModal";
import { BrandMark } from "./components/BrandMark";
import { CityFilter } from "./components/CityFilter";
import { EmptyState, ErrorState, JobSkeletonList } from "./components/FeedStates";
import { JobCard } from "./components/JobCard";
import { JobDetailView } from "./components/JobDetailView";
import { SearchBar } from "./components/SearchBar";
import { SplashScreen } from "./components/SplashScreen";
import { TrackFilter } from "./components/TrackFilter";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { filterLiveJobs } from "./lib/feed";
import { fetchJobs } from "./lib/jobsApi";

const ONBOARDING_KEY = "beep_onboarded_v2";

function readInitialUrlState() {
  if (typeof window === "undefined") {
    return { city: "", q: "", track: "", fresherOnly: false, jobId: "" };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    city: params.get("city") || "",
    q: params.get("q") || "",
    track: params.get("track") || "",
    fresherOnly: params.get("fresher_only") === "true",
    jobId: params.get("job") || "",
  };
}

function hasStoredOnboarding() {
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === "1";
  } catch {
    return false;
  }
}

function markOnboarded() {
  try {
    window.localStorage.setItem(ONBOARDING_KEY, "1");
  } catch {
    // Ignore storage restriction
  }
}

export default function App() {
  const initial = useMemo(() => readInitialUrlState(), []);
  const hasDeepLink = Boolean(initial.city || initial.q || initial.track || initial.jobId);

  // Screen stage: "splash" -> "welcome" (if first visit without deep link) -> "feed"
  const [stage, setStage] = useState(() => (hasDeepLink ? "feed" : "splash"));

  const [query, setQuery] = useState(initial.q);
  const [debouncedQuery, setDebouncedQuery] = useState(initial.q);
  const [selectedCity, setSelectedCity] = useState(initial.city);
  const [selectedTrack, setSelectedTrack] = useState(initial.track);
  const [fresherOnly, setFresherOnly] = useState(initial.fresherOnly);

  const [jobs, setJobs] = useState([]);
  const [allUnfilteredJobs, setAllUnfilteredJobs] = useState([]);
  const [availableCities, setAvailableCities] = useState([]);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [activeJobId, setActiveJobId] = useState(initial.jobId);
  const [applyTargetJob, setApplyTargetJob] = useState(null);

  const hasLoadedOnce = useRef(false);
  const feedScrollRef = useRef(0);

  // Debounce text input for smooth typing against live HTTP APIs
  useEffect(() => {
    if (query === debouncedQuery) return;
    if (query === "") {
      setDebouncedQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Sync URL query params cleanly without full page reloads
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (selectedCity) params.set("city", selectedCity);
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (selectedTrack) params.set("track", selectedTrack);
    if (fresherOnly) params.set("fresher_only", "true");
    if (activeJobId) params.set("job", activeJobId);
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    window.history.replaceState(null, "", nextUrl);
  }, [selectedCity, debouncedQuery, selectedTrack, fresherOnly, activeJobId]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeed() {
      if (!hasLoadedOnce.current) {
        setLoading(true);
      } else {
        setIsUpdating(true);
      }
      setError("");

      try {
        const data = await fetchJobs({
          city: selectedCity,
          q: debouncedQuery,
          track: selectedTrack,
          fresherOnly,
          signal: controller.signal,
        });
        const returnedJobs = Array.isArray(data.jobs) ? data.jobs : [];
        setJobs(returnedJobs);
        if (!selectedCity && !debouncedQuery && !selectedTrack && !fresherOnly) {
          setAllUnfilteredJobs(returnedJobs);
        } else if (allUnfilteredJobs.length === 0) {
          // Load full pool once so Welcome preview count and deep-linked job details work
          fetchJobs({ signal: controller.signal })
            .then((full) => {
              if (Array.isArray(full?.jobs)) setAllUnfilteredJobs(full.jobs);
            })
            .catch(() => {});
        }
        if (Array.isArray(data.available_cities) && data.available_cities.length > 0) {
          setAvailableCities(data.available_cities);
        }
        if (data.fetched_at) {
          setFetchedAt(data.fetched_at);
        }
        if (data.filters?.city && selectedCity && data.filters.city !== selectedCity) {
          setSelectedCity(data.filters.city);
        }
        hasLoadedOnce.current = true;
      } catch (err) {
        if (err?.name === "AbortError") return;
        setError(err?.message || "Failed to load jobs.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setIsUpdating(false);
        }
      }
    }

    loadFeed();
    return () => controller.abort();
  }, [selectedCity, debouncedQuery, selectedTrack, fresherOnly, reloadToken]);

  const handleSplashDone = useCallback(() => {
    setStage((current) => {
      if (current !== "splash") return current;
      return hasStoredOnboarding() ? "feed" : "welcome";
    });
  }, []);

  const handleFinishWelcome = useCallback(() => {
    markOnboarded();
    setStage("feed");
  }, []);

  const handleSkipWelcome = useCallback(() => {
    markOnboarded();
    setSelectedCity("");
    setSelectedTrack("");
    setStage("feed");
  }, []);

  const handleSearchSubmit = useCallback(
    (event) => {
      event.preventDefault();
      setDebouncedQuery(query);
    },
    [query]
  );

  const handleClearSearch = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
  }, []);

  const handleResetFilters = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setSelectedCity("");
    setSelectedTrack("");
    setFresherOnly(false);
  }, []);

  const handleRetry = useCallback(() => {
    hasLoadedOnce.current = false;
    setReloadToken((n) => n + 1);
  }, []);

  const handleSelectJob = useCallback((job) => {
    feedScrollRef.current = window.scrollY;
    setActiveJobId(job.id);
  }, []);

  const handleBackToFeed = useCallback(() => {
    setActiveJobId("");
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: feedScrollRef.current, behavior: "auto" });
    });
  }, []);

  const activeJob = useMemo(() => {
    if (!activeJobId) return null;
    return (
      jobs.find((j) => j.id === activeJobId) ||
      allUnfilteredJobs.find((j) => j.id === activeJobId) ||
      null
    );
  }, [activeJobId, jobs, allUnfilteredJobs]);

  const welcomeMatchCount = useMemo(() => {
    const pool = allUnfilteredJobs.length > 0 ? allUnfilteredJobs : jobs;
    return filterLiveJobs(pool, {
      city: selectedCity || null,
      track: selectedTrack || null,
      fresherOnly: false,
    }).length;
  }, [allUnfilteredJobs, jobs, selectedCity, selectedTrack]);

  const activeQuery = debouncedQuery.trim();
  const hasFilters = Boolean(selectedCity || activeQuery || selectedTrack || fresherOnly);

  if (stage === "splash") {
    return (
      <SplashScreen
        totalCount={allUnfilteredJobs.length || jobs.length}
        ready={!loading && !error}
        onContinue={handleSplashDone}
      />
    );
  }

  if (stage === "welcome") {
    return (
      <WelcomeScreen
        cities={availableCities}
        selectedCity={selectedCity}
        selectedTrack={selectedTrack}
        matchCount={welcomeMatchCount}
        onSelectCity={setSelectedCity}
        onSelectTrack={setSelectedTrack}
        onStart={handleFinishWelcome}
        onSkip={handleSkipWelcome}
      />
    );
  }

  return (
    <>
      {activeJob ? (
        <JobDetailView
          job={activeJob}
          onBack={handleBackToFeed}
          onApply={setApplyTargetJob}
        />
      ) : (
        <div className="app-shell">
          <header className="topbar">
            <div className="topbar-inner">
              <button
                type="button"
                onClick={() => setStage("splash")}
                className="brand-btn"
                title="Replay Beep intro"
              >
                <BrandMark size={30} variant="light" />
                <span className="brand-wordmark">Beep</span>
                <span className="live-badge">Verified live</span>
              </button>

              <button
                type="button"
                onClick={() => setStage("welcome")}
                className="tune-btn"
              >
                Tune feed
              </button>
            </div>
          </header>

          <div className="container">
            <section className="hero-intro">
              <h1 className="page-title">
                Early-career roles from real company teams
              </h1>
              <p className="page-subtitle">
                Sourced from official Greenhouse, Lever, Ashby, and SmartRecruiters boards—apply straight on company career pages.
              </p>
            </section>

            <section className="controls" aria-label="Search and filter jobs">
              <form role="search" onSubmit={handleSearchSubmit}>
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  onClear={handleClearSearch}
                />
              </form>
              <CityFilter
                cities={availableCities}
                selectedCity={selectedCity}
                onSelectCity={setSelectedCity}
              />
              <TrackFilter
                selectedTrack={selectedTrack}
                fresherOnly={fresherOnly}
                onSelectTrack={setSelectedTrack}
                onToggleFresherOnly={setFresherOnly}
              />
            </section>

            <div className="results-bar">
              <p className="results-count" aria-live="polite">
                {loading ? (
                  "Loading verified openings..."
                ) : error ? (
                  "Feed unavailable"
                ) : isUpdating || query !== debouncedQuery ? (
                  "Updating results..."
                ) : (
                  <>
                    <strong>{jobs.length}</strong>{" "}
                    {jobs.length === 1 ? "official opening" : "official openings"}
                    {selectedCity ? ` in ${selectedCity}` : ""}
                    {selectedTrack ? ` · ${selectedTrack.replace("-", " / ")}` : ""}
                    {activeQuery ? ` matching “${activeQuery}”` : ""}
                  </>
                )}
              </p>

              {hasFilters && !loading && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="reset-link"
                >
                  Clear all
                </button>
              )}
            </div>

            <main className="feed" aria-label="Job listings">
              {loading ? (
                <JobSkeletonList count={4} />
              ) : error ? (
                <ErrorState message={error} onRetry={handleRetry} />
              ) : jobs.length === 0 ? (
                <EmptyState
                  city={selectedCity}
                  query={activeQuery}
                  track={selectedTrack}
                  fresherOnly={fresherOnly}
                  onReset={handleResetFilters}
                />
              ) : (
                <div className="job-list">
                  {jobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onSelectJob={handleSelectJob}
                      onApply={setApplyTargetJob}
                    />
                  ))}
                </div>
              )}
            </main>

            <footer className="app-footer">
              <p>
                Beep Career Discovery · Direct links to official company portals
                {fetchedAt ? ` · Verified ${fetchedAt.slice(0, 10)}` : ""}
              </p>
            </footer>
          </div>
        </div>
      )}

      <ApplyHandoffModal
        job={applyTargetJob}
        onClose={() => setApplyTargetJob(null)}
      />
    </>
  );
}
