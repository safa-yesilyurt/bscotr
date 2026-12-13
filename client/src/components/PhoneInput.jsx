import { useEffect, useMemo, useState } from 'react';
import SearchableSelect from './SearchableSelect';

const COMMON_CALLING_CODES = [
  ['+90', 'Türkiye'], ['+1', 'ABD / Kanada'], ['+44', 'Birleşik Krallık'],
  ['+49', 'Almanya'], ['+33', 'Fransa'], ['+31', 'Hollanda'], ['+39', 'İtalya'],
  ['+34', 'İspanya'], ['+41', 'İsviçre'], ['+43', 'Avusturya'],
  ['+46', 'İsveç'], ['+47', 'Norveç'], ['+45', 'Danimarka'],
  ['+48', 'Polonya'], ['+7', 'Rusya / Kazakistan'], ['+20', 'Mısır'],
  ['+30', 'Yunanistan'], ['+40', 'Romanya'], ['+351', 'Portekiz'],
  ['+353', 'İrlanda'], ['+61', 'Avustralya'], ['+81', 'Japonya'],
  ['+82', 'Güney Kore'], ['+86', 'Çin'], ['+91', 'Hindistan'],
  ['+971', 'Birleşik Arap Emirlikleri'], ['+966', 'Suudi Arabistan'],
];

const COUNTRY_OPTIONS = COMMON_CALLING_CODES.map(([code, country]) => `${country} (${code})`);

export function splitPhoneNumber(phone = '') {
  if (!phone.startsWith('+')) return { countryCode: '+90', number: phone.replace(/\D/g, '') };
  const digits = phone.slice(1).replace(/\D/g, '');
  const match = COMMON_CALLING_CODES
    .map(([code]) => code)
    .sort((a, b) => b.length - a.length)
    .find((code) => digits.startsWith(code.slice(1)));
  if (!match) return { countryCode: `+${digits.slice(0, Math.min(3, digits.length))}`, number: digits.slice(3) };
  return { countryCode: match, number: digits.slice(match.length - 1) };
}

export function composePhoneNumber(countryCode, number) {
  const code = countryCode.replace(/[^\d]/g, '');
  const digits = number.replace(/\D/g, '');
  return code && digits ? `+${code}${digits}` : '';
}

export function isValidPhoneNumber(value) {
  return /^\+[1-9]\d{7,14}$/.test(value)
    && (!value.startsWith('+90') || value.length === 13);
}

function normalizeLocalNumber(countryCode, digits) {
  return countryCode === '+90' && digits.length === 11 && digits.startsWith('0')
    ? digits.slice(1)
    : digits;
}

export function normalizePhoneNumber(value = '') {
  const { countryCode, number } = splitPhoneNumber(value);
  return composePhoneNumber(countryCode, normalizeLocalNumber(countryCode, number));
}

export default function PhoneInput({ value, onChange, disabled = false, invalid = false }) {
  const [countryCode, setCountryCode] = useState(() => splitPhoneNumber(value).countryCode);
  const [number, setNumber] = useState(() => splitPhoneNumber(value).number);
  const parsed = useMemo(() => splitPhoneNumber(value), [value]);
  const countryOption = COMMON_CALLING_CODES.find(([code]) => code === countryCode);
  const selectedCountry = countryOption
    ? `${countryOption[1]} (${countryOption[0]})`
    : `Diğer (${countryCode})`;
  const options = countryOption ? COUNTRY_OPTIONS : [...COUNTRY_OPTIONS, selectedCountry];

  useEffect(() => {
    setCountryCode(parsed.countryCode);
    setNumber(parsed.number);
  }, [parsed.countryCode, parsed.number]);

  function updateCountry(option) {
    const nextCode = COMMON_CALLING_CODES.find(([, country]) => option.startsWith(`${country} (`))?.[0]
      || option.match(/\((\+\d+)\)$/)?.[1];
    if (!nextCode) return;
    const nextNumber = normalizeLocalNumber(nextCode, number);
    setCountryCode(nextCode);
    setNumber(nextNumber);
    onChange(composePhoneNumber(nextCode, nextNumber));
  }

  function updateNumber(nextNumber) {
    const digits = nextNumber.replace(/\D/g, '').slice(0, 14);
    setNumber(digits);
    onChange(composePhoneNumber(countryCode, digits));
  }

  return (
    <div className="phone-field">
      <div className={`phone-field-inputs${invalid ? ' is-invalid' : ''}`}>
        <div className="phone-country">
          <SearchableSelect
            label="Ülke kodu"
            value={selectedCountry}
            options={options}
            placeholder="Ülke seçin..."
            disabled={disabled}
            hideLabel
            openOnFocus={false}
            onChange={updateCountry}
          />
        </div>
        <input
          type="tel"
          aria-label="Telefon numarası"
          aria-invalid={invalid}
          autoComplete="tel-national"
          inputMode="tel"
          maxLength={14}
          placeholder="Telefon numaranız"
          value={number}
          disabled={disabled}
          onChange={(event) => updateNumber(event.target.value)}
          onBlur={() => {
            const normalizedNumber = normalizeLocalNumber(countryCode, number);
            if (normalizedNumber !== number) {
              setNumber(normalizedNumber);
              onChange(composePhoneNumber(countryCode, normalizedNumber));
            }
          }}
        />
      </div>
    </div>
  );
}
