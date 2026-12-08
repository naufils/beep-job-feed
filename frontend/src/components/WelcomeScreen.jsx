import { BrandMark } from "./BrandMark";

const QUICK_TRACKS = [
  { id: "", label: "All tracks" },
  { id: "internship-newgrad", label: "Internship & New Grad" },
  { id: "engineering", label: "Engineering" },
  { id: "analytics", label: "Analytics" },
  { id: "marketing", label: "Marketing" },
  { id: "operations", label: "Operations" },
];

export function WelcomeScreen({
  cities,
  selectedCity,
  selectedTrack,
  matchCount,
  onSelectCity,
  onSelectTrack,
  onStart,
  onSkip,
}) {
  const cityChoices = ["", ...cities];
  const ctaLabel =
    matchCount > 0
      ? `Show ${matchCount} ${matchCount === 1 ? "matching role" : "matching roles"}`
      : "Browse all roles";

  return (
    <div className="welcome-screen">
      <div className="welcome-container">
        <header className="welcome-header">
          <div className="brand-lockup">
            <BrandMark size={34} variant="light" />
            <span className="brand-wordmark">Beep</span>
          </div>
          <button type="button" onClick={onSkip} className="welcome-skip">
            Skip setup
          </button>
        </header>

        <main className="welcome-main">
          <p className="welcome-eyebrow">Direct career discovery</p>
          <h1 className="welcome-title">
            Find early-career roles without portal clutter
          </h1>
          <p className="welcome-copy">
            Every role links directly to the company’s official career page—no sign-up walls, no recycled listings.
          </p>

          <section className="welcome-step" aria-labelledby="welcome-city-heading">
            <h2 id="welcome-city-heading" className="welcome-step-title">
              1. Pick your city
            </h2>
            <div className="welcome-chips">
              {cityChoices.map((city) => {
                const isAll = city === "";
                const isSelected = selectedCity === city;
                return (
                  <button
                    key={city || "all"}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectCity(city)}
                    className={`choice-chip${isSelected ? " is-selected" : ""}`}
                  >
                    {isAll ? "All cities" : city}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="welcome-step" aria-labelledby="welcome-track-heading">
            <h2 id="welcome-track-heading" className="welcome-step-title">
              2. Choose a role focus
            </h2>
            <div className="welcome-chips">
              {QUICK_TRACKS.map((track) => {
                const isSelected = selectedTrack === track.id;
                return (
                  <button
                    key={track.id || "all"}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectTrack(track.id)}
                    className={`choice-chip${isSelected ? " is-selected" : ""}`}
                  >
                    {track.label}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="welcome-actions">
            <button type="button" onClick={onStart} className="btn-lime-cta">
              <span>{ctaLabel}</span>
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M4 9h10m-4-4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
