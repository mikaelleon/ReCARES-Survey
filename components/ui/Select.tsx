'use client';

import { useId, type ChangeEventHandler } from 'react';
import type { LucideIcon } from 'lucide-react';

export type SelectOption = string | { value: string; label: string; disabled?: boolean };

export interface SelectProps {
  label?: string;
  /** Keep the label for screen readers only (toolbars). */
  hideLabel?: boolean;
  options?: SelectOption[];
  value?: string;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  /** Pass null when there is always a value. */
  placeholder?: string | null;
  required?: boolean;
  error?: string | null;
  helperText?: string | null;
  id?: string;
  disabled?: boolean;
  /** Drawn inside the field, before the value: names a filter without a label above it. */
  icon?: LucideIcon;
}

export function Select({
  label,
  hideLabel = false,
  options = [],
  value,
  onChange,
  placeholder = 'Select…',
  required = false,
  error = null,
  helperText = null,
  id,
  disabled = false,
  icon: Icon,
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;
  const describedBy = [helperText ? helperId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="field">
      {label ? (
        <label htmlFor={selectId} className={hideLabel ? 'visually-hidden' : 'field__label'}>
          {label}
          {required ? (
            <span className="field__req" aria-label="required">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {helperText ? (
        <span id={helperId} className="field__help">
          {helperText}
        </span>
      ) : null}
      <span className={Icon ? 'adm-filter' : 'adm-filter adm-filter--bare'}>
        {Icon ? <Icon size={16} strokeWidth={2} aria-hidden="true" /> : null}
        <select
          id={selectId}
          className="adm-select"
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        >
          {placeholder !== null ? (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => {
            const o = typeof option === 'string' ? { value: option, label: option } : option;
            return (
              <option key={o.value} value={o.value} disabled={'disabled' in o ? o.disabled : undefined}>
                {o.label}
              </option>
            );
          })}
        </select>
      </span>
      {error ? (
        <span id={errorId} role="alert" className="field__error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
