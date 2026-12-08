import { useEffect } from "react";
import { BrandMark } from "./BrandMark";

export function SplashScreen({ totalCount, ready, onContinue }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onContinue();
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <div className="splash-screen" role="dialog" aria-label="Welcome to Beep">
      <div className="splash-glow" aria-hidden="true" />
      <div className="splash-inner">
        <div className="splash-emblem">
          <span className="splash-ring" aria-hidden="true" />
          <BrandMark size={64} variant="dark" />
        </div>

        <div className="splash-brand">
          <span className="splash-wordmark">Beep</span>
          <p className="splash-tagline">
            First-job roles, straight from company teams.
          </p>
        </div>

        <div className="splash-status" aria-live="polite">
          <span className="splash-dot" aria-hidden="true" />
          <span>
            {ready && totalCount > 0
              ? `${totalCount} verified career-page openings ready`
              : "Connecting to official company boards"}
          </span>
        </div>

        <div className="splash-progress" aria-hidden="true">
          <span className="splash-progress-fill" />
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="splash-skip"
        >
          Enter job feed
        </button>
      </div>
    </div>
  );
}
