export function JobSkeletonList({ count = 4 }) {
  return (
    <div className="job-list" aria-busy="true" aria-label="Loading job opportunities">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="job-card skeleton-card" aria-hidden="true">
          <div className="skeleton-row">
            <div className="skeleton-line skeleton-company" />
            <div className="skeleton-line skeleton-date" />
          </div>
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line skeleton-preview" />
          <div className="skeleton-meta">
            <div className="skeleton-pill" />
            <div className="skeleton-pill" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  city,
  query,
  track,
  fresherOnly,
  suggestions = [],
  onApplySuggestion,
  onReset,
}) {
  const parts = [];
  if (city) parts.push(`in ${city}`);
  if (track) parts.push(`under ${track.replace("-", " / ")}`);
  if (query) parts.push(`matching "${query}"`);

  const detail =
    parts.length > 0
      ? `No early-career roles found ${parts.join(" ")}${fresherOnly ? " within 0–1 yr eligibility" : ""}.`
      : "No verified openings match your current filters.";

  return (
    <div className="state-box" role="status">
      <div className="state-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" strokeLinecap="round" />
        </svg>
      </div>
      <h2 className="state-title">No exact matches right now</h2>
      <p className="state-text">{detail}</p>

      {suggestions.length > 0 && (
        <div className="empty-suggestions">
          <span className="empty-suggestions-label">Try broadening your view:</span>
          <div className="empty-suggestions-list">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onApplySuggestion(item.patch)}
                className="suggestion-pill"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="button" onClick={onReset} className="btn-ink-md">
        Clear all filters
      </button>
    </div>
  );
}

export function ErrorState({ message, isOffline = false, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <h2 className="state-title">
        {isOffline ? "You appear to be offline" : "Could not load job feed"}
      </h2>
      <p className="state-text">
        {isOffline
          ? "Check your internet connection and retry to fetch the latest openings."
          : message || "Something went wrong while fetching verified jobs."}
      </p>
      <button type="button" onClick={onRetry} className="btn-secondary-md">
        Try loading again
      </button>
    </div>
  );
}

export function OfflineBanner({ onRetry }) {
  return (
    <div className="offline-banner" role="status">
      <span>You’re offline. Showing previously loaded opportunities.</span>
      <button type="button" onClick={onRetry} className="offline-retry">
        Refresh
      </button>
    </div>
  );
}
