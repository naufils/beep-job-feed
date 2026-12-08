import { useEffect } from "react";
import { BrandMark, CompanyAvatar } from "./BrandMark";

function getDomainFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function ApplyHandoffModal({ job, onClose }) {
  useEffect(() => {
    if (!job) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [job, onClose]);

  if (!job) return null;

  const destinationHost = getDomainFromUrl(job.url);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoff-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="handoff-sheet">
        <div className="handoff-logos" aria-hidden="true">
          <BrandMark size={40} variant="light" />
          <span className="handoff-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M5 12h14m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <CompanyAvatar company={job.company} domain={job.company_domain} size={40} />
        </div>

        <h2 id="handoff-title" className="handoff-title">
          Leaving Beep for {job.company}
        </h2>
        <p className="handoff-copy">
          You’ll complete your application for <strong>{job.title}</strong> directly on{" "}
          {job.company}’s official career site. This Beep tab stays open so you can return anytime.
        </p>

        <div className="handoff-url-box">
          <span className="handoff-url-label">Official destination</span>
          <span className="handoff-url-host">{destinationHost}</span>
          <span className="handoff-url-full">{job.url}</span>
        </div>

        <div className="handoff-actions">
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="btn-lime-cta handoff-continue"
          >
            <span>Continue to {job.company}</span>
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M5.5 12.5 12.5 5.5M7 5.5h5.5V11" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <button type="button" onClick={onClose} className="btn-secondary-full">
            Stay in Beep
          </button>
        </div>
      </div>
    </div>
  );
}
