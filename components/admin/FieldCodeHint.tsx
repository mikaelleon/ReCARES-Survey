'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

type TipCoords = {
  top: number;
  left: number;
  width: number;
  placeBelow: boolean;
};

/**
 * Inline field-code label with an info control that reveals plain-language question text.
 * Tip is portaled to document.body so overflow:hidden parents (Dashboard fit-viewport) cannot clip it.
 */
export function FieldCodeHint({
  children,
  content,
}: {
  children: ReactNode;
  content: string;
}) {
  const tipId = useId();
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<TipCoords | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) {
      setCoords(null);
      return;
    }

    const update = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const width = Math.min(280, Math.max(160, window.innerWidth * 0.7));
      let left = rect.left + rect.width / 2 - width / 2;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      const placeBelow = rect.top < 140;
      setCoords({
        top: placeBelow ? rect.bottom + 8 : rect.top - 8,
        left,
        width,
        placeBelow,
      });
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        const tip = document.getElementById(tipId);
        if (tip && tip.contains(event.target as Node)) return;
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, tipId]);

  const tip =
    mounted && open && coords
      ? createPortal(
          <span
            id={tipId}
            role="tooltip"
            className={`field-code-hint__tip${coords.placeBelow ? ' is-below' : ' is-above'}`}
            style={{
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
          >
            {content}
          </span>,
          document.body,
        )
      : null;

  return (
    <span className="field-code-hint" ref={rootRef}>
      <span className="field-code-hint__label">{children}</span>
      <button
        ref={btnRef}
        type="button"
        className="field-code-hint__btn"
        aria-label="What this field means"
        aria-describedby={open ? tipId : undefined}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <Info size={12} strokeWidth={2.4} aria-hidden="true" />
      </button>
      {tip}
    </span>
  );
}

/** Plain-language copy for bare survey codes shown on the Dashboard. */
export const FIELD_CODE_HELP = {
  s1s3:
    'Average of three questions about HOA service: how easy the office hours make transactions, how often an office visit is needed, and how fast concerns get a response. Scored so higher means better, including older versions that asked these as agreement statements.',
  f1f6:
    'Average score, 1 to 5, for each proposed website feature. The current survey asks how important each one is; earlier versions asked how likely you are to use it. Unanswered and “I do not understand” are left out.',
  iv1: '“Would you be open to being contacted for a possible follow-up interview?”',
  a4: 'Current wording: “Right now, does anyone in your household, including you, have a disability or a condition that limits movement?” Earlier versions worded it a little differently. Only Yes answers are counted.',
  p4: 'How long a typical wait at the gate takes, picked from time ranges. The average is estimated from the middle of each range.',
  ac1: 'Checklist of accessibility needs, asked when the household reports a disability or limitation. Version 1 also asked residents aged 55 or older.',
} as const;
