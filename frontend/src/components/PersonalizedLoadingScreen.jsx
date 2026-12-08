import { useEffect, useState } from "react";
import { BrandMark } from "./BrandMark";

export function PersonalizedLoadingScreen({ prefs, onComplete }) {
  const [tookLonger, setTookLonger] = useState(false);

  useEffect(() => {
    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 900);
    const slowTimer = window.setTimeout(() => {
      setTookLonger(true);
    }, 2500);

    return () => {
      window.clearTimeout(doneTimer);
      window.clearTimeout(slowTimer);
    };
  }, [onComplete]);

  const contextParts = [];
  if (prefs?.cities?.length > 0 && !prefs.relocate) {
    contextParts.push(prefs.cities.slice(0, 2).join(", "));
  }
  if (prefs?.roles?.length > 0) {
    contextParts.push(prefs.roles.slice(0, 2).join(" & "));
  }
  const summary =
    contextParts.length > 0
      ? `Matching verified postings for ${contextParts.join(" · ")}`
      : "Preparing your curated early-career feed";

  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-card">
        <div className="loading-mark-wrap">
          <span className="loading-pulse" aria-hidden="true" />
          <BrandMark size={52} variant="light" />
        </div>
        <h1 className="loading-title">Personalizing your Beep feed</h1>
        <p className="loading-copy">{summary}</p>
        <div className="loading-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        {tookLonger && (
          <button type="button" onClick={onComplete} className="btn-secondary-md">
            Open feed now
          </button>
        )}
      </div>
    </div>
  );
}
