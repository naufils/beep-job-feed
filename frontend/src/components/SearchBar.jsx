export function SearchBar({ value, onChange, onClear, autoFocus = false }) {
  return (
    <div className="search-field">
      <label htmlFor="job-search-input" className="sr-only">
        Search roles, companies, or skills
      </label>
      <span className="search-icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="8.75" cy="8.75" r="5.75" />
          <path d="m13.2 13.2 3.8 3.8" strokeLinecap="round" />
        </svg>
      </span>
      <input
        id="job-search-input"
        type="text"
        inputMode="search"
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search role, skill, or company"
        className="search-input"
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          className="search-clear"
          aria-label="Clear search query"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5.5 5.5 14.5 14.5M14.5 5.5 5.5 14.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}
