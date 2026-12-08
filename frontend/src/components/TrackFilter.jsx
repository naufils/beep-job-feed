export const TRACK_OPTIONS = [
  { id: "", label: "All tracks" },
  { id: "internship-newgrad", label: "Intern & New Grad" },
  { id: "engineering", label: "Engineering" },
  { id: "analytics", label: "Analytics" },
  { id: "marketing", label: "Marketing" },
  { id: "operations", label: "Operations" },
];

export function TrackFilter({
  selectedTrack,
  fresherOnly,
  onSelectTrack,
  onToggleFresherOnly,
}) {
  return (
    <div className="track-bar">
      <div className="track-chips" role="group" aria-label="Filter jobs by track">
        {TRACK_OPTIONS.map((track) => {
          const isSelected = selectedTrack === track.id;
          return (
            <button
              key={track.id || "all"}
              type="button"
              aria-pressed={isSelected}
              onClick={() =>
                onSelectTrack(isSelected && track.id !== "" ? "" : track.id)
              }
              className={`track-chip${isSelected ? " is-active" : ""}`}
            >
              {track.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={fresherOnly}
        onClick={() => onToggleFresherOnly(!fresherOnly)}
        className={`eligibility-switch${fresherOnly ? " is-on" : ""}`}
      >
        <span className="switch-dot" aria-hidden="true" />
        <span>0–1 yr &amp; entry only</span>
      </button>
    </div>
  );
}
