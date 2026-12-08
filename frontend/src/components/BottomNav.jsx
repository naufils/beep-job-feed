const NAV_ITEMS = [
  { id: "discover", label: "Discover" },
  { id: "search", label: "Search" },
  { id: "saved", label: "Saved" },
  { id: "activity", label: "Activity" },
  { id: "preferences", label: "Profile" },
];

function NavIcon({ id }) {
  switch (id) {
    case "discover":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <rect x="3" y="3.5" width="14" height="5" rx="1.5" />
          <rect x="3" y="11.5" width="14" height="5" rx="1.5" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13.2 13.2 3.8 3.8" strokeLinecap="round" />
        </svg>
      );
    case "saved":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5v12.2l-5-3-5 3V4.5Z" strokeLinejoin="round" />
        </svg>
      );
    case "activity":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="m7.2 10.2 2 2 3.8-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="10" cy="6.8" r="2.8" />
          <path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" strokeLinecap="round" />
        </svg>
      );
  }
}

export function BottomNav({ activeTab, savedCount, activityCount, onChangeTab }) {
  return (
    <nav className="bottom-nav" aria-label="Primary app navigation">
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        const badge =
          item.id === "saved"
            ? savedCount
            : item.id === "activity"
            ? activityCount
            : 0;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => onChangeTab(item.id)}
            className={`bottom-nav-item${isActive ? " is-active" : ""}`}
          >
            <span className="bottom-nav-icon">
              <NavIcon id={item.id} />
              {badge > 0 && <span className="nav-badge">{badge}</span>}
            </span>
            <span className="bottom-nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function DesktopNav({ activeTab, savedCount, activityCount, onChangeTab }) {
  return (
    <nav className="desktop-nav" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        const badge =
          item.id === "saved"
            ? savedCount
            : item.id === "activity"
            ? activityCount
            : 0;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => onChangeTab(item.id)}
            className={`desktop-nav-item${isActive ? " is-active" : ""}`}
          >
            <span>{item.label}</span>
            {badge > 0 && <span className="desktop-nav-badge">{badge}</span>}
          </button>
        );
      })}
    </nav>
  );
}
