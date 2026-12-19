'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Minus, X } from 'lucide-react';
import type { StepPlan } from '@/survey/model';
import { useT } from '@/components/survey/SurveyLanguage';

const RAIL_QUERY = '(min-width: 1280px)';

/**
 * Where you are in the survey, and the way to another page.
 * Phones and tablets: the part label opens a list. Wide screens: the same list
 * sits in the left margin, and the label is only a label.
 */
export function StepPager({
  roster,
  current,
  reachable,
  done,
  reviewReachable,
  missing,
  titleOf,
  label,
  labelLong,
  onGo,
  onReview,
}: {
  roster: Array<{ number: number; shown: boolean; plan: StepPlan }>;
  current: number | 'review';
  reachable: Set<number>;
  done: Set<number>;
  reviewReachable: boolean;
  /** Required answers still open on each step. Shown once that step can be opened. */
  missing?: Map<number, number>;
  titleOf: (stepNumber: number) => string;
  /** Short label for a narrow bar, such as "3 of 12". */
  label: string;
  /** Longer label from 640px up, such as "Part 3 of 12". */
  labelLong: string;
  onGo: (stepNumber: number) => void;
  onReview: () => void;
}) {
  const t = useT();
  const rootRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const restoreFocus = useRef(true);
  const [rail, setRail] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(RAIL_QUERY).matches,
  );
  const lockedHint = t('Answer the earlier pages first to open this one.');

  useEffect(() => {
    const mq = window.matchMedia(RAIL_QUERY);
    const sync = () => setRail(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (rail) setOpen(false);
  }, [rail]);

  useEffect(() => {
    if (!open || rail) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>('button'));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    const triggerBtn = buttonRef.current;
    const panel = panelRef.current;
    const currentBtn = panel?.querySelector<HTMLElement>('[aria-current="step"]');
    const firstBtn = panel?.querySelector<HTMLElement>('button');
    (currentBtn ?? firstBtn)?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      if (restoreFocus.current) triggerBtn?.focus({ preventScroll: true });
      restoreFocus.current = true;
    };
  }, [open, rail]);

  useEffect(() => {
    if (!rail && !open) return;
    const panel = panelRef.current;
    const el = panel?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!panel || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < panel.scrollTop) panel.scrollTop = Math.max(0, top - 8);
    else if (bottom > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = bottom - panel.clientHeight + 8;
    }
  }, [current, rail, open]);

  /* Pages the answers rule out keep a place in the list (a dash, no number), so the numbers of the
     pages that will be asked never shift under the person while they answer. */
  let counted = 0;
  const numbered = roster.map((item) => ({
    ...item,
    label: item.plan === 'hidden' ? 0 : ++counted,
  }));

  let reviewGap = 0;
  missing?.forEach((count) => {
    reviewGap += count;
  });

  /* Plain words on a narrow bar: "Page 3 of 12", counted the same way as the list below. */
  const here = numbered.find((item) => item.number === current && item.label > 0);
  const pageWords = here ? `${t('Page')} ${here.label} ${t('of')} ${counted}` : label;
  const words = (
    <>
      <span className="sx-where__short">{current === 'review' ? label : pageWords}</span>
      <span className="sx-where__long">{labelLong}</span>
    </>
  );

  return (
    <nav className="sx-pager" aria-label={t('Survey pages')} data-open={open ? 'true' : 'false'} ref={rootRef}>
      {rail ? (
        <p className="sx-where__label">{words}</p>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          className="sx-where__btn"
          aria-expanded={open}
          aria-controls={panelId}
          aria-haspopup="dialog"
          onClick={() => setOpen((value) => !value)}
        >
          {words}
          <ChevronDown className="sx-where__chev" size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
      <div className="sx-pager__scrim" aria-hidden="true" onClick={() => setOpen(false)} />
      <div
        ref={panelRef}
        id={panelId}
        className="sx-pager__panel"
        role={rail ? undefined : 'dialog'}
        aria-modal={rail ? undefined : open}
        aria-label={t('Pages')}
      >
        <div className="sx-pager__head">
          <p className="sx-pager__title">{t('Pages')}</p>
          <button type="button" className="sx-iconbtn sx-pager__close" aria-label={t('Close')} onClick={() => setOpen(false)}>
            <X size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
        <ol>
          {numbered.map((item) => {
            const isCurrent = current === item.number;
            const isOpen = item.shown && reachable.has(item.number);
            const gap = isOpen ? (missing?.get(item.number) ?? 0) : 0;
            const finished = done.has(item.number) && !isCurrent && gap === 0;
            const title = titleOf(item.number);
            const state = isCurrent ? 'current' : finished ? 'done' : isOpen ? 'open' : 'locked';
            const planHint =
              item.plan === 'hidden'
                ? t('Skipped for your answers')
                : item.plan === 'pending'
                  ? t('Waiting for an answer that decides it.')
                  : lockedHint;
            const gapLabel =
              gap === 1 ? `1 ${t('answer still needed')}` : `${gap} ${t('answers still needed')}`;
            const accessible = isOpen
              ? `${t('Page')} ${item.label}: ${title}${gap > 0 ? `. ${gapLabel}` : ''}`
              : `${t('Page')} ${item.label || ''}${item.label ? '. ' : ''}${planHint}`.trim();
            return (
              <li key={item.number}>
                <button
                  type="button"
                  className="sx-pager__item"
                  data-state={state}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-disabled={!isOpen || undefined}
                  aria-label={accessible}
                  title={isOpen ? title : planHint}
                  onClick={() => {
                    if (isOpen && !isCurrent) {
                      restoreFocus.current = false;
                      setOpen(false);
                      onGo(item.number);
                    }
                  }}
                >
                  <span className="sx-pager__mark" aria-hidden="true">
                    {finished ? (
                      <Check size={16} strokeWidth={2.6} />
                    ) : item.plan === 'hidden' && !isCurrent ? (
                      <Minus size={14} strokeWidth={2.6} />
                    ) : (
                      item.label || ''
                    )}
                  </span>
                  <span className="sx-pager__name">{title}</span>
                  {gap > 0 ? (
                    <span className="sx-pager__gap">
                      <span className="sx-pager__gap-n">{gap}</span>
                      <span className="sx-pager__gap-word">{t('left')}</span>
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
          <li className="sx-pager__review">
            <button
              type="button"
              className="sx-pager__item"
              data-state={current === 'review' ? 'current' : reviewReachable ? 'open' : 'locked'}
              aria-current={current === 'review' ? 'step' : undefined}
              aria-disabled={!reviewReachable || undefined}
              title={reviewReachable ? t('Review') : lockedHint}
              onClick={() => {
                if (reviewReachable && current !== 'review') {
                  restoreFocus.current = false;
                  setOpen(false);
                  onReview();
                }
              }}
            >
              <span className="sx-pager__mark" aria-hidden="true">
                {current === 'review' ? <Check size={16} strokeWidth={2.6} /> : null}
              </span>
              <span className="sx-pager__name">{t('Review')}</span>
              {reviewReachable && reviewGap > 0 ? (
                <span className="sx-pager__gap">
                  <span className="sx-pager__gap-n">{reviewGap}</span>
                  <span className="sx-pager__gap-word">{t('left')}</span>
                </span>
              ) : null}
            </button>
          </li>
        </ol>
      </div>
    </nav>
  );
}
