export function JobSkeletonList({ count = 4 }) {
  return (
    <div className="job-list" aria-busy="true" aria-label="Loading fresher jobs">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="job-card skeleton-card" aria-hidden="true">
          <div className="skeleton-row">
            <div className="skeleton-line skeleton-title" />
            <div className="skeleton-line skeleton-date" />
          </div>
          <div className="skeleton-line skeleton-company" />
          <div className="skeleton-meta">
            <div className="skeleton-pill" />
            <div className="skeleton-pill" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ city, query, onReset }) {
  let detail = "No fresher opportunities are available right now.";
  if (city && query) {
    detail = `No fresher roles in ${city} match "${query}".`;
  } else if (city) {
    detail = `No fresher roles are listed in ${city} right now.`;
  } else if (query) {
    detail = `No fresher roles match "${query}".`;
  }

  return (
    <div className="state-box" role="status">
      <div className="state-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" strokeLinecap="round" />
        </svg>
      </div>
      <h2 className="state-title">No matching jobs found</h2>
      <p className="state-text">{detail}</p>
      {(city || query) && (
        <button type="button" onClick={onReset} className="btn-primary">
          Clear all filters
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <h2 className="state-title">Could not load job feed</h2>
      <p className="state-text">{message || "Something went wrong while fetching jobs."}</p>
      <button type="button" onClick={onRetry} className="btn-secondary">
        Try again
      </button>
    </div>
  );
}
