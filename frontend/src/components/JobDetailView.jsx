import { useEffect } from "react";
import { CompanyAvatar } from "./BrandMark";
import { formatPostedDate, getExperienceTone } from "./JobCard";

function getDisplayHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function JobDetailView({ job, onBack, onApply }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [job?.id]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onBack();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onBack]);

  const formattedDate = formatPostedDate(job.posted_on);
  const expTone = getExperienceTone(job.experience);
  const officialHost = getDisplayHost(job.url);

  return (
    <div className="detail-shell">
      <div className="detail-topbar">
        <div className="detail-topbar-inner">
          <button type="button" onClick={onBack} className="back-btn">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M11.5 4.5 6.5 9l5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Back to feed</span>
          </button>

          {job.source_ats && (
            <span className="verified-pill">
              Official {job.source_ats} listing
            </span>
          )}
        </div>
      </div>

      <main className="detail-main">
        <header className="detail-header">
          <div className="detail-company-row">
            <CompanyAvatar company={job.company} domain={job.company_domain} size={52} />
            <div>
              <p className="detail-company-name">{job.company}</p>
              <p className="detail-company-domain">
                {job.company_domain || officialHost}
                {formattedDate ? ` · Updated ${formattedDate}` : ""}
              </p>
            </div>
          </div>

          <h1 className="detail-title">{job.title}</h1>

          <div className="detail-badges">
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
            {job.job_type && <span className="meta-badge">{job.job_type}</span>}
          </div>
        </header>

        <section className="detail-facts-grid" aria-label="Role summary">
          <div className="fact-cell">
            <span className="fact-label">Location</span>
            <strong className="fact-value">{job.location_raw || job.city || "Not specified"}</strong>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Experience</span>
            <strong className="fact-value">{job.experience || "Not specified"}</strong>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Department</span>
            <strong className="fact-value">{job.department || "General"}</strong>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Compensation</span>
            <strong className="fact-value">
              {job.salary || "Not disclosed in official listing"}
            </strong>
          </div>
        </section>

        <section className="detail-section" aria-labelledby="role-highlights-heading">
          <h2 id="role-highlights-heading" className="detail-section-title">
            What this role covers
          </h2>
          {Array.isArray(job.highlights) && job.highlights.length > 0 ? (
            <ul className="detail-list">
              {job.highlights.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : job.description_preview ? (
            <p className="detail-copy">{job.description_preview}</p>
          ) : (
            <p className="detail-copy">
              Full responsibilities are listed on {job.company}’s official application page.
            </p>
          )}
        </section>

        <section className="detail-authenticity-note">
          <p>
            <strong>Direct official link:</strong> Beep links straight to{" "}
            <code>{officialHost || "the company career portal"}</code> without intermediary forms or recruiter markups.
          </p>
        </section>
      </main>

      {job.url && (
        <div className="detail-sticky-bar">
          <div className="detail-sticky-inner">
            <div className="detail-sticky-info">
              <span className="detail-sticky-company">{job.company}</span>
              <span className="detail-sticky-role">{job.title}</span>
            </div>
            <button
              type="button"
              onClick={() => onApply(job)}
              className="btn-lime-cta detail-apply-btn"
            >
              <span>Apply on {job.company}</span>
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M5.5 12.5 12.5 5.5M7 5.5h5.5V11" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
