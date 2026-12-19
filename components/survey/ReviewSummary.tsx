'use client';

import { useT } from '@/components/survey/SurveyLanguage';
import {
  buildReviewSections,
  missingRequiredQuestions,
  resolveStepTitle,
  resolveText,
  type Answers,
  type Instrument,
} from '@/survey/model';

function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

interface Unanswered {
  code: string;
  question: string;
  stepNumber: number;
}

export function ReviewSummary({
  instrument,
  answers,
  onEdit,
}: {
  instrument: Instrument;
  answers: Answers;
  onEdit: (stepNumber: number) => void;
}) {
  const t = useT();
  const sections = buildReviewSections(instrument, answers);

  // Same list the pager and the send button use (visible, required, no valid answer).
  const unanswered: Unanswered[] = missingRequiredQuestions(instrument, answers).map(({ code, stepNumber }) => {
    const q = instrument.questions.find((item) => item.code === code);
    return { code, question: q ? resolveText(q, answers) : code, stepNumber };
  });
  const unansweredByStep = new Map<number, number>();
  for (const u of unanswered) {
    unansweredByStep.set(u.stepNumber, (unansweredByStep.get(u.stepNumber) ?? 0) + 1);
  }
  const answeredCount = sections.reduce((n, s) => n + s.items.length, 0);

  return (
    <div className="survey-questions review-summary">
      <div className="survey-card review-intro">
        <p className="review-intro__lead">
          {t('Check your answers below. Press Edit on any section to change it; your other answers are kept.')}
        </p>
        <p className="review-intro__stat">
          <strong>{answeredCount}</strong> {t('answers recorded')}
          {unanswered.length > 0 ? (
            <>
              {' · '}
              <span className="review-intro__warn">
                <strong>{unanswered.length}</strong> {t('still need an answer')}
              </span>
            </>
          ) : null}
        </p>
        <p className="review-intro__privacy">
          {t("If you're using a shared or public device, make sure no one else can see this screen before you submit.")}
        </p>
      </div>

      {unanswered.length > 0 ? (
        <div className="survey-card review-missing" role="alert">
          <h2 className="review-missing__title">{t('Please answer these before you submit')}</h2>
          <ul className="review-missing__list">
            {/* One row per page, not per question: a long survey stays a short list. */}
            {Array.from(unansweredByStep.entries()).map(([stepNumber, count]) => {
              const step = instrument.steps[stepNumber - 1];
              return (
                <li key={stepNumber}>
                  <span className="review-missing__q">
                    {step ? t(resolveStepTitle(step, answers)) : `${t('Page')} ${stepNumber}`}
                    <span className="review-missing__n">
                      {' · '}
                      {count} {t('left')}
                    </span>
                  </span>
                  <button type="button" className="review-link" onClick={() => onEdit(stepNumber)}>
                    {t('Answer now')}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {sections.map((section) => {
        const missingHere = unansweredByStep.get(section.stepNumber) ?? 0;
        return (
          <section
            key={section.sectionCode}
            className="survey-card review-section"
            aria-labelledby={`review-${section.sectionCode}`}
          >
            <div className="survey-review-head">
              <h2 id={`review-${section.sectionCode}`} className="review-section__title">
                {section.sectionCode}. {t(section.title)}
              </h2>
              <button type="button" className="sf-edit" onClick={() => onEdit(section.stepNumber)}>
                {t('Edit')}
              </button>
            </div>
            {missingHere > 0 ? (
              <p className="review-flag">
                {missingHere} {t('unanswered in this section')}
              </p>
            ) : null}
            <dl className="review-list">
              {section.items.map((item) => (
                <div key={item.code} className="survey-review-row">
                  <dt className="survey-review-row__q">{t(item.question)}</dt>
                  <dd
                    className={
                      isEmpty(item.answer) ? 'survey-review-row__a is-empty' : 'survey-review-row__a'
                    }
                  >
                    {isEmpty(item.answer) ? t('No answer') : t(item.answer)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}

      <div className="survey-card review-submit-note">
        <p>
          {t('When everything looks right, press Submit. Your answers are anonymous and cannot be changed after you submit.')}
        </p>
      </div>
    </div>
  );
}
