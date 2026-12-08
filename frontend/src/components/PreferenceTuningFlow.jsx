import { useMemo } from "react";
import { extractSkillOptions, matchJobsToPreferences } from "../lib/feed";
import { BrandMark } from "./BrandMark";

const ROLE_OPTIONS = [
  { id: "engineering", label: "Engineering & Dev" },
  { id: "analytics", label: "Data & Analytics" },
  { id: "marketing", label: "Marketing & Content" },
  { id: "operations", label: "Operations & Support" },
  { id: "product-design", label: "Product & Design" },
];

const EXPERIENCE_STAGES = [
  { id: "internship-newgrad", label: "Student / Internship & New Grad" },
  { id: "fresher", label: "Fresher / 0–1 yr & Entry" },
  { id: "early-career", label: "Early Career (0–2+ yrs)" },
  { id: "all", label: "Show all early-career levels" },
];

const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

const EDUCATION_OPTIONS = [
  { id: "", label: "Prefer not to say" },
  { id: "student", label: "Currently pursuing degree" },
  { id: "graduate", label: "Recent graduate" },
];

function toggleValue(list, value) {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export function PreferenceTuningFlow({
  prefs,
  allJobs,
  cities,
  step,
  onChangePrefs,
  onChangeStep,
  onConfirm,
  onExitToExplore,
}) {
  const skillOptions = useMemo(() => extractSkillOptions(allJobs).slice(0, 12), [allJobs]);

  const previewCount = useMemo(() => {
    return matchJobsToPreferences(allJobs, { ...prefs, status: "completed" }).length;
  }, [allJobs, prefs]);

  const isConfirmStep = step === 5;
  const progressPct = isConfirmStep ? 100 : (step / 4) * 100;

  return (
    <div className="tuning-screen">
      <div className="tuning-container">
        <header className="tuning-header">
          <div className="tuning-nav">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => onChangeStep(step - 1)}
                className="back-btn"
              >
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M11.5 4.5 6.5 9l5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Back</span>
              </button>
            ) : (
              <div className="brand-lockup">
                <BrandMark size={28} variant="light" />
                <span className="brand-wordmark">Beep</span>
              </div>
            )}

            <button
              type="button"
              onClick={onExitToExplore}
              className="welcome-skip"
            >
              Explore without setup
            </button>
          </div>

          <div className="progress-wrap">
            <div className="progress-track" aria-hidden="true">
              <span className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="progress-label">
              {isConfirmStep ? "Review & confirm" : `Step ${step} of 4`}
            </span>
          </div>
        </header>

        <main className="tuning-main">
          {step === 1 && (
            <section aria-labelledby="tune-step-1">
              <h1 id="tune-step-1" className="tuning-title">
                Which career tracks interest you?
              </h1>
              <p className="tuning-why">
                Why we ask: Pick one or multiple tracks so relevant roles surface first—or skip if you’re exploring openly.
              </p>

              <div className="tuning-chips">
                {ROLE_OPTIONS.map((role) => {
                  const selected = prefs.roles.includes(role.id);
                  return (
                    <button
                      key={role.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onChangePrefs({ ...prefs, roles: toggleValue(prefs.roles, role.id) })
                      }
                      className={`choice-chip${selected ? " is-selected" : ""}`}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="tune-step-2">
              <h1 id="tune-step-2" className="tuning-title">
                Where would you like to work?
              </h1>
              <p className="tuning-why">
                Why we ask: Helps prioritize nearby offices and remote openings. Select multiple cities or indicate if you can relocate.
              </p>

              <div className="tuning-chips">
                {cities.map((city) => {
                  const selected = prefs.cities.includes(city);
                  return (
                    <button
                      key={city}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onChangePrefs({ ...prefs, cities: toggleValue(prefs.cities, city) })
                      }
                      className={`choice-chip${selected ? " is-selected" : ""}`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={prefs.relocate}
                onClick={() => onChangePrefs({ ...prefs, relocate: !prefs.relocate })}
                className={`relocate-card${prefs.relocate ? " is-on" : ""}`}
              >
                <div>
                  <strong>Open to relocating across India</strong>
                  <span>Include openings from other cities alongside my picks.</span>
                </div>
                <span className="toggle-pill" aria-hidden="true">
                  <span className="toggle-knob" />
                </span>
              </button>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="tune-step-3">
              <h1 id="tune-step-3" className="tuning-title">
                Your experience &amp; work style
              </h1>
              <p className="tuning-why">
                Why we ask: Ensures we match your eligibility accurately—without hiding roles where employers didn’t state strict year cutoffs.
              </p>

              <div className="tuning-subsection">
                <h2 className="tuning-subtitle">Current stage</h2>
                <div className="tuning-chips">
                  {EXPERIENCE_STAGES.map((stage) => {
                    const selected = prefs.experienceStage === stage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onChangePrefs({ ...prefs, experienceStage: stage.id })
                        }
                        className={`choice-chip${selected ? " is-selected" : ""}`}
                      >
                        {stage.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="tuning-subsection">
                <h2 className="tuning-subtitle">Work arrangement (optional)</h2>
                <div className="tuning-chips">
                  {WORK_MODES.map((mode) => {
                    const selected = prefs.workModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onChangePrefs({
                            ...prefs,
                            workModes: toggleValue(prefs.workModes, mode),
                          })
                        }
                        className={`choice-chip${selected ? " is-selected" : ""}`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="tuning-subsection">
                <h2 className="tuning-subtitle">Education context (optional)</h2>
                <div className="tuning-chips">
                  {EDUCATION_OPTIONS.map((edu) => {
                    const selected = prefs.education === edu.id;
                    return (
                      <button
                        key={edu.id || "none"}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChangePrefs({ ...prefs, education: edu.id })}
                        className={`choice-chip${selected ? " is-selected" : ""}`}
                      >
                        {edu.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {step === 4 && (
            <section aria-labelledby="tune-step-4">
              <h1 id="tune-step-4" className="tuning-title">
                Skills &amp; interests
              </h1>
              <p className="tuning-why">
                Why we ask: Roles mentioning your skills rank higher in your feed. Only skills found in verified live postings are shown here.
              </p>

              <div className="tuning-chips">
                {skillOptions.map(({ skill }) => {
                  const selected = prefs.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onChangePrefs({ ...prefs, skills: toggleValue(prefs.skills, skill) })
                      }
                      className={`choice-chip${selected ? " is-selected" : ""}`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <div className="tuning-note-box">
                <strong>About compensation</strong>
                <p>
                  Most companies in our live Greenhouse, Lever, and SmartRecruiters feeds omit pay ranges. Beep shows verified compensation whenever disclosed rather than guessing salary expectations.
                </p>
              </div>
            </section>
          )}

          {isConfirmStep && (
            <section aria-labelledby="tune-step-5">
              <h1 id="tune-step-5" className="tuning-title">
                Ready to tune your feed
              </h1>
              <p className="tuning-why">
                Review your preferences below. You can adjust or reset them anytime from the Preferences tab.
              </p>

              <div className="confirm-card">
                <div className="confirm-row">
                  <div>
                    <span className="confirm-label">Tracks</span>
                    <strong className="confirm-value">
                      {prefs.roles.length > 0
                        ? prefs.roles
                            .map((id) => ROLE_OPTIONS.find((r) => r.id === id)?.label || id)
                            .join(", ")
                        : "Open to all tracks"}
                    </strong>
                  </div>
                  <button type="button" onClick={() => onChangeStep(1)} className="edit-link">
                    Edit
                  </button>
                </div>

                <div className="confirm-row">
                  <div>
                    <span className="confirm-label">Locations</span>
                    <strong className="confirm-value">
                      {prefs.relocate
                        ? "Open to relocating across India"
                        : prefs.cities.length > 0
                        ? prefs.cities.join(", ")
                        : "All cities & Remote"}
                    </strong>
                  </div>
                  <button type="button" onClick={() => onChangeStep(2)} className="edit-link">
                    Edit
                  </button>
                </div>

                <div className="confirm-row">
                  <div>
                    <span className="confirm-label">Eligibility &amp; Work mode</span>
                    <strong className="confirm-value">
                      {EXPERIENCE_STAGES.find((s) => s.id === prefs.experienceStage)?.label}
                      {prefs.workModes.length > 0 ? ` · ${prefs.workModes.join(", ")}` : " · Any work mode"}
                    </strong>
                  </div>
                  <button type="button" onClick={() => onChangeStep(3)} className="edit-link">
                    Edit
                  </button>
                </div>

                <div className="confirm-row">
                  <div>
                    <span className="confirm-label">Skills</span>
                    <strong className="confirm-value">
                      {prefs.skills.length > 0 ? prefs.skills.join(", ") : "None specified"}
                    </strong>
                  </div>
                  <button type="button" onClick={() => onChangeStep(4)} className="edit-link">
                    Edit
                  </button>
                </div>
              </div>

              <div className="confirm-match-banner">
                <strong>
                  {previewCount > 0
                    ? `${previewCount} verified ${previewCount === 1 ? "role matches" : "roles match"} your preferences`
                    : "No exact match yet—your feed will include close alternatives so you can adjust filters easily"}
                </strong>
              </div>
            </section>
          )}
        </main>

        <footer className="tuning-footer">
          {!isConfirmStep ? (
            <div className="tuning-footer-actions">
              <button
                type="button"
                onClick={() => onChangeStep(step + 1)}
                className="btn-ghost-md"
              >
                Skip step
              </button>
              <button
                type="button"
                onClick={() => onChangeStep(step + 1)}
                className="btn-lime-cta tuning-next-btn"
              >
                <span>{step === 4 ? "Review preferences" : "Continue"}</span>
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path d="M4 9h10m-4-4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          ) : (
            <button type="button" onClick={onConfirm} className="btn-lime-cta">
              <span>Confirm &amp; build my feed</span>
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M4 9h10m-4-4 4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
