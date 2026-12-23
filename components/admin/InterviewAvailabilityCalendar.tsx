'use client';

import { formatClock } from '@/survey/interviewSchedule';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  buildAvailabilityMonth,
  type AvailabilityDay,
} from '@/lib/admin/interviewAnalytics';
import { IconButton } from '@/components/admin/ui';
import type { InterviewInviteRow } from '@/lib/firebase/interviewManage';

const WEEK_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Absolute scale, so one invite is never shown as the busiest day.
 * The busiest day only stands out once at least two people overlap. The count is
 * printed in the cell, so there is no legend.
 */
function heatClass(count: number, max: number): string {
  if (count <= 0 || max <= 0) return 'is-empty';
  if (count >= 2 && count === max) return 'is-peak';
  if (count >= 2) return 'is-mid';
  return 'is-low';
}

function startOfToday(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function timeLabel(row: InterviewInviteRow): string {
  if (row.preferredClock) return formatClock(row.preferredClock);
  if (row.preferredTime === 'Other' && row.preferredTimeOther) {
    return row.preferredTimeOther;
  }
  return row.preferredTime;
}

/**
 * Interactive month calendar — heat from preferredDays on open invites.
 * Click a day to inspect who is most available that weekday.
 */
export function InterviewAvailabilityCalendar({ rows }: { rows: InterviewInviteRow[] }) {
  const now = new Date();
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedIso, setSelectedIso] = useState<string | null>(null);

  const { days, maxCount } = useMemo(
    () => buildAvailabilityMonth(rows, cursor.getFullYear(), cursor.getMonth()),
    [rows, cursor],
  );

  const selected: AvailabilityDay | null = useMemo(() => {
    if (!selectedIso) {
      // With nobody to show, no day should look chosen.
      if (maxCount === 0) return null;
      return days.find((d) => d.inMonth && d.isPeak) ?? days.find((d) => d.inMonth) ?? null;
    }
    return days.find((d) => d.isoDate === selectedIso) ?? null;
  }, [days, maxCount, selectedIso]);

  const monthLabel = cursor.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  /** A picked day belongs to its month, so changing month goes back to that month's busiest day. */
  const showMonth = (step: number) => {
    setSelectedIso(null);
    setCursor((d) => new Date(d.getFullYear(), d.getMonth() + step, 1));
  };

  return (
    <div className="iv-cal" role="group" aria-labelledby="iv-cal-title">
      <header className="iv-cal__head">
        <h2 id="iv-cal-title" className="iv-cal__title">
          Availability
        </h2>
        <div className="iv-cal__nav">
          <IconButton
            label="Previous month"
            icon={<ChevronLeft size={18} strokeWidth={2.2} />}
            onClick={() => showMonth(-1)}
          />
          <p className="iv-cal__month" aria-live="polite">
            {monthLabel}
          </p>
          <IconButton
            label="Next month"
            icon={<ChevronRight size={18} strokeWidth={2.2} />}
            onClick={() => showMonth(1)}
          />
        </div>
      </header>

      <div className="iv-cal__grid" role="group" aria-label={`Availability for ${monthLabel}`}>
        {WEEK_LABELS.map((label) => (
          <div key={label} className="iv-cal__dow" aria-hidden="true">
            {label}
          </div>
        ))}
        {days.map((day) => {
          const selectedDay = selected?.isoDate === day.isoDate;
          const dayTime = new Date(
            day.date.getFullYear(),
            day.date.getMonth(),
            day.date.getDate(),
          ).getTime();
          const today = startOfToday();
          return (
            <button
              key={day.isoDate}
              type="button"
              className={[
                'iv-cal__day',
                heatClass(day.inMonth ? day.count : 0, maxCount),
                day.inMonth ? '' : 'is-outside',
                day.inMonth && dayTime < today ? 'is-past' : '',
                day.inMonth && dayTime === today ? 'is-today' : '',
                selectedDay ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              disabled={!day.inMonth}
              aria-pressed={selectedDay}
              aria-label={`${day.date.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}: ${day.count} available`}
              onClick={() => setSelectedIso(day.isoDate)}
            >
              <span className="iv-cal__date">{day.date.getDate()}</span>
              {day.inMonth && day.count > 0 ? (
                <span className="iv-cal__count">{day.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="iv-cal__detail" aria-live="polite">
        {selected && selected.inMonth ? (
          <>
            <h3 className="iv-cal__detail-title">
              {selected.date.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
              <span className="iv-cal__detail-meta">{selected.count} available</span>
            </h3>
            {selected.matches.length === 0 ? (
              <p className="iv-cal__empty">No open invites prefer this weekday.</p>
            ) : (
              <ul className="iv-cal__list">
                {selected.matches.map((row) => (
                  <li key={row.id} className="iv-cal__item">
                    <span className="iv-cal__email" title={row.email}>
                      {row.email}
                    </span>
                    <span className="iv-cal__when">
                      {row.interviewFormat} · {timeLabel(row)}
                      {row.preferredName ? ` · Name: ${row.preferredName}` : ''}
                      {row.addressAs ? ` · Address as: ${row.addressAs}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="iv-cal__empty">Select a day to see who is free.</p>
        )}
      </div>
    </div>
  );
}
