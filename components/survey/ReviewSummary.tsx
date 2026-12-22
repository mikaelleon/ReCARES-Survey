'use client';

import { useT } from '@/components/survey/SurveyLanguage';
import {
  buildReviewSections,
  missingRequiredQuestions,
  type Answers,
  type Instrument,
} from '@/survey/model';

function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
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

  // Same list the pager and the send button use (visible, required, no valid answer).
  const missing = missingRequiredQuestions(instrument, answers);
  const missingCodes = new Set(missing.map((item) => item.code));
  const sections = buildReviewSections(instrument, answers, missingCodes);

  return (
    <div className="survey-questions review-summary">
      {missing.length > 0 ? (
        <p className="review-lead" role="status">
          <strong>
            {missing.length} {t(missing.length === 1 ? 'question left' : 'questions left')}
          </strong>
          {'. '}
          {t('Answer them, then send.')}
        </p>
      ) : (
        <p className="review-lead" role="status">
          <strong>{t('All answered.')}</strong> {t('Look through your answers, then send.')}
        </p>
      )}

      {sections.map((section) => {
        const gaps = section.items.filter((item) => item.missing);
        const firstGapStep = gaps[0]?.stepNumber ?? section.stepNumber;
        const label = `${section.sectionCode}. ${t(section.title)}`;
        return (
          <section
            key={section.sectionCode}
            className="survey-card review-section"
            aria-labelledby={`review-${section.sectionCode}`}
          >
            <div className="survey-review-head">
              <h2 id={`review-${section.sectionCode}`} className="review-section__title">
                {label}
              </h2>
              <div className="review-section__act">
                {gaps.length > 0 ? (
                  <>
                    <span className="review-section__left">
                      {gaps.length} {t('left')}
                    </span>
                    <button
                      type="button"
                      className="sf-edit"
                      aria-label={`${t('Answer now')}: ${t(section.title)}`}
                      onClick={() => onEdit(firstGapStep)}
                    >
                      {t('Answer now')}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="sf-edit"
                    aria-label={`${t('Edit')}: ${t(section.title)}`}
                    onClick={() => onEdit(section.stepNumber)}
                  >
                    {t('Edit')}
                  </button>
                )}
              </div>
            </div>
            <dl className="review-list">
              {section.items.map((item) => (
                <div key={item.code} className="survey-review-row">
                  <dt className="survey-review-row__q">{t(item.question)}</dt>
                  <dd
                    className={
                      item.missing
                        ? 'survey-review-row__a is-missing'
                        : isEmpty(item.answer)
                          ? 'survey-review-row__a is-empty'
                          : 'survey-review-row__a'
                    }
                  >
                    {item.missing ? t('Not answered') : isEmpty(item.answer) ? t('No answer') : t(item.answer)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}

      <p className="review-send-note">
        {t(
          'If you are on a shared or public device, check that no one can see this screen before you send. Your answers are anonymous and cannot be changed after sending.',
        )}
      </p>
    </div>
  );
}
