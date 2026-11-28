import type { CountryOption } from '../data/locations';

export interface LocationFiltersProps {
  countries: CountryOption[];
  cities: string[];
  countryCode: string;
  city: string;
  disabled: boolean;
  onCountryChange: (value: string) => void;
  onCityChange: (value: string) => void;
}

export default function LocationFilters({
  countries,
  cities,
  countryCode,
  city,
  disabled,
  onCountryChange,
  onCityChange,
}: LocationFiltersProps) {
  return (
    <div className="location-filters">
      <label>
        <span>Страна</span>
        <div className="select-field">
          <select
            value={countryCode}
            disabled={disabled}
            onChange={(event) => onCountryChange(event.target.value)}
          >
            <option value="">Все страны</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </label>
      <label>
        <span>Город</span>
        <div className="select-field">
          <select
            value={city}
            disabled={disabled || !countryCode}
            onChange={(event) => onCityChange(event.target.value)}
          >
            <option value="">{countryCode ? 'Все города' : 'Сначала выберите страну'}</option>
            {cities.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </label>
    </div>
  );
}
