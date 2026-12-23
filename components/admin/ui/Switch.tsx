'use client';

import { useId } from 'react';

export interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  /** Keep the label for screen readers only. */
  hideLabel?: boolean;
  disabled?: boolean;
  id?: string;
}

/** On/off setting that applies at once. Use Checkbox for choices that wait for a Save button. */
export function Switch({
  checked,
  onChange,
  label,
  description,
  hideLabel = false,
  disabled = false,
  id,
}: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;
  return (
    <button
      type="button"
      role="switch"
      id={switchId}
      aria-checked={checked}
      aria-labelledby={`${switchId}-label`}
      aria-describedby={description ? `${switchId}-desc` : undefined}
      className="adm-switch"
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className="adm-switch__track" aria-hidden="true">
        <span className="adm-switch__thumb" />
      </span>
      <span className={hideLabel ? 'visually-hidden' : 'adm-switch__text'}>
        <span id={`${switchId}-label`} className="adm-switch__label">
          {label}
        </span>
        {description ? (
          <span id={`${switchId}-desc`} className="adm-switch__desc">
            {description}
          </span>
        ) : null}
      </span>
    </button>
  );
}
