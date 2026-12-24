'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Button, SegmentedControl, TextInput, type SegmentOption } from '@/components/admin/ui';
import {
  formatRangeLabel,
  isCustomInverted,
  isCustomPending,
  type DatePreset,
  type DateRangeValue,
} from '@/lib/admin/dateRange';
import '@/styles/date-range.css';

const PRESETS: SegmentOption<DatePreset>[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom' },
];

const GAP = 8;

/** "Dec 1 – Dec 9" this year; numeric with years otherwise, to stay narrow. */
function shortRangeLabel(start: string, end: string): string {
  const a = new Date(`${start}T12:00:00`);
  const b = new Date(`${end}T12:00:00`);
  const year = new Date().getFullYear();
  const thisYear = a.getFullYear() === year && b.getFullYear() === year;
  const fmt = (d: Date) =>
    d.toLocaleDateString(
      'en-US',
      thisYear
        ? { month: 'short', day: 'numeric' }
        : { month: 'numeric', day: 'numeric', year: '2-digit' },
    );
  return start === end ? fmt(a) : `${fmt(a)} – ${fmt(b)}`;
}

/**
 * Lightweight date-range control shared by Dashboard, Responses and Analytics (session-stored).
 * Custom dates live in a floating popover, so the control never adds a row to its toolbar.
 * Incomplete Custom falls back to all-time and says so.
 * Inverted From/To shows an error and does not apply the range.
 */
export function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
}) {
  const customPending = isCustomPending(value);
  const customInverted = isCustomInverted(value);
  const custom = value.preset === 'custom';

  const [wantsOpen, setOpen] = useState(false);
  const open = wantsOpen && custom;

  const rootRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const popId = `${id}-pop`;
  const noteId = `${id}-note`;

  /** The Custom segment: last button of the preset control. */
  const trigger = useCallback(
    () => rootRef.current?.querySelector<HTMLButtonElement>('.adm-seg > button:last-of-type') ?? null,
    [],
  );

  const close = useCallback(
    (restoreFocus: boolean) => {
      setOpen(false);
      if (restoreFocus) trigger()?.focus();
    },
    [trigger],
  );

  /** Fixed position under the Custom segment (above it when there is no room), inside the viewport. */
  const place = useCallback(() => {
    const pop = popRef.current;
    const anchor = trigger();
    if (!pop || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const width = pop.offsetWidth;
    const height = pop.scrollHeight + 2;
    const below = vh - rect.bottom - GAP * 2;
    const above = rect.top - GAP * 2;
    const flip = height > below && above > below;
    const room = Math.max(flip ? above : below, 160);
    const left = Math.max(GAP, Math.min(rect.right - width, vw - width - GAP));
    const top = flip ? Math.max(GAP, rect.top - GAP - Math.min(height, room)) : rect.bottom + GAP;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    pop.style.maxHeight = `${room}px`;
  }, [trigger]);

  // The top layer keeps the popover clear of clipping and stacking, while it stays next in tab order.
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (!open || !pop) return;
    if (typeof pop.showPopover === 'function' && !pop.matches(':popover-open')) pop.showPopover();
    place();
    pop.querySelector('input')?.focus({ preventScroll: true });
  }, [open, place]);

  // The error or note, and the segment's label, change size as dates are entered.
  useLayoutEffect(() => {
    if (open) place();
  });

  useEffect(() => {
    if (!open) return;
    const inside = (node: Node) =>
      Boolean(popRef.current?.contains(node) || trigger()?.contains(node));
    const onOutside = (event: Event) => {
      if (!inside(event.target as Node)) close(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    };
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('focusin', onOutside);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('focusin', onOutside);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, close, place, trigger]);

  const shortLabel =
    custom && !customPending && !customInverted
      ? shortRangeLabel(value.start!, value.end!)
      : null;
  const note = customPending
    ? 'Showing all-time data until both dates are set.'
    : formatRangeLabel(value);
  /** Closed with nothing applied: screen readers still hear why. */
  const describeClosed = custom && !shortLabel && !open;

  const options = PRESETS.map((option) =>
    option.value === 'custom'
      ? {
          ...option,
          label: shortLabel ?? option.label,
          buttonProps: {
            'aria-haspopup': 'dialog' as const,
            'aria-expanded': open,
            'aria-controls': open ? popId : undefined,
            'aria-label': shortLabel ? `${shortLabel}, custom range` : undefined,
            'aria-describedby': describeClosed ? noteId : undefined,
            title: shortLabel ? formatRangeLabel(value) : undefined,
          },
        }
      : option,
  );

  return (
    <div ref={rootRef} className="date-range" role="group" aria-label="Date range">
      <SegmentedControl<DatePreset>
        label="Date range preset"
        options={options}
        value={value.preset}
        onChange={(preset) => {
          // Custom opens the dates (again); picking it while open closes them.
          setOpen(preset === 'custom' && !open);
          if (preset === 'custom' && custom) return;
          onChange({
            preset,
            start: preset === 'custom' ? value.start : null,
            end: preset === 'custom' ? value.end : null,
          });
        }}
      />
      {describeClosed ? (
        <span id={noteId} hidden>
          {customInverted ? 'From is after To. Showing all-time data.' : note}
        </span>
      ) : null}
      {open ? (
        <div
          ref={popRef}
          id={popId}
          className="date-range-pop"
          role="dialog"
          aria-label="Custom date range"
          {...{ popover: 'manual' }}
        >
          <div className="date-range-pop__dates">
            <TextInput
              label="From"
              type="date"
              value={value.start ?? ''}
              onChange={(e) =>
                onChange({ ...value, preset: 'custom', start: e.target.value || null })
              }
            />
            <TextInput
              label="To"
              type="date"
              value={value.end ?? ''}
              error={customInverted ? 'Pick a date on or after From.' : null}
              onChange={(e) => onChange({ ...value, preset: 'custom', end: e.target.value || null })}
            />
          </div>
          {customInverted ? null : (
            <p className="date-range-pop__note" role="status">
              {note}
            </p>
          )}
          <div className="date-range-pop__actions">
            <Button size="sm" variant="secondary" onClick={() => close(true)}>
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
