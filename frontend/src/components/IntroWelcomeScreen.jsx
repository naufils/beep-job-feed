import { BrandMark } from "./BrandMark";

export function IntroWelcomeScreen({
  totalCount,
  hasInProgressOnboarding,
  inProgressStep,
  onStartTuning,
  onResumeTuning,
  onExploreWithoutSetup,
}) {
  return (
    <div className="intro-screen">
      <div className="intro-container">
        <header className="intro-topbar">
          <div className="brand-lockup">
            <BrandMark size={34} variant="light" />
            <span className="brand-wordmark">Beep</span>
          </div>
          {totalCount > 0 && (
            <span className="live-badge">{totalCount} live openings</span>
          )}
        </header>

        <main className="intro-main">
          <span className="intro-pill">Built for freshers &amp; early careers</span>
          <h1 className="intro-title">
            Skip noisy portals. Find real first-job openings.
          </h1>
          <p className="intro-copy">
            Every listing in Beep comes straight from official company career portals—with transparent eligibility and direct application links.
          </p>

          <ul className="intro-points">
            <li>
              <span className="intro-point-dot" aria-hidden="true" />
              <div>
                <strong>Verified official sources</strong>
                <span>Pulled from Greenhouse, Lever, Ashby, and SmartRecruiters boards.</span>
              </div>
            </li>
            <li>
              <span className="intro-point-dot" aria-hidden="true" />
              <div>
                <strong>No forced accounts or spam</strong>
                <span>Browse, save, and tune your feed locally without signing up.</span>
              </div>
            </li>
            <li>
              <span className="intro-point-dot" aria-hidden="true" />
              <div>
                <strong>Direct career-page apply</strong>
                <span>Review real requirements first, then apply directly on the employer site.</span>
              </div>
            </li>
          </ul>

          <div className="intro-actions">
            {hasInProgressOnboarding ? (
              <>
                <button
                  type="button"
                  onClick={onResumeTuning}
                  className="btn-lime-cta"
                >
                  <span>Resume setup (Step {inProgressStep} of 4)</span>
                  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    <path d="M4 9h10m-4-4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={onStartTuning}
                  className="btn-secondary-full"
                >
                  Start tuning over
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStartTuning}
                className="btn-lime-cta"
              >
                <span>Tune my job feed</span>
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path d="M4 9h10m-4-4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}

            <button
              type="button"
              onClick={onExploreWithoutSetup}
              className="intro-secondary-link"
            >
              Explore all opportunities without setup
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
