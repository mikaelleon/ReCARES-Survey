import { Button } from '@/components/ui/Button';
import type { SurveyConfig, SurveyWindowStatus } from '@/survey/instrument';
import { countdown, when, type SurveyState } from './schedule';

function describe(state: SurveyState, config: SurveyConfig, now: number) {
  const { opensAt, closesAt } = config;
  switch (state) {
    case 'open':
      return {
        title: 'Survey is open',
        detail:
          closesAt != null
            ? `Residents can answer now. It closes by itself ${countdown(closesAt, now)} (${when(closesAt)}).`
            : 'Residents can answer now. No closing time is set.',
      };
    case 'scheduled':
      return {
        title: 'Survey is not open yet',
        detail: `Residents can’t answer yet. It opens by itself ${countdown(opensAt!, now)} (${when(opensAt!)}).`,
      };
    case 'paused':
      return { title: 'Survey is paused', detail: 'Residents can’t submit until you reopen it.' };
    case 'ended':
      return {
        title: 'Survey is closed',
        detail: `The closing time passed ${countdown(closesAt!, now)}. Residents can’t submit.`,
      };
    default:
      return { title: 'Survey is closed', detail: 'Residents can’t submit.' };
  }
}

export function StatusCard({
  state,
  config,
  now,
  pending,
  disabled,
  secondaryOnly = false,
  onSet,
}: {
  state: SurveyState;
  config: SurveyConfig;
  now: number;
  /** The status currently being sent to the server. */
  pending: SurveyWindowStatus | null;
  disabled: boolean;
  /** Unsaved edits: Save is then the screen's one primary button. */
  secondaryOnly?: boolean;
  onSet: (status: SurveyWindowStatus) => void;
}) {
  const { title, detail } = describe(state, config, now);
  const stopped = state === 'closed' || state === 'ended';
  return (
    <section className={`sc-status sc-status--${state}`} aria-labelledby="sc-status-title">
      <div role="status">
        <h2 id="sc-status-title" className="sc-status__title">
          <span className="sc-status__dot" aria-hidden="true" />
          {title}
        </h2>
        <p className="sc-status__detail">{detail}</p>
      </div>
      <div className="sc-status__actions adm-actions" role="group" aria-label="Change survey status">
        {state !== 'open' ? (
          <Button
            variant={secondaryOnly ? 'secondary' : 'primary'}
            loading={pending === 'open'} disabled={disabled} onClick={() => onSet('open')}>
            {state === 'scheduled' ? 'Open now' : 'Reopen survey'}
          </Button>
        ) : null}
        {!stopped && state !== 'paused' ? (
          <Button
            variant="secondary"
            loading={pending === 'paused'}
            disabled={disabled}
            onClick={() => onSet('paused')}
          >
            Pause responses
          </Button>
        ) : null}
        {!stopped ? (
          <Button
            variant="danger"
            className="sc-status__close"
            loading={pending === 'closed'}
            disabled={disabled}
            onClick={() => onSet('closed')}
          >
            Close survey
          </Button>
        ) : null}
      </div>
    </section>
  );
}
