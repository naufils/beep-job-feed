import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityView } from "./components/ActivityView";
import { ApplyHandoffModal } from "./components/ApplyHandoffModal";
import { BottomNav, DesktopNav } from "./components/BottomNav";
import { BrandMark } from "./components/BrandMark";
import { CityFilter } from "./components/CityFilter";
import { EmptyState, ErrorState, JobSkeletonList, OfflineBanner } from "./components/FeedStates";
import { IntroWelcomeScreen } from "./components/IntroWelcomeScreen";
import { JobCard } from "./components/JobCard";
import { JobDetailView } from "./components/JobDetailView";
import { PersonalizedLoadingScreen } from "./components/PersonalizedLoadingScreen";
import { PreferencesView } from "./components/PreferencesView";
import { PreferenceTuningFlow } from "./components/PreferenceTuningFlow";
import { SavedJobsView } from "./components/SavedJobsView";
import { SearchBar } from "./components/SearchBar";
import { SearchExploreView } from "./components/SearchExploreView";
import { SplashScreen } from "./components/SplashScreen";
import { TrackFilter } from "./components/TrackFilter";
import {
  extractAvailableCities,
  filterLiveJobs,
  getAlternativeSuggestions,
  matchJobsToPreferences,
} from "./lib/feed";
import { fetchJobs } from "./lib/jobsApi";
import {
  clearAllUserData,
  DEFAULT_PREFS,
  loadActivityMap,
  loadPendingReturn,
  loadPrefs,
  loadRecentSearches,
  loadSavedMap,
  makeJobSnapshot,
  resetPrefs,
  saveActivityMap,
  savePendingReturn,
  savePrefs,
  saveRecentSearches,
  saveSavedMap,
} from "./lib/storage";

function readInitialUrlState() {
  if (typeof window === "undefined") {
    return { city: "", q: "", track: "", fresherOnly: false, jobId: "", tab: "discover" };
  }
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get("tab");
  const validTabs = new Set(["discover", "search", "saved", "activity", "preferences"]);
  return {
    city: params.get("city") || "",
    q: params.get("q") || "",
    track: params.get("track") || "",
    fresherOnly: params.get("fresher_only") === "true",
    jobId: params.get("job") || "",
    tab: validTabs.has(tabParam) ? tabParam : "discover",
  };
}

