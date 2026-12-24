'use client';

import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { useSlidingThumb } from '@/lib/ui/useSlidingThumb';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  /** Extra naming / popup attributes for this option's button. */
  buttonProps?: Pick<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'aria-label' | 'aria-describedby' | 'aria-haspopup' | 'aria-expanded' | 'aria-controls' | 'title'
  >;
}

export interface SegmentedControlProps<T extends string> {
  /** Accessible name of the whole group. */
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (next: T) => void;
  /** `toggle` (default) picks how data is shown; `tabs` swaps panels and moves with arrow keys. */
  mode?: 'toggle' | 'tabs';
  /** In tabs mode: tabs get id `${idBase}-tab-${value}` and control `${idBase}-panel`. */
  idBase?: string;
  /** On narrow screens show only the icon (options need icons). */
  iconOnlyNarrow?: boolean;
  block?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  mode = 'toggle',
  idBase,
  iconOnlyNarrow = false,
  block = false,
  className,
}: SegmentedControlProps<T>) {
  const ref = useSlidingThumb<HTMLDivElement>(value);
  const tabs = mode === 'tabs';

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!tabs) return;
    const enabled = options.filter((o) => !o.disabled);
    const index = enabled.findIndex((o) => o.value === value);
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % enabled.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + enabled.length) % enabled.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = enabled.length - 1;
    const target = enabled[next];
    if (!target) return;
    event.preventDefault();
    onChange(target.value);
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button');
    buttons[options.indexOf(target)]?.focus();
  };

  return (
    <div
      ref={ref}
      className={`adm-seg${iconOnlyNarrow ? ' adm-seg--icons' : ''}${block ? ' adm-seg--block' : ''}${className ? ` ${className}` : ''}`}
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className={`adm-seg__btn${active ? ' is-active' : ''}`}
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? active : undefined}
            aria-pressed={tabs ? undefined : active}
            id={tabs && idBase ? `${idBase}-tab-${option.value}` : undefined}
            aria-controls={tabs && idBase ? `${idBase}-panel` : undefined}
            tabIndex={tabs && !active ? -1 : undefined}
            title={iconOnlyNarrow ? option.label : undefined}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            {...option.buttonProps}
          >
            {option.icon ? (
              <span aria-hidden="true" className="adm-seg__icon">
                {option.icon}
              </span>
            ) : null}
            <span className="adm-seg__label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
