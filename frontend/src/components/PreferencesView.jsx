import { useState } from "react";

const STAGE_LABELS = {
  all: "Show all early-career levels",
  "internship-newgrad": "Student / Internship & New Grad",
  fresher: "Fresher / 0–1 yr & Entry",
  "early-career": "Early Career (0–2+ yrs)",
};

const ROLE_LABELS = {
  engineering: "Engineering & Dev",
  analytics: "Data & Analytics",
  marketing: "Marketing & Content",
  operations: "Operations & Support",
  "product-design": "Product & Design",
};

export function PreferencesView({
  prefs,
  onStartGuidedTuning,
  onResetPrefs,
  onReplayIntro,
  onClearAllData,
}) {
  const [confirmClear, setConfirmClear] = useState(false);

  const hasConfigured = prefs.status === "completed";

  return (
    <div className="container">
      <header className="view-header">
        <h1 className="page-title">Profile &amp; preferences</h1>
        <p className="page-subtitle">
          Your feed preferences are stored locally on this device—no account required.
        </p>
      </header>

      <section className="pref-summary-card" aria-labelledby="pref-card-heading">
        <div className="pref-card-head">
          <div>
            <h2 id="pref-card-heading" className="pref-card-title">
              Discovery preferences
            </h2>
            <span className="pref-status-text">
              {hasConfigured
                ? "Active · Your Discover feed is tuned to these settings"
                : prefs.status === "in_progress"
                ? `In progress · Stopped at Step ${prefs.currentStep} of 4`
                : "Not configured · Showing unpersonalized feed"}
            </span>
          </div>
          <button type="button" onClick={onStartGuidedTuning} className="btn-ink-sm">
            {hasConfigured ? "Edit preferences" : "Tune feed"}
          </button>
        </div>

        <dl className="pref-list">
          <div className="pref-item">
            <dt>Desired tracks</dt>
            <dd>
              {prefs.roles.length > 0
                ? prefs.roles.map((r) => ROLE_LABELS[r] || r).join(", ")
                : "Open to all tracks"}
            </dd>
          </div>
          <div className="pref-item">
            <dt>Preferred locations</dt>
            <dd>
              {prefs.relocate
                ? "Open to relocating across India"
                : prefs.cities.length > 0
                ? prefs.cities.join(", ")
                : "All cities & Remote"}
            </dd>
          </div>
          <div className="pref-item">
            <dt>Experience stage</dt>
            <dd>{STAGE_LABELS[prefs.experienceStage] || STAGE_LABELS.all}</dd>
          </div>
          <div className="pref-item">
            <dt>Work arrangement</dt>
            <dd>{prefs.workModes.length > 0 ? prefs.workModes.join(", ") : "Any arrangement"}</dd>
          </div>
          <div className="pref-item">
            <dt>Skills</dt>
            <dd>{prefs.skills.length > 0 ? prefs.skills.join(", ") : "None selected"}</dd>
          </div>
        </dl>
      </section>

      <section className="settings-card" aria-labelledby="privacy-controls-heading">
        <h2 id="privacy-controls-heading" className="pref-card-title">
          App &amp; privacy controls
        </h2>
        <p className="settings-copy">
          Beep does not create server accounts, track resumes, or send marketing emails. Saved jobs, recent searches, and application activity live strictly in your browser storage.
        </p>

        <div className="settings-actions">
          <button type="button" onClick={onResetPrefs} className="btn-ghost-md">
            Reset preferences to default
          </button>
          <button type="button" onClick={onReplayIntro} className="btn-ghost-md">
            Replay welcome intro
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="btn-danger-outline"
            >
              Clear all local data
            </button>
          ) : (
            <div className="confirm-clear-box" role="alert">
              <span>Clear saved jobs, activity, recent searches, and preferences?</span>
              <div className="confirm-clear-btns">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClear(false);
                    onClearAllData();
                  }}
                  className="btn-danger-solid"
                >
                  Confirm clear all
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="btn-ghost-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
