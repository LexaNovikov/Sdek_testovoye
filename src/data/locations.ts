import type { PickupPoint } from './registry';

export interface CountryOption {
  code: string;
  name: string;
}

const countryNames = new Intl.DisplayNames(['ru'], { type: 'region' });

export const getCountryCode = (point: PickupPoint) => point.countryCode ?? 'unknown';

export function getCountryName(code: string): string {
  if (code === 'unknown') return 'Страна не указана';
  if (code === 'AB') return 'Абхазия';
  return countryNames.of(code) ?? code;
}

export function getCountries(points: PickupPoint[]): CountryOption[] {
  return [...new Set(points.map(getCountryCode))]
    .map((code) => ({
      code,
      name: getCountryName(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}
