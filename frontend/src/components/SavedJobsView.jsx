import { useMemo } from "react";
import { JobCard } from "./JobCard";

export function SavedJobsView({
  savedMap,
  allJobs,
  activityMap,
  onToggleSave,
  onRemoveSaved,
  onSelectJob,
  onApply,
  onFindSimilar,
  onGoDiscover,
}) {
  const entries = useMemo(() => {
    const liveById = new Map(allJobs.map((j) => [j.id, j]));
    return Object.values(savedMap)
      .sort((a, b) => String(b.savedAt || "").localeCompare(String(a.savedAt || "")))
      .map((item) => {
        const liveJob = liveById.get(item.snapshot.id) || null;
        return {
          savedAt: item.savedAt,
          snapshot: item.snapshot,
          liveJob,
        };
      });
  }, [savedMap, allJobs]);

  return (
    <div className="container">
      <header className="view-header">
        <h1 className="page-title">Saved roles</h1>
        <p className="page-subtitle">
          Shortlisted opportunities saved locally in your browser.
        </p>
      </header>

      {entries.length === 0 ? (
        <div className="state-box" role="status">
          <h2 className="state-title">No saved roles yet</h2>
          <p className="state-text">
            Tap the bookmark icon on any role to save it here while you compare opportunities.
          </p>
          <button type="button" onClick={onGoDiscover} className="btn-lime-cta state-cta">
            Browse opportunities
          </button>
        </div>
      ) : (
        <div className="job-list">
          {entries.map(({ snapshot, liveJob }) =>
            liveJob ? (
              <JobCard
                key={liveJob.id}
                job={liveJob}
                isSaved
                activityStatus={activityMap[liveJob.id]?.status || ""}
                onToggleSave={onToggleSave}
                onSelectJob={onSelectJob}
                onApply={onApply}
              />
            ) : (
              <article key={snapshot.id} className="job-card expired-card">
                <div className="expired-badge">No longer active in latest ATS sync</div>
                <h2 className="job-title">{snapshot.title}</h2>
                <p className="job-preview">
                  {snapshot.company} · {snapshot.city} — This posting is no longer returned by the official career board.
                </p>
                <div className="expired-actions">
                  <button
                    type="button"
                    onClick={() => onFindSimilar(snapshot)}
                    className="btn-ghost-sm"
                  >
                    Find similar roles
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(snapshot.id)}
                    className="btn-ink-sm"
                  >
                    Remove
                  </button>
                </div>
              </article>
            )
          )}
        </div>
      )}
    </div>
  );
}
