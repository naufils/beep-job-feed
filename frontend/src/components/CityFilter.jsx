export function CityFilter({ cities, selectedCity, onSelectCity }) {
  const options = ["", ...cities];

  return (
    <div className="city-filter" role="group" aria-label="Filter jobs by city">
      <div className="city-list">
        {options.map((city) => {
          const isAll = city === "";
          const isSelected = selectedCity === city;
          return (
            <button
              key={city || "all"}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCity(isSelected && !isAll ? "" : city)}
              className={`city-chip${isSelected ? " is-active" : ""}`}
            >
              {isAll ? "All cities" : city}
            </button>
          );
        })}
      </div>
    </div>
  );
}
