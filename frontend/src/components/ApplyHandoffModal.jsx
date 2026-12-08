import { useEffect } from "react";
import { BrandMark, CompanyAvatar } from "./BrandMark";

function getDomainFromUrl(url) {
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

export function ApplyHandoffModal({
  job,
  phase = "confirm", // "confirm" | "returned" | "confirmed_applied"
  onLaunchExternal,
  onMarkApplied,
  onSaveForLater,
  onExploreSimilar,
  onBackToFeed,
  onClose,
}) {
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
  const validUrl = isSafeHttpUrl(job.url);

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

        {phase === "confirm" && (
          <>
            <h2 id="handoff-title" className="handoff-title">
              Leaving Beep for {job.company}
            </h2>
            <p className="handoff-copy">
              You’ll complete your application for <strong>{job.title}</strong> directly on{" "}
              {job.company}’s official career site. Keep this tab open to return anytime.
            </p>

            {validUrl ? (
              <>
                <div className="handoff-url-box">
                  <span className="handoff-url-label">Official career destination</span>
                  <span className="handoff-url-host">{destinationHost}</span>
                  <span className="handoff-url-full">{job.url}</span>
                </div>

                <div className="handoff-actions">
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onLaunchExternal(job)}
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
              </>
            ) : (
              <>
                <div className="handoff-error-box">
                  This posting’s external URL could not be verified as a valid web link.
                </div>
                <button type="button" onClick={onClose} className="btn-secondary-full">
                  Close
                </button>
              </>
            )}
          </>
        )}

        {phase === "returned" && (
          <>
            <span className="handoff-status-tag">Redirected to {destinationHost}</span>
            <h2 id="handoff-title" className="handoff-title">
              Did you finish applying to {job.company}?
            </h2>
            <p className="handoff-copy">
              Beep cannot automatically verify submissions on external career portals. Let us know so your Activity tab stays accurate.
            </p>

            <div className="handoff-actions">
              <button
                type="button"
                onClick={() => onMarkApplied(job)}
                className="btn-lime-cta"
              >
                Yes, mark as applied
              </button>
              <button
                type="button"
                onClick={() => onSaveForLater(job)}
                className="btn-secondary-full"
              >
                Still deciding — save for later
              </button>
              <button
                type="button"
                onClick={onClose}
                className="intro-secondary-link"
              >
                Keep browsing feed
              </button>
            </div>
          </>
        )}

        {phase === "confirmed_applied" && (
          <>
            <span className="handoff-status-tag is-applied">Marked as applied (self-reported)</span>
            <h2 id="handoff-title" className="handoff-title">
              Logged in your Activity tab
            </h2>
            <p className="handoff-copy">
              Nice work taking the shot at <strong>{job.title}</strong>. Keep momentum going by checking similar roles while responses come in.
            </p>

            <div className="handoff-actions">
              <button
                type="button"
                onClick={() => onExploreSimilar(job)}
                className="btn-lime-cta"
              >
                Explore similar opportunities
              </button>
              <button
                type="button"
                onClick={onBackToFeed || onClose}
                className="btn-secondary-full"
              >
                Back to feed
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
