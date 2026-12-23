import { Button } from '@/components/ui/Button';
import { formatAbsoluteTime, formatRelativeTime } from '@/lib/admin/relativeTime';
import type { SurveyHistoryEntry } from '@/lib/firebase/surveyConfig';
import type { SurveyWindowStatus } from '@/survey/instrument';

export function ResidentPreview({
  status,
  message,
}: {
  status: SurveyWindowStatus;
  message: string;
}) {
  return (
    <section className="sc-card" aria-labelledby="sc-preview-title">
      <h2 id="sc-preview-title" className="sc-title">
        What residents see
      </h2>
      <div className={`sc-preview sc-preview--${status}`}>
        <p className="sc-preview__kicker">
          {status === 'open' ? 'Accepting responses' : status === 'paused' ? 'Paused' : 'Closed'}
        </p>
        <p className="sc-preview__heading">Resident Needs Assessment Survey</p>
        <p className="sc-preview__body">
          {status === 'open'
            ? 'The survey takes at least 15 minutes. Your answers are anonymous.'
            : message}
        </p>
        <span className="sc-preview__btn">
          {status === 'open' ? 'Start the survey' : 'Back to home'}
        </span>
      </div>
    </section>
  );
}

export function ChangeHistory({
  entries,
  now,
  onStart,
}: {
  entries: SurveyHistoryEntry[];
  now: number;
  /** The next step while nothing has been changed yet. */
  onStart: () => void;
}) {
  return (
    <section className="sc-card" aria-labelledby="sc-history-title">
      <h2 id="sc-history-title" className="sc-title">
        Recent changes
      </h2>
      {entries.length === 0 ? (
        <>
          <p className="sc-hint">No changes yet. Each open, pause, close and save is listed here.</p>
          <Button variant="secondary" size="sm" onClick={onStart}>
            Set a schedule
          </Button>
        </>
      ) : (
        <ol className="sc-history">
          {entries.map((entry) => (
            <li key={entry.id}>
              <p>{entry.summary}</p>
              <p className="sc-history__meta">
                {entry.byName}
                {entry.atMs ? (
                  <>
                    {' · '}
                    <time title={formatAbsoluteTime(entry.atMs)}>
                      {formatRelativeTime(entry.atMs, now)}
                    </time>
                  </>
                ) : null}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
