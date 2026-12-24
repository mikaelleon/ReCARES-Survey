'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { IconButton } from '@/components/admin/ui/IconButton';

/**
 * The one search field for every admin toolbar. It rests as an icon button and opens into the
 * field on click. It closes again when left empty; a typed search keeps it open.
 */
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
  const opener = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState(false);
  const [focusOpener, setFocusOpener] = useState(false);
  const open = opened || value !== '';

  useEffect(() => {
    if (opened) ref.current?.focus();
  }, [opened]);

  useEffect(() => {
    if (open || !focusOpener) return;
    opener.current?.focus();
    setFocusOpener(false);
  }, [open, focusOpener]);

  if (!open) {
    return (
      <IconButton
        ref={opener}
        variant="secondary"
        className="adm-search-open"
        label={ariaLabel}
        aria-expanded={false}
        onClick={() => setOpened(true)}
        icon={<Search size={16} strokeWidth={2} />}
      />
    );
  }

  return (
    <div
      className="adm-search"
      onBlur={(event) => {
        if (!value && !event.currentTarget.contains(event.relatedTarget as Node | null)) setOpened(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        onChange('');
        setOpened(false);
        setFocusOpener(true);
      }}
    >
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
            setOpened(true);
            ref.current?.focus();
          }}
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
