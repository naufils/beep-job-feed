import { CompanyAvatar } from "./BrandMark";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatPostedDate(isoDate) {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return DATE_FORMATTER.format(parsed);
}

export function getExperienceTone(experience) {
  const low = (experience || "").toLowerCase();
  if (low.includes("intern") || low.includes("new grad") || low.includes("fresher")) {
    return "is-coral";
  }
  if (low.includes("0–1") || low.includes("0-1") || low.includes("entry")) {
    return "is-lime";
  }
  return "is-neutral";
}

export function formatActivityStatus(status) {
  if (status === "applied_self_reported") return "Applied (self-reported)";
  if (status === "redirected") return "Redirected";
  if (status === "initiated") return "Initiated";
  return "";
}

export function JobCard({
  job,
  isSaved = false,
  activityStatus = "",
  onToggleSave,
  onSelectJob,
  onApply,
}) {
  const formattedDate = formatPostedDate(job.posted_on);
  const expTone = getExperienceTone(job.experience);
  const visibleTags = (job.tags || []).slice(0, 3);
  const statusLabel = formatActivityStatus(activityStatus);

  return (
    <article className="job-card">
      <div className="job-card-top">
        <div className="job-company-row">
          <CompanyAvatar company={job.company} domain={job.company_domain} size={38} />
          <div className="job-company-meta">
            <span className="job-company">{job.company}</span>
            {job.source_ats && (
              <span className="job-source-dot">Official · {job.source_ats}</span>
            )}
          </div>
        </div>

        <div className="job-card-top-right">
          {formattedDate && (
            <time className="job-date" dateTime={job.posted_on}>
              {formattedDate}
            </time>
          )}
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job)}
              aria-pressed={isSaved}
              aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
              className={`save-icon-btn${isSaved ? " is-saved" : ""}`}
            >
              <svg viewBox="0 0 20 20" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5v12.2l-5-3-5 3V4.5Z" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <h2 className="job-title">
        <button
          type="button"
          onClick={() => onSelectJob(job)}
          className="job-title-btn"
        >
          {job.title}
        </button>
      </h2>

      {job.description_preview && (
        <p className="job-preview">{job.description_preview}</p>
      )}

      <div className="job-meta-row">
        {job.city && (
          <span className="meta-item">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8 14s4.5-3.9 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 10.1 8 14 8 14Z" />
              <circle cx="8" cy="6.5" r="1.5" />
            </svg>
            <span>{job.city}</span>
          </span>
        )}
        {job.experience && (
          <span className={`exp-badge ${expTone}`}>{job.experience}</span>
        )}
        {job.work_mode && <span className="meta-item">{job.work_mode}</span>}
        {job.job_type && <span className="meta-item">{job.job_type}</span>}
        {job.salary && <span className="meta-item">{job.salary}</span>}
        {statusLabel && (
          <span className={`activity-pill status-${activityStatus}`}>{statusLabel}</span>
        )}
      </div>

      <div className="job-card-footer">
        <div className="job-tags">
          {visibleTags.map((tag) => (
            <span key={tag} className="tag-pill">
              {tag}
            </span>
          ))}
        </div>

        <div className="job-actions">
          <button
            type="button"
            onClick={() => onSelectJob(job)}
            className="btn-ghost-sm"
          >
            View details
          </button>
          {job.url && (
            <button
              type="button"
              onClick={() => onApply(job)}
              className="btn-ink-sm"
            >
              <span>Apply now</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M5 11 11 5M6.5 5H11v4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
