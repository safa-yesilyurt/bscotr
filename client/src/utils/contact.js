import districtsByCity from '../data/turkey-districts.json';

export const TURKISH_CITIES = [
  ...Object.keys(districtsByCity).sort((a, b) => a.localeCompare(b, 'tr-TR')),
];

export function normalizeCity(value) {
  const city = TURKISH_CITIES.find(
    (candidate) => candidate.toLocaleLowerCase('tr-TR') === value.trim().toLocaleLowerCase('tr-TR')
  );
  return city || '';
}

export function getDistricts(city) {
  const normalizedCity = normalizeCity(city);
  return normalizedCity
    ? [...(districtsByCity[normalizedCity] || [])].sort((a, b) => a.localeCompare(b, 'tr-TR'))
    : [];
}

export function normalizeDistrict(city, value) {
  const district = getDistricts(city).find(
    (candidate) => candidate.toLocaleLowerCase('tr-TR') === value.trim().toLocaleLowerCase('tr-TR')
  );
  return district || '';
}
