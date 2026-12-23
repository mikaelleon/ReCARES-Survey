'use client';

import { useEffect, useRef, type ChangeEventHandler } from 'react';

export interface CheckboxProps {
  label?: string;
  /** Required when there is no visible label (table row selection). */
  ariaLabel?: string;
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  id?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
}

export function Checkbox({
  label,
  ariaLabel,
  checked = false,
  indeterminate = false,
  disabled = false,
  id,
  onChange,
}: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate, checked]);

  return (
    <label className="adm-check">
      <input
        ref={ref}
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={onChange}
      />
      {label ? <span>{label}</span> : null}
    </label>
  );
}
