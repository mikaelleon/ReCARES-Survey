'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { countRemainingQuestions, type Answers, type Instrument } from '@/survey/model';

export interface SurveyProgress {
  answered: number;
  /** Questions still to answer for this respondent, at least 1 until the review page. */
  remaining: number;
  total: number;
  /** answered / total, 0 to 1. */
  fill: number;
}

/** Recomputed only when the answers (or instrument) change. One pass over the questions. */
export function useSurveyProgress(instrument: Instrument, answers: Answers): SurveyProgress {
  return useMemo(() => {
    const { answered, remaining, total } = countRemainingQuestions(instrument, answers);
    return {
      answered,
      remaining: Math.max(1, remaining),
      total: Math.max(1, total),
      fill: total > 0 ? answered / total : 0,
    };
  }, [instrument, answers]);
}

/** Wording for the counter. `remaining` is already at least 1. */
export function remainingLabel(remaining: number, fil: boolean): string {
  if (fil) return remaining <= 1 ? 'Halos tapos na: 1 tanong na lang' : `Mga ${remaining} tanong na lang`;
  if (remaining <= 1) return 'Almost done: 1 question left';
  return `About ${remaining} questions left`;
}

/** Follows `value`, but settles at most once per `ms`, so a fast typist does not make it flicker. */
export function useThrottled<T>(value: T, ms = 600): T {
  const [shown, setShown] = useState(value);
  const lastAt = useRef(0);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (Object.is(shown, value)) return;
    const wait = Math.max(0, lastAt.current + ms - Date.now());
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      lastAt.current = Date.now();
      timer.current = null;
      setShown(value);
    }, wait);
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
      timer.current = null;
    };
  }, [value, ms, shown]);
  return shown;
}
