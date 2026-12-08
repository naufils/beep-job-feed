import { useMemo, useState } from "react";
import { extractCityCounts, filterLiveJobs, jobMatchesTrack } from "../lib/feed";
import { EmptyState } from "./FeedStates";
import { JobCard } from "./JobCard";
import { SearchBar } from "./SearchBar";

const CATEGORIES = [
  { id: "internship-newgrad", label: "Internships & New Grad" },
  { id: "engineering", label: "Engineering & Dev" },
  { id: "analytics", label: "Data & Analytics" },
  { id: "marketing", label: "Marketing & Content" },
  { id: "operations", label: "Operations & Support" },
];

const SUGGESTED_TERMS = ["analyst", "engineer", "intern", "marketing", "associate"];

export function SearchExploreView({
  allJobs,
  recentSearches,
  savedMap,
  activityMap,
  onSaveSearchTerm,
  onClearRecentSearches,
  onToggleSave,
  onSelectJob,
  onApply,
}) {
  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedTrack, setSelectedTrack] = useState("");

  const cityCounts = useMemo(() => extractCityCounts(allJobs), [allJobs]);
  const categoryCounts = useMemo(() => {
    return CATEGORIES.map((cat) => ({
      ...cat,
      count: allJobs.filter((j) => jobMatchesTrack(j, cat.id)).length,
    }));
  }, [allJobs]);

  const hasActiveSearch = Boolean(query.trim() || selectedCity || selectedTrack);

  const results = useMemo(() => {
    if (!hasActiveSearch) return [];
    return filterLiveJobs(allJobs, {
      q: query.trim() || null,
      city: selectedCity || null,
      track: selectedTrack || null,
    });
  }, [allJobs, hasActiveSearch, query, selectedCity, selectedTrack]);

  function handleSubmit(event) {
    event.preventDefault();
    if (query.trim()) {
      onSaveSearchTerm(query.trim());
    }
  }

  function handlePickSuggestion(term) {
    setQuery(term);
    onSaveSearchTerm(term);
  }

  return (
    <div className="container">
      <header className="view-header">
        <h1 className="page-title">Search &amp; explore</h1>
        <p className="page-subtitle">
          Search across {allJobs.length} verified roles, or jump straight into a track or city.
        </p>
      </header>

      <form role="search" onSubmit={handleSubmit} className="search-explore-form">
        <SearchBar
          value={query}
          onChange={setQuery}
          onClear={() => setQuery("")}
          autoFocus={false}
        />
      </form>

      {hasActiveSearch ? (
        <section className="search-results-wrap" aria-label="Search results">
          <div className="results-bar">
            <p className="results-count" aria-live="polite">
              <strong>{results.length}</strong>{" "}
              {results.length === 1 ? "matching role" : "matching roles"}
              {selectedCity ? ` in ${selectedCity}` : ""}
              {selectedTrack ? ` · ${selectedTrack.replace("-", " / ")}` : ""}
              {query.trim() ? ` for “${query.trim()}”` : ""}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCity("");
                setSelectedTrack("");
              }}
              className="reset-link"
            >
              Reset
            </button>
          </div>

          {results.length === 0 ? (
            <EmptyState
              city={selectedCity}
              query={query.trim()}
              track={selectedTrack}
              fresherOnly={false}
              onReset={() => {
                setQuery("");
                setSelectedCity("");
                setSelectedTrack("");
              }}
            />
          ) : (
            <div className="job-list">
              {results.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isSaved={Boolean(savedMap[job.id])}
                  activityStatus={activityMap[job.id]?.status || ""}
                  onToggleSave={onToggleSave}
                  onSelectJob={onSelectJob}
                  onApply={onApply}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="explore-sections">
          {recentSearches.length > 0 && (
            <section className="explore-block" aria-labelledby="recent-searches-heading">
              <div className="explore-block-head">
                <h2 id="recent-searches-heading" className="explore-heading">
                  Recent searches
                </h2>
                <button
                  type="button"
                  onClick={onClearRecentSearches}
                  className="text-action-btn"
                >
                  Clear recent
                </button>
              </div>
              <div className="explore-pills">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="explore-pill"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="explore-block" aria-labelledby="quick-keywords-heading">
            <h2 id="quick-keywords-heading" className="explore-heading">
              Popular role keywords
            </h2>
            <div className="explore-pills">
              {SUGGESTED_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handlePickSuggestion(term)}
                  className="explore-pill"
                >
                  {term}
                </button>
              ))}
            </div>
          </section>

          <section className="explore-block" aria-labelledby="explore-categories-heading">
            <h2 id="explore-categories-heading" className="explore-heading">
              Explore by track
            </h2>
            <div className="explore-grid">
              {categoryCounts.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedTrack(cat.id)}
                  className="explore-tile"
                >
                  <strong>{cat.label}</strong>
                  <span>{cat.count} live openings</span>
                </button>
              ))}
            </div>
          </section>

          <section className="explore-block" aria-labelledby="explore-cities-heading">
            <h2 id="explore-cities-heading" className="explore-heading">
              Explore by location
            </h2>
            <div className="explore-grid">
              {cityCounts.map(({ city, count }) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className="explore-tile"
                >
                  <strong>{city}</strong>
                  <span>{count} {count === 1 ? "opening" : "openings"}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