export default function App() {
  const initial = useMemo(() => readInitialUrlState(), []);
  const hasDeepLink = Boolean(
    initial.city || initial.q || initial.track || initial.jobId || initial.tab !== "discover"
  );

  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [savedMap, setSavedMap] = useState(() => loadSavedMap());
  const [activityMap, setActivityMap] = useState(() => loadActivityMap());
  const [recentSearches, setRecentSearches] = useState(() => loadRecentSearches());

  // App stage: "splash" -> "intro" | "tuning" | "loading_feed" | "main"
  const [stage, setStage] = useState(() => (hasDeepLink ? "main" : "splash"));
  const [tuningStep, setTuningStep] = useState(() =>
    prefs.status === "in_progress" ? Math.min(Math.max(prefs.currentStep || 1, 1), 4) : 1
  );
  const [activeTab, setActiveTab] = useState(initial.tab);

  // Discover feed filter state
  const [query, setQuery] = useState(initial.q);
  const [debouncedQuery, setDebouncedQuery] = useState(initial.q);
  const [selectedCity, setSelectedCity] = useState(initial.city);
  const [selectedTrack, setSelectedTrack] = useState(initial.track);
  const [fresherOnly, setFresherOnly] = useState(initial.fresherOnly);
  const [usePersonalizedRanking, setUsePersonalizedRanking] = useState(
    () => loadPrefs().status === "completed" && !hasDeepLink
  );

  // Data state
  const [allJobs, setAllJobs] = useState([]);
  const [availableCities, setAvailableCities] = useState([]);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );
  const [reloadToken, setReloadToken] = useState(0);

  // Detail & Apply Handoff state
  const [activeJobId, setActiveJobId] = useState(initial.jobId);
  const [applyModal, setApplyModal] = useState({ job: null, phase: "confirm" });
  const [toast, setToast] = useState(null);

  const feedScrollRef = useRef(0);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, action = null) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, action });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  // Track browser online / offline status
  useEffect(() => {
    function handleOnline() {
      setIsOffline(false);
    }
    function handleOffline() {
      setIsOffline(true);
    }
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Detect return from external career site via tab focus / visibilitychange
  useEffect(() => {
    function checkPendingReturn() {
      if (document.visibilityState === "hidden") return;
      const pending = loadPendingReturn();
      if (pending) {
        savePendingReturn(null);
        setApplyModal({ job: pending, phase: "returned" });
      }
    }
    document.addEventListener("visibilitychange", checkPendingReturn);
    window.addEventListener("focus", checkPendingReturn);
    return () => {
      document.removeEventListener("visibilitychange", checkPendingReturn);
      window.removeEventListener("focus", checkPendingReturn);
    };
  }, []);

  // Debounce search query
  useEffect(() => {
    if (query === debouncedQuery) return;
    if (query === "") {
      setDebouncedQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Keep URL synced cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (activeTab !== "discover") params.set("tab", activeTab);
    if (selectedCity) params.set("city", selectedCity);
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (selectedTrack) params.set("track", selectedTrack);
    if (fresherOnly) params.set("fresher_only", "true");
    if (activeJobId) params.set("job", activeJobId);
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    window.history.replaceState(null, "", nextUrl);
  }, [activeTab, selectedCity, debouncedQuery, selectedTrack, fresherOnly, activeJobId]);

  // Fetch verified jobs from backend API or static live JSON
  useEffect(() => {
    const controller = new AbortController();

    async function loadAllLiveJobs() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchJobs({ signal: controller.signal });
        const list = Array.isArray(data?.jobs) ? data.jobs : [];
        setAllJobs(list);
        setAvailableCities(
          Array.isArray(data?.available_cities) && data.available_cities.length > 0
            ? data.available_cities
            : extractAvailableCities(list)
        );
        if (data?.fetched_at) setFetchedAt(data.fetched_at);
      } catch (err) {
        if (err?.name === "AbortError") return;
        setError(err?.message || "Unable to fetch verified job listings.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAllLiveJobs();
    return () => controller.abort();
  }, [reloadToken]);

  // Filtered Discover feed
  const hasManualFilters = Boolean(
    selectedCity || debouncedQuery.trim() || selectedTrack || fresherOnly
  );

  const displayedDiscoverJobs = useMemo(() => {
    if (hasManualFilters) {
      return filterLiveJobs(allJobs, {
        city: selectedCity || null,
        q: debouncedQuery.trim() || null,
        track: selectedTrack || null,
        fresherOnly,
      });
    }
    if (usePersonalizedRanking && prefs.status === "completed") {
      return matchJobsToPreferences(allJobs, prefs);
    }
    return filterLiveJobs(allJobs, {});
  }, [
    allJobs,
    hasManualFilters,
    selectedCity,
    debouncedQuery,
    selectedTrack,
    fresherOnly,
    usePersonalizedRanking,
    prefs,
  ]);

  const emptySuggestions = useMemo(() => {
    if (displayedDiscoverJobs.length > 0 || !hasManualFilters) return [];
    return getAlternativeSuggestions(allJobs, {
      city: selectedCity,
      q: debouncedQuery.trim(),
      track: selectedTrack,
      fresherOnly,
    });
  }, [
    displayedDiscoverJobs.length,
    hasManualFilters,
    allJobs,
    selectedCity,
    debouncedQuery,
    selectedTrack,
    fresherOnly,
  ]);

  // FTUX handlers
  const handleSplashDone = useCallback(() => {
    setStage((current) => {
      if (current !== "splash") return current;
      const latestPrefs = loadPrefs();
      if (latestPrefs.status === "completed" || latestPrefs.status === "skipped") {
        return "main";
      }
      return "intro";
    });
  }, []);

  const handleStartTuning = useCallback(() => {
    const next = { ...DEFAULT_PREFS, status: "in_progress", currentStep: 1 };
    setPrefs(savePrefs(next));
    setTuningStep(1);
    setStage("tuning");
  }, []);

  const handleResumeTuning = useCallback(() => {
    const step = Math.min(Math.max(prefs.currentStep || 1, 1), 4);
    setTuningStep(step);
    setStage("tuning");
  }, [prefs.currentStep]);

  const handleExploreWithoutSetup = useCallback(() => {
    const next = savePrefs({ ...prefs, status: "skipped" });
    setPrefs(next);
    setUsePersonalizedRanking(false);
    setActiveTab("discover");
    setStage("main");
  }, [prefs]);

  const handleTuningPrefsChange = useCallback((nextPrefs) => {
    setPrefs(savePrefs({ ...nextPrefs, status: "in_progress" }));
  }, []);

  const handleTuningStepChange = useCallback(
    (nextStep) => {
      const clamped = Math.min(Math.max(nextStep, 1), 5);
      setTuningStep(clamped);
      if (clamped <= 4) {
        setPrefs(savePrefs({ ...prefs, status: "in_progress", currentStep: clamped }));
      }
    },
    [prefs]
  );

  const handleConfirmPreferences = useCallback(() => {
    const completed = savePrefs({
      ...prefs,
      status: "completed",
      currentStep: 4,
    });
    setPrefs(completed);
    setSelectedCity("");
    setSelectedTrack("");
    setQuery("");
    setDebouncedQuery("");
    setFresherOnly(false);
    setUsePersonalizedRanking(true);
    setActiveTab("discover");
    setStage("loading_feed");
  }, [prefs]);

  const handlePersonalizedLoadingDone = useCallback(() => {
    setStage("main");
  }, []);

  // Search & filter handlers
  const handleSaveSearchTerm = useCallback((term) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())];
      return saveRecentSearches(next);
    });
  }, []);

  const handleClearRecentSearches = useCallback(() => {
    setRecentSearches(saveRecentSearches([]));
  }, []);

  const handleDiscoverSearchSubmit = useCallback(
    (event) => {
      event.preventDefault();
      setDebouncedQuery(query);
      if (query.trim()) {
        handleSaveSearchTerm(query);
      }
    },
    [query, handleSaveSearchTerm]
  );

  const handleResetAllFilters = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setSelectedCity("");
    setSelectedTrack("");
    setFresherOnly(false);
  }, []);

  const handleApplySuggestion = useCallback((patch) => {
    if (patch.city !== undefined) setSelectedCity(patch.city);
    if (patch.q !== undefined) {
      setQuery(patch.q);
      setDebouncedQuery(patch.q);
    }
    if (patch.track !== undefined) setSelectedTrack(patch.track);
    if (patch.fresherOnly !== undefined) setFresherOnly(patch.fresherOnly);
  }, []);

  // Save & Activity handlers
  const handleToggleSave = useCallback(
    (job) => {
      setSavedMap((prev) => {
        const next = { ...prev };
        if (next[job.id]) {
          const removedEntry = next[job.id];
          delete next[job.id];
          saveSavedMap(next);
          showToast(`Removed "${job.title}" from Saved`, {
            label: "Undo",
            onClick: () => {
              setSavedMap((curr) => {
                const restored = { ...curr, [job.id]: removedEntry };
                return saveSavedMap(restored);
              });
            },
          });
        } else {
          next[job.id] = {
            savedAt: new Date().toISOString(),
            snapshot: makeJobSnapshot(job),
          };
          saveSavedMap(next);
          showToast(`Saved "${job.title}"`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleRemoveSavedById = useCallback((jobId) => {
    setSavedMap((prev) => {
      const next = { ...prev };
      delete next[jobId];
      return saveSavedMap(next);
    });
  }, []);

  const handleOpenApplyModal = useCallback((job) => {
    const now = new Date().toISOString();
    setActivityMap((prev) => {
      const existing = prev[job.id];
      const nextStatus = existing?.status || "initiated";
      const next = {
        ...prev,
        [job.id]: {
          status: nextStatus,
          updatedAt: now,
          redirectedAt: existing?.redirectedAt || null,
          appliedAt: existing?.appliedAt || null,
          snapshot: makeJobSnapshot(job),
        },
      };
      return saveActivityMap(next);
    });
    setApplyModal({ job, phase: "confirm" });
  }, []);

  const handleLaunchExternalApply = useCallback((job) => {
    const now = new Date().toISOString();
    savePendingReturn(job);
    setActivityMap((prev) => {
      const existing = prev[job.id];
      const next = {
        ...prev,
        [job.id]: {
          status:
            existing?.status === "applied_self_reported"
              ? "applied_self_reported"
              : "redirected",
          updatedAt: now,
          redirectedAt: now,
          appliedAt: existing?.appliedAt || null,
          snapshot: makeJobSnapshot(job),
        },
      };
      return saveActivityMap(next);
    });
    setApplyModal({ job, phase: "returned" });
  }, []);

  const handleMarkSelfReportedApplied = useCallback(
    (jobOrId, appliedFlag = true) => {
      const id = typeof jobOrId === "string" ? jobOrId : jobOrId.id;
      const now = new Date().toISOString();
      savePendingReturn(null);
      setActivityMap((prev) => {
        const existing = prev[id];
        const snapshot =
          existing?.snapshot ||
          (typeof jobOrId === "object" ? makeJobSnapshot(jobOrId) : null);
        if (!snapshot) return prev;
        const next = {
          ...prev,
          [id]: {
            ...existing,
            status: appliedFlag ? "applied_self_reported" : "redirected",
            updatedAt: now,
            appliedAt: appliedFlag ? now : null,
            snapshot,
          },
        };
        return saveActivityMap(next);
      });
      if (typeof jobOrId === "object") {
        setApplyModal({ job: jobOrId, phase: "confirmed_applied" });
      } else {
        showToast(appliedFlag ? "Marked as applied" : "Marked as redirected");
      }
    },
    [showToast]
  );

  const handleSaveFromReturn = useCallback(
    (job) => {
      savePendingReturn(null);
      setSavedMap((prev) => {
        if (prev[job.id]) return prev;
        const next = {
          ...prev,
          [job.id]: {
            savedAt: new Date().toISOString(),
            snapshot: makeJobSnapshot(job),
          },
        };
        return saveSavedMap(next);
      });
      setApplyModal({ job: null, phase: "confirm" });
      showToast(`Saved "${job.title}" for later`);
    },
    [showToast]
  );

  const handleRemoveActivity = useCallback((jobId) => {
    setActivityMap((prev) => {
      const next = { ...prev };
      delete next[jobId];
      return saveActivityMap(next);
    });
  }, []);

  // Navigation & detail handlers
  const handleSelectJob = useCallback((job) => {
    feedScrollRef.current = window.scrollY;
    setActiveJobId(job.id);
  }, []);

  const handleBackFromDetail = useCallback(() => {
    setActiveJobId("");
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: feedScrollRef.current, behavior: "auto" });
    });
  }, []);

  const handleExploreSimilarFromExpiredOrApply = useCallback((snapshot) => {
    setApplyModal({ job: null, phase: "confirm" });
    setActiveJobId("");
    setActiveTab("discover");
    setSelectedCity(snapshot.city || "");
    setSelectedTrack("");
    setQuery("");
    setDebouncedQuery("");
  }, []);

  const handleResetPreferences = useCallback(() => {
    const clean = resetPrefs();
    setPrefs(clean);
    setUsePersonalizedRanking(false);
    showToast("Preferences reset to default");
  }, [showToast]);

  const handleClearAllUserData = useCallback(() => {
    clearAllUserData();
    setPrefs({ ...DEFAULT_PREFS });
    setSavedMap({});
    setActivityMap({});
    setRecentSearches([]);
    setUsePersonalizedRanking(false);
    handleResetAllFilters();
    setActiveJobId("");
    setActiveTab("discover");
    showToast("All local app data cleared");
  }, [handleResetAllFilters, showToast]);

  const activeJob = useMemo(() => {
    if (!activeJobId) return null;
    return allJobs.find((j) => j.id === activeJobId) || null;
  }, [activeJobId, allJobs]);

  const savedCount = Object.keys(savedMap).length;
  const activityCount = Object.keys(activityMap).length;
  const activeQuery = debouncedQuery.trim();
  const isPersonalizedActive =
    !hasManualFilters && usePersonalizedRanking && prefs.status === "completed";

  // FTUX Stage Routing
  if (stage === "splash") {
    return (
      <SplashScreen
        totalCount={allJobs.length}
        ready={!loading && !error}
        onContinue={handleSplashDone}
      />
    );
  }

  if (stage === "intro") {
    return (
      <IntroWelcomeScreen
        totalCount={allJobs.length}
        hasInProgressOnboarding={prefs.status === "in_progress"}
        inProgressStep={prefs.currentStep || 1}
        onStartTuning={handleStartTuning}
        onResumeTuning={handleResumeTuning}
        onExploreWithoutSetup={handleExploreWithoutSetup}
      />
    );
  }

  if (stage === "tuning") {
    return (
      <PreferenceTuningFlow
        prefs={prefs}
        allJobs={allJobs}
        cities={availableCities}
        step={tuningStep}
        onChangePrefs={handleTuningPrefsChange}
        onChangeStep={handleTuningStepChange}
        onConfirm={handleConfirmPreferences}
        onExitToExplore={handleExploreWithoutSetup}
      />
    );
  }

  if (stage === "loading_feed") {
    return (
      <PersonalizedLoadingScreen
        prefs={prefs}
        onComplete={handlePersonalizedLoadingDone}
      />
    );
  }

  return (
    <>
      {activeJob ? (
        <JobDetailView
          job={activeJob}
          allJobs={allJobs}
          isSaved={Boolean(savedMap[activeJob.id])}
          activityStatus={activityMap[activeJob.id]?.status || ""}
          savedMap={savedMap}
          activityMap={activityMap}
          onToggleSave={handleToggleSave}
          onSelectJob={handleSelectJob}
          onBack={handleBackFromDetail}
          onApply={handleOpenApplyModal}
        />
      ) : (
        <div className="app-shell">
          <header className="topbar">
            <div className="topbar-inner">
              <button
                type="button"
                onClick={() => setActiveTab("discover")}
                className="brand-btn"
              >
                <BrandMark size={30} variant="light" />
                <span className="brand-wordmark">Beep</span>
                <span className="live-badge">Verified live</span>
              </button>

              <DesktopNav
                activeTab={activeTab}
                savedCount={savedCount}
                activityCount={activityCount}
                onChangeTab={setActiveTab}
              />

              <button
                type="button"
                onClick={() => {
                  setTuningStep(1);
                  setStage("tuning");
                }}
                className="tune-btn"
              >
                {prefs.status === "completed" ? "Edit prefs" : "Tune feed"}
              </button>
            </div>
          </header>

          {isOffline && allJobs.length > 0 && (
            <div className="container offline-wrap">
              <OfflineBanner onRetry={() => setReloadToken((n) => n + 1)} />
            </div>
          )}

          {activeTab === "discover" && (
            <div className="container">
              <section className="hero-intro">
                <h1 className="page-title">
                  {isPersonalizedActive
                    ? "Roles matched to your setup"
                    : "Early-career roles from real company teams"}
                </h1>
                <p className="page-subtitle">
                  Sourced from official Greenhouse, Lever, Ashby, and SmartRecruiters boards—apply straight on company career pages.
                </p>
              </section>

              {/* Home Zero State prompt when user skipped or has not set preferences */}
              {prefs.status !== "completed" && !hasManualFilters && (
                <section className="zero-state-banner" aria-label="Personalize feed">
                  <div>
                    <strong>New to Beep? Tune your feed in 30 seconds</strong>
                    <p>
                      Pick your target cities, tracks, and skills—or explore all {allJobs.length} live openings right below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartTuning}
                    className="btn-ink-sm"
                  >
                    Personalize
                  </button>
                </section>
              )}

              {/* Personalized active status bar */}
              {prefs.status === "completed" && !hasManualFilters && (
                <div className="personalized-bar">
                  <span className="personalized-summary">
                    {usePersonalizedRanking
                      ? `Tuned feed active (${displayedDiscoverJobs.length} matched)`
                      : `Showing all ${allJobs.length} verified roles`}
                  </span>
                  <div className="personalized-actions">
                    <button
                      type="button"
                      onClick={() => setUsePersonalizedRanking((v) => !v)}
                      className="text-action-btn"
                    >
                      {usePersonalizedRanking ? "Show all roles" : "Apply my preferences"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTuningStep(1);
                        setStage("tuning");
                      }}
                      className="text-action-btn"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              )}

              <section className="controls" aria-label="Search and filter jobs">
                <form role="search" onSubmit={handleDiscoverSearchSubmit}>
                  <SearchBar
                    value={query}
                    onChange={setQuery}
                    onClear={() => {
                      setQuery("");
                      setDebouncedQuery("");
                    }}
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
                  ) : query !== debouncedQuery ? (
                    "Updating results..."
                  ) : (
                    <>
                      <strong>{displayedDiscoverJobs.length}</strong>{" "}
                      {displayedDiscoverJobs.length === 1
                        ? "official opening"
                        : "official openings"}
                      {selectedCity ? ` in ${selectedCity}` : ""}
                      {selectedTrack ? ` · ${selectedTrack.replace("-", " / ")}` : ""}
                      {activeQuery ? ` matching “${activeQuery}”` : ""}
                    </>
                  )}
                </p>

                {hasManualFilters && !loading && (
                  <button
                    type="button"
                    onClick={handleResetAllFilters}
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
                  <ErrorState
                    message={error}
                    isOffline={isOffline}
                    onRetry={() => setReloadToken((n) => n + 1)}
                  />
                ) : displayedDiscoverJobs.length === 0 ? (
                  <EmptyState
                    city={selectedCity}
                    query={activeQuery}
                    track={selectedTrack}
                    fresherOnly={fresherOnly}
                    suggestions={emptySuggestions}
                    onApplySuggestion={handleApplySuggestion}
                    onReset={() => {
                      handleResetAllFilters();
                      setUsePersonalizedRanking(false);
                    }}
                  />
                ) : (
                  <div className="job-list">
                    {displayedDiscoverJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        isSaved={Boolean(savedMap[job.id])}
                        activityStatus={activityMap[job.id]?.status || ""}
                        onToggleSave={handleToggleSave}
                        onSelectJob={handleSelectJob}
                        onApply={handleOpenApplyModal}
                      />
                    ))}
                  </div>
                )}
              </main>
            </div>
          )}

          {activeTab === "search" && (
            <SearchExploreView
              allJobs={allJobs}
              recentSearches={recentSearches}
              savedMap={savedMap}
              activityMap={activityMap}
              onSaveSearchTerm={handleSaveSearchTerm}
              onClearRecentSearches={handleClearRecentSearches}
              onToggleSave={handleToggleSave}
              onSelectJob={handleSelectJob}
              onApply={handleOpenApplyModal}
            />
          )}

          {activeTab === "saved" && (
            <SavedJobsView
              savedMap={savedMap}
              allJobs={allJobs}
              activityMap={activityMap}
              onToggleSave={handleToggleSave}
              onRemoveSaved={handleRemoveSavedById}
              onSelectJob={handleSelectJob}
              onApply={handleOpenApplyModal}
              onFindSimilar={handleExploreSimilarFromExpiredOrApply}
              onGoDiscover={() => setActiveTab("discover")}
            />
          )}

          {activeTab === "activity" && (
            <ActivityView
              activityMap={activityMap}
              allJobs={allJobs}
              onSelectJob={handleSelectJob}
              onMarkApplied={handleMarkSelfReportedApplied}
              onReopenApply={handleOpenApplyModal}
              onRemoveActivity={handleRemoveActivity}
              onGoDiscover={() => setActiveTab("discover")}
            />
          )}

          {activeTab === "preferences" && (
            <PreferencesView
              prefs={prefs}
              onStartGuidedTuning={() => {
                setTuningStep(1);
                setStage("tuning");
              }}
              onResetPrefs={handleResetPreferences}
              onReplayIntro={() => setStage("intro")}
              onClearAllData={handleClearAllUserData}
            />
          )}

          <footer className="container app-footer">
            <p>
              Beep Early-Career Discovery · Official Greenhouse, Lever, Ashby &amp; SmartRecruiters portals
              {fetchedAt ? ` · Verified ${fetchedAt.slice(0, 10)}` : ""}
            </p>
          </footer>

          <BottomNav
            activeTab={activeTab}
            savedCount={savedCount}
            activityCount={activityCount}
            onChangeTab={setActiveTab}
          />
        </div>
      )}

      <ApplyHandoffModal
        job={applyModal.job}
        phase={applyModal.phase}
        onLaunchExternal={handleLaunchExternalApply}
        onMarkApplied={(job) => handleMarkSelfReportedApplied(job, true)}
        onSaveForLater={handleSaveFromReturn}
        onExploreSimilar={handleExploreSimilarFromExpiredOrApply}
        onBackToFeed={() => {
          setApplyModal({ job: null, phase: "confirm" });
          handleBackFromDetail();
        }}
        onClose={() => setApplyModal({ job: null, phase: "confirm" })}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.onClick();
                setToast(null);
              }}
              className="toast-action"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </>
  );
}
