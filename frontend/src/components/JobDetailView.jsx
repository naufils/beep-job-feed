import { useEffect, useMemo, useState } from "react";
import { getSimilarJobs } from "../lib/feed";
import { CompanyAvatar } from "./BrandMark";
import { formatActivityStatus, formatPostedDate, getExperienceTone, JobCard } from "./JobCard";

function getDisplayHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function isSafeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function JobDetailView({
  job,
  allJobs,
  isSaved,
  activityStatus,
  savedMap,
  activityMap,
  onToggleSave,
  onSelectJob,
  onBack,
  onApply,
}) {
  const [shareState, setShareState] = useState("idle");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setShareState("idle");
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

  const similarJobs = useMemo(
    () => getSimilarJobs(job, allJobs, 3),
    [job, allJobs]
  );

  const formattedDate = formatPostedDate(job.posted_on);
  const expTone = getExperienceTone(job.experience);
  const officialHost = getDisplayHost(job.url);
  const hasValidUrl = isSafeHttpUrl(job.url);
  const statusLabel = formatActivityStatus(activityStatus);

  async function handleShare() {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${job.title} at ${job.company}`,
      text: `Check out ${job.title} (${job.city}) at ${job.company} via Beep.`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareState("shared");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareState("copied");
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }

    window.setTimeout(() => setShareState("idle"), 2000);
  }

  return (
    <div className="detail-shell">
      <div className="detail-topbar">
        <div className="detail-topbar-inner">
          <button type="button" onClick={onBack} className="back-btn">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M11.5 4.5 6.5 9l5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Back</span>
          </button>

          <div className="detail-topbar-actions">
            <button
              type="button"
              onClick={handleShare}
              className="btn-ghost-sm"
              aria-label={`Share ${job.title}`}
            >
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" width="15" height="15" aria-hidden="true">
                <circle cx="13.5" cy="4" r="2" />
                <circle cx="4.5" cy="9" r="2" />
                <circle cx="13.5" cy="14" r="2" />
                <path d="m6.3 8 5.4-3m-5.4 5 5.4 3" />
              </svg>
              <span>
                {shareState === "copied"
                  ? "Link copied"
                  : shareState === "shared"
                  ? "Shared"
                  : "Share"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(job)}
              aria-pressed={isSaved}
              className={`btn-ghost-sm${isSaved ? " is-saved-btn" : ""}`}
            >
              <svg viewBox="0 0 20 20" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" width="15" height="15" aria-hidden="true">
                <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5v12.2l-5-3-5 3V4.5Z" strokeLinejoin="round" />
              </svg>
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>
          </div>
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
            {job.work_mode && <span className="meta-badge">{job.work_mode}</span>}
            {job.job_type && <span className="meta-badge">{job.job_type}</span>}
            {statusLabel && (
              <span className={`activity-pill status-${activityStatus}`}>{statusLabel}</span>
            )}
          </div>
        </header>

        <section className="detail-facts-grid" aria-label="Role summary">
          <div className="fact-cell">
            <span className="fact-label">Official location</span>
            <strong className="fact-value">{job.location_raw || job.city || "Not specified"}</strong>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Experience eligibility</span>
            <strong className="fact-value">{job.experience || "Not specified"}</strong>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Work arrangement</span>
            <strong className="fact-value">
              {job.work_mode || "Not specified in official post"}
            </strong>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Compensation</span>
            <strong className="fact-value">
              {job.salary || "Not disclosed in official listing"}
            </strong>
          </div>
          {job.department && (
            <div className="fact-cell">
              <span className="fact-label">Department</span>
              <strong className="fact-value">{job.department}</strong>
            </div>
          )}
          {job.source_ats && (
            <div className="fact-cell">
              <span className="fact-label">Source career board</span>
              <strong className="fact-value">Official {job.source_ats}</strong>
            </div>
          )}
        </section>

        {Array.isArray(job.skills) && job.skills.length > 0 && (
          <section className="detail-section" aria-labelledby="role-skills-heading">
            <h2 id="role-skills-heading" className="detail-section-title">
              Skills mentioned in listing
            </h2>
            <div className="detail-skills">
              {job.skills.map((sk) => (
                <span key={sk} className="skill-pill">
                  {sk}
                </span>
              ))}
            </div>
          </section>
        )}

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
            <strong>Direct official destination:</strong>{" "}
            {hasValidUrl ? (
              <>
                Applying takes you straight to <code>{officialHost}</code> without intermediary forms.
              </>
            ) : (
              "This listing does not provide a valid external application link."
            )}
          </p>
        </section>

        {similarJobs.length > 0 && (
          <section className="similar-section" aria-labelledby="similar-jobs-heading">
            <h2 id="similar-jobs-heading" className="detail-section-title">
              Similar opportunities
            </h2>
            <div className="job-list">
              {similarJobs.map((sim) => (
                <JobCard
                  key={sim.id}
                  job={sim}
                  isSaved={Boolean(savedMap?.[sim.id])}
                  activityStatus={activityMap?.[sim.id]?.status || ""}
                  onToggleSave={onToggleSave}
                  onSelectJob={onSelectJob}
                  onApply={onApply}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <div className="detail-sticky-bar">
        <div className="detail-sticky-inner">
          <div className="detail-sticky-info">
            <span className="detail-sticky-company">{job.company}</span>
            <span className="detail-sticky-role">{job.title}</span>
          </div>
          {hasValidUrl ? (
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
          ) : (
            <span className="invalid-link-note">Official link unavailable</span>
          )}
        </div>
      </div>
    </div>
  );
}
