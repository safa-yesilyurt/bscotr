import { useEffect, useId, useMemo, useRef, useState } from 'react';

function fold(value) {
  return value.toLocaleLowerCase('tr-TR');
}

export default function SearchableSelect({
  label,
  value,
  options,
  placeholder,
  disabled = false,
  required = false,
  error = '',
  hideLabel = false,
  openOnFocus = true,
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputId = useId();
  const rootRef = useRef(null);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = fold(query);
    return options.filter((option) => fold(option).includes(normalizedQuery)).slice(0, 60);
  }, [options, query]);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);

  function choose(option) {
    onChange(option);
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  }

  function openOptions() {
    if (disabled) return;
    setQuery('');
    setActiveIndex(0);
    setOpen(true);
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openOptions();
      setActiveIndex((index) => Math.min(index + 1, filteredOptions.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openOptions();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && open && filteredOptions[activeIndex]) {
      event.preventDefault();
      choose(filteredOptions[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  }

  return (
    <div className={`search-select${disabled ? ' is-disabled' : ''}`} ref={rootRef}>
      {!hideLabel && <label className="search-select-label" htmlFor={inputId}>{label}</label>}
      <div className="search-select-control">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={open && !disabled}
          aria-controls={`${label.replace(/\s+/g, '-')}-options`}
          aria-invalid={Boolean(error)}
          autoComplete="off"
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          value={open ? query : value || ''}
          onFocus={openOnFocus ? openOptions : undefined}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${label} seçeneklerini ${open ? 'kapat' : 'aç'}`}
          disabled={disabled}
          onClick={() => {
            if (open) {
              setOpen(false);
              setQuery('');
            } else {
              openOptions();
            }
          }}
        >
          <span className={open ? 'is-open' : ''} />
        </button>
      </div>
      {open && !disabled && (
        <ul className="search-select-options" id={`${label.replace(/\s+/g, '-')}-options`} role="listbox">
          {filteredOptions.length ? filteredOptions.map((option, index) => (
            <li key={option} role="option" aria-selected={value === option}>
              <button
                type="button"
                className={`${index === activeIndex ? 'is-active' : ''}${value === option ? ' is-selected' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option)}
              >
                {option}
                {value === option && <span aria-hidden="true">✓</span>}
              </button>
            </li>
          )) : (
            <li className="search-select-empty">Eşleşen seçenek bulunamadı.</li>
          )}
        </ul>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
