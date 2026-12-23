'use client';

import { Search, X } from 'lucide-react';
import { useRef } from 'react';

/** The one search field for every admin toolbar: icon left, clear button once something is typed. */
export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  ariaLabel,
  id,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel: string;
  id?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="adm-search">
      <Search size={16} strokeWidth={2} aria-hidden="true" />
      <input
        ref={ref}
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange('');
            ref.current?.focus();
          }}
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
