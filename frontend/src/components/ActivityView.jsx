import { useMemo } from "react";
import { CompanyAvatar } from "./BrandMark";
import { formatActivityStatus, formatPostedDate } from "./JobCard";

export function ActivityView({
  activityMap,
  allJobs,
  onSelectJob,
  onMarkApplied,
  onReopenApply,
  onRemoveActivity,
  onGoDiscover,
}) {
  const entries = useMemo(() => {
    const liveById = new Map(allJobs.map((j) => [j.id, j]));
    return Object.values(activityMap)
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
      .map((item) => ({
        ...item,
        liveJob: liveById.get(item.snapshot.id) || null,
      }));
  }, [activityMap, allJobs]);

  return (
    <div className="container">
      <header className="view-header">
        <h1 className="page-title">Application activity</h1>
        <p className="page-subtitle">
          Track where you’ve started or confirmed applications across official career sites.
        </p>
      </header>

      <div className="honest-notice" role="note">
        <strong>Self-reported tracking:</strong> Beep redirects to employer career portals and cannot automatically verify application submission on third-party ATS sites.
      </div>

      {entries.length === 0 ? (
        <div className="state-box" role="status">
          <h2 className="state-title">No application activity yet</h2>
          <p className="state-text">
            When you open a company’s official career page via Apply now, Beep logs the handoff here so you can keep track.
          </p>
          <button type="button" onClick={onGoDiscover} className="btn-lime-cta state-cta">
            Discover opportunities
          </button>
        </div>
      ) : (
        <div className="job-list">
          {entries.map((entry) => {
            const job = entry.liveJob || entry.snapshot;
            const isApplied = entry.status === "applied_self_reported";
            const statusText = formatActivityStatus(entry.status);
            const updatedDate = entry.updatedAt ? formatPostedDate(entry.updatedAt.slice(0, 10)) : "";

            return (
              <article key={job.id} className="job-card">
                <div className="job-card-top">
                  <div className="job-company-row">
                    <CompanyAvatar company={job.company} domain={job.company_domain} size={36} />
                    <div className="job-company-meta">
                      <span className="job-company">{job.company}</span>
                      <span className="job-source-dot">
                        {job.city}
                        {updatedDate ? ` · Updated ${updatedDate}` : ""}
                      </span>
                    </div>
                  </div>
                  <span className={`activity-pill status-${entry.status}`}>{statusText}</span>
                </div>

                <h2 className="job-title">
                  {entry.liveJob ? (
                    <button
                      type="button"
                      onClick={() => onSelectJob(entry.liveJob)}
                      className="job-title-btn"
                    >
                      {job.title}
                    </button>
                  ) : (
                    <span>{job.title}</span>
                  )}
                </h2>

                {!entry.liveJob && (
                  <p className="expired-inline">Listing no longer active in latest ATS sync</p>
                )}

                <div className="activity-actions">
                  <button
                    type="button"
                    onClick={() => onMarkApplied(job.id, !isApplied)}
                    className={isApplied ? "btn-ghost-sm" : "btn-lime-sm"}
                  >
                    {isApplied ? "Unmark applied" : "Mark as applied"}
                  </button>

                  {entry.liveJob && (
                    <button
                      type="button"
                      onClick={() => onReopenApply(entry.liveJob)}
                      className="btn-ghost-sm"
                    >
                      Open career page
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemoveActivity(job.id)}
                    className="text-action-btn"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
