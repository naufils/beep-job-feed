export function CityFilter({ cities, selectedCity, onSelectCity }) {
  const options = ["", ...cities];

  return (
    <div className="filter-group" role="group" aria-label="Filter jobs by city">
      <div className="chip-grid">
        {options.map((city) => {
          const isAll = city === "";
          const isSelected = selectedCity === city;
          return (
            <button
              key={city || "all"}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCity(isSelected && !isAll ? "" : city)}
              className={`filter-chip${isSelected ? " is-active" : ""}`}
            >
              {isAll ? "All cities" : city}
            </button>
          );
        })}
      </div>
    </div>
  );
}
