'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AdminOverlayPortal } from '@/components/admin/AdminOverlayPortal';
import { InstrumentStep } from '@/components/survey/InstrumentStep';
import { ReviewSummary } from '@/components/survey/ReviewSummary';
import { SurveyLanguageProvider, SurveyLanguageToggle, useSurveyLanguage } from '@/components/survey/SurveyLanguage';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  activeStepNumbers,
  firstStepNumber,
  nextStepNumber,
  normalizeAnswers,
  previousStepNumber,
  resolveStepSubtitle,
  resolveStepTitle,
  stepProgress,
  validateStep,
  type Answers,
  type Instrument,
} from '@/survey/model';

function PreviewBody({ instrument, onClose }: { instrument: Instrument; onClose: () => void }) {
  const { setOverrides } = useSurveyLanguage();
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(() => firstStepNumber(instrument, {}));
  const [review, setReview] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const jumpId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Each new step starts at the top, so the title is the first thing a reviewer sees.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [step, review]);

  useEffect(() => {
    setOverrides(instrument.translations ?? {});
  }, [instrument.translations, setOverrides]);

  const active = useMemo(() => activeStepNumbers(instrument, answers), [instrument, answers]);
  const { position, total } = stepProgress(instrument, answers, step);
  const current = instrument.steps[step - 1];

  const patch = (next: Answers) => {
    setAnswers((prev) => normalizeAnswers(instrument, { ...prev, ...next }));
    setErrors({});
  };

  const forward = () => {
    const found = validateStep(instrument, step, answers);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const following = nextStepNumber(instrument, answers, step);
    if (following == null) setReview(true);
    else setStep(following);
  };

  const backward = () => {
    setErrors({});
    if (review) {
      setReview(false);
      return;
    }
    const earlier = previousStepNumber(instrument, answers, step);
    if (earlier != null) setStep(earlier);
  };

  return (
    <div className="sb-preview__panel" role="dialog" aria-modal="true" aria-label={`Survey preview, ${instrument.version}`}>
      <header className="sb-preview__head">
        <div className="sb-preview__title">
          <strong>Preview of {instrument.version}</strong>
          <span className="sb-preview__note">Nothing is saved. Fill it in to test the branching.</span>
        </div>
        <button type="button" className="sb-preview__close" aria-label="Close preview" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="sb-preview__tools">
        <label className="sb-preview__jump" htmlFor={jumpId}>
          <span>Jump to step</span>
          <select
            id={jumpId}
            value={review ? 'review' : String(step)}
            onChange={(e) => {
              setErrors({});
              if (e.target.value === 'review') {
                setReview(true);
                return;
              }
              setReview(false);
              setStep(Number(e.target.value));
            }}
          >
            {active.map((n, i) => {
              const st = instrument.steps[n - 1];
              return (
                <option key={n} value={n}>
                  {i + 1}. {st ? resolveStepTitle(st, answers) : `Step ${n}`}
                </option>
              );
            })}
            <option value="review">Review and submit</option>
          </select>
        </label>
        <button
          type="button"
          className="sb-preview__reset"
          onClick={() => {
            setAnswers({});
            setStep(firstStepNumber(instrument, {}));
            setReview(false);
            setErrors({});
          }}
        >
          Start over
        </button>
      </div>
      <div className="sb-preview__scroll" ref={scrollRef}>
        <div className="survey-flow sb-preview__flow">
          <SurveyLanguageToggle />
          <div className="survey-eyebrow">{review ? 'Review' : `Step ${position} of ${total}`}</div>
          <ProgressBar value={review ? total : position} max={total} />
          {review ? (
            <>
              <h1 className="survey-title">Review and submit</h1>
              <ReviewSummary
                instrument={instrument}
                answers={answers}
                onEdit={(n) => {
                  setStep(n);
                  setReview(false);
                }}
              />
            </>
          ) : current ? (
            <>
              <h1 className="survey-title survey-title--section">{resolveStepTitle(current, answers)}</h1>
              {resolveStepSubtitle(current, answers) ? (
                <p className="survey-subtitle">{resolveStepSubtitle(current, answers)}</p>
              ) : null}
              <div className="survey-questions">
                <InstrumentStep instrument={instrument} step={current} answers={answers} errors={errors} onPatch={patch} />
              </div>
              {Object.values(errors).some(Boolean) ? (
                <p className="na-error survey-error-summary" role="alert">
                  Please answer the highlighted questions to continue.
                </p>
              ) : null}
            </>
          ) : (
            <p className="sb-muted">This survey has no steps yet.</p>
          )}
          <div className="survey-actions sb-preview__actions">
            <Button variant="secondary" onClick={backward}>
              Back
            </Button>
            {review ? (
              <Button variant="primary" onClick={onClose}>
                Close preview
              </Button>
            ) : (
              <Button variant="primary" onClick={forward}>
                Continue
              </Button>
            )}
          </div>
          <details className="sb-preview__answers">
            <summary>Answers so far ({Object.keys(answers).length})</summary>
            <pre>{JSON.stringify(answers, null, 2)}</pre>
          </details>
        </div>
      </div>
    </div>
  );
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function PreviewModal({ instrument, onClose }: { instrument: Instrument; onClose: () => void }) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Escape closes, Tab stays inside, focus returns to the opener, and the page behind stops scrolling.
  useEffect(() => {
    if (!root) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.querySelector<HTMLElement>('.sb-preview__close')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const outside = !root.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || outside)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [root]);

  // Rendered on document.body so position: fixed covers the screen even when the builder page has a transformed ancestor.
  return (
    <AdminOverlayPortal>
      <div className="sb-preview" ref={setRoot}>
        <SurveyLanguageProvider>
          <PreviewBody instrument={instrument} onClose={onClose} />
        </SurveyLanguageProvider>
      </div>
    </AdminOverlayPortal>
  );
}
