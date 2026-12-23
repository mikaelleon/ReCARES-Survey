'use client';

import { SegmentedControl, TextInput } from '@/components/admin/ui';
import {
  formatRangeLabel,
  isCustomInverted,
  isCustomPending,
  type DatePreset,
  type DateRangeValue,
} from '@/lib/admin/dateRange';

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom' },
];

/**
 * Lightweight date-range control shared by Dashboard, Responses and Analytics (session-stored).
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

  return (
    <div className="date-range" role="group" aria-label="Date range">
      <SegmentedControl<DatePreset>
        label="Date range preset"
        options={PRESETS}
        value={value.preset}
        onChange={(preset) =>
          onChange({
            preset,
            start: preset === 'custom' ? value.start : null,
            end: preset === 'custom' ? value.end : null,
          })
        }
      />
      {value.preset === 'custom' ? (
        <div className="date-range__range">
          <div className="date-range__dates">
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
            <p className="date-range__note" role="status">
              {customPending
                ? 'Showing all-time data until both dates are set.'
                : formatRangeLabel(value)}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
