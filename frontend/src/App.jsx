import { useCallback, useEffect, useRef, useState } from "react";
import { CityFilter } from "./components/CityFilter";
import { EmptyState, ErrorState, JobSkeletonList } from "./components/FeedStates";
import { JobCard } from "./components/JobCard";
import { SearchBar } from "./components/SearchBar";
import { fetchJobs } from "./lib/jobsApi";

function readInitialFilters() {
  if (typeof window === "undefined") {
    return { city: "", q: "" };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    city: params.get("city") || "",
    q: params.get("q") || "",
  };
}

export default function App() {
  const initial = readInitialFilters();
  const [query, setQuery] = useState(initial.q);
  const [debouncedQuery, setDebouncedQuery] = useState(initial.q);
  const [selectedCity, setSelectedCity] = useState(initial.city);

  const [jobs, setJobs] = useState([]);
  const [availableCities, setAvailableCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const hasLoadedOnce = useRef(false);

  // Debounce text input slightly for smooth typing against live HTTP APIs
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

  // Keep browser URL query string synced with active filters
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (selectedCity) params.set("city", selectedCity);
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    window.history.replaceState(null, "", nextUrl);
  }, [selectedCity, debouncedQuery]);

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
          signal: controller.signal,
        });
        setJobs(Array.isArray(data.jobs) ? data.jobs : []);
        if (Array.isArray(data.available_cities) && data.available_cities.length > 0) {
          setAvailableCities(data.available_cities);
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
  }, [selectedCity, debouncedQuery, reloadToken]);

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
  }, []);

  const handleRetry = useCallback(() => {
    hasLoadedOnce.current = false;
    setReloadToken((n) => n + 1);
  }, []);

  const activeQuery = debouncedQuery.trim();
  const hasFilters = Boolean(selectedCity || activeQuery);

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <div className="brand-row">
            <span className="brand-name">Beep</span>
            <span className="brand-tag">Fresher Feed</span>
          </div>
          <h1 className="page-title">Entry-level jobs for freshers</h1>
          <p className="page-subtitle">
            0–1 year roles, deduplicated and sorted newest first.
          </p>
        </header>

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
        </section>

        <div className="results-bar">
          <p className="results-count" aria-live="polite">
            {loading ? (
              "Loading opportunities..."
            ) : error ? (
              "Feed unavailable"
            ) : isUpdating || query !== debouncedQuery ? (
              "Updating results..."
            ) : (
              <>
                <strong>{jobs.length}</strong>{" "}
                {jobs.length === 1 ? "fresher role" : "fresher roles"}
                {selectedCity ? ` in ${selectedCity}` : ""}
                {activeQuery ? ` matching "${activeQuery}"` : ""}
              </>
            )}
          </p>
          {hasFilters && !loading && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="reset-link"
            >
              Reset filters
            </button>
          )}
        </div>

        <main className="feed" aria-label="Job listings">
          {loading ? (
            <JobSkeletonList count={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={handleRetry} />
          ) : jobs.length === 0 ? (
            <EmptyState
              city={selectedCity}
              query={activeQuery}
              onReset={handleResetFilters}
            />
          ) : (
            <div className="job-list">
              {jobs.map((job) => (
                <JobCard key={job.id || `${job.company}-${job.title}-${job.city}`} job={job} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
