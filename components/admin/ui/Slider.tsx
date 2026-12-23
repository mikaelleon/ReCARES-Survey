'use client';

import { useId, type CSSProperties } from 'react';

export interface SliderProps {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Text for the current value, e.g. (n) => `${n}%`. */
  format?: (value: number) => string;
  hideLabel?: boolean;
  disabled?: boolean;
  id?: string;
}

export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format = String,
  hideLabel = false,
  disabled = false,
  id,
}: SliderProps) {
  const autoId = useId();
  const sliderId = id ?? autoId;
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="adm-slider">
      <div className={hideLabel ? 'visually-hidden' : 'adm-slider__head'}>
        <label htmlFor={sliderId}>{label}</label>
        <output htmlFor={sliderId}>{format(value)}</output>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={format(value)}
        style={{ '--adm-pct': `${pct}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
