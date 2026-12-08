const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatPostedDate(isoDate) {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return DATE_FORMATTER.format(parsed);
}

export function JobCard({ job }) {
  const formattedDate = formatPostedDate(job.posted_on);

  return (
    <article className="job-card">
      <div className="job-card-header">
        <div className="job-card-heading">
          <h2 className="job-title">{job.title}</h2>
          <p className="job-company">{job.company}</p>
        </div>
        {formattedDate && (
          <time className="job-date" dateTime={job.posted_on}>
            {formattedDate}
          </time>
        )}
      </div>

      <div className="job-meta-row">
        <div className="job-meta">
          {job.city && (
            <span className="meta-item">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M8 14s4.5-3.9 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 10.1 8 14 8 14Z" />
                <circle cx="8" cy="6.5" r="1.5" />
              </svg>
              <span>{job.city}</span>
            </span>
          )}
          {job.experience && (
            <span className="meta-badge">{job.experience}</span>
          )}
          {job.job_type && (
            <span className="meta-item">{job.job_type}</span>
          )}
          {job.salary && (
            <span className="meta-item">{job.salary}</span>
          )}
        </div>

        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="job-link"
            aria-label={`View ${job.title} at ${job.company}`}
          >
            <span>View post</span>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5 11 11 5M6.5 5H11v4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        )}
      </div>

      {job.description && (
        <p className="job-description">{job.description}</p>
      )}
    </article>
  );
}
