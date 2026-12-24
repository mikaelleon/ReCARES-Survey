'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { CountLedger } from '@/components/admin/CountLedger';
import { PageHeading } from '@/components/admin/PageHeading';
import { ChangeHistory, ResidentPreview } from '@/components/admin/survey-control/SideRail';
import { StatusCard } from '@/components/admin/survey-control/StatusCard';
import {
  MESSAGE_MAX,
  countdown,
  fromLocalInput,
  residentViewMessage,
  statusChange,
  surveyState,
  toLocalInput,
  when,
} from '@/components/admin/survey-control/schedule';
import { Button, DelayedLoading, EmptyState, Select, TextInput, Textarea, useDelayedLoading, useOnline } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth/AuthProvider';
import { formatRelativeTime } from '@/lib/admin/relativeTime';
import { useSurveyResponses } from '@/lib/admin/useSurveyResponses';
import {
  changeSurveyConfig,
  republishQuestionSet,
  resetSurveyConfig,
  subscribeQuestionSets,
  subscribeSurveyConfig,
  subscribeSurveyHistory,
  type LiveSurveyConfig,
  type QuestionSetEntry,
  type SurveyHistoryEntry,
} from '@/lib/firebase/surveyConfig';
import {
  DEFAULT_INSTRUMENT_VERSION,
  DEFAULT_SURVEY_CONFIG,
  defaultResidentMessage,
  effectiveSurveyStatus,
  type SurveyConfig,
  type SurveyWindowStatus,
} from '@/survey/instrument';

/** Same research target the Dashboard measures progress against. */
const RESPONDENT_TARGET = 100;

const MESSAGE_TEMPLATES = [
  {
    label: 'Insert short update',
    text: 'The survey is paused for a short update. Your saved draft stays on this device. Please check back soon.',
  },
  {
    label: 'Insert reopening note',
    text: 'We are reviewing the questions and will reopen the survey shortly. Thank you for your patience.',
  },
  {
    label: 'Insert thank you',
    text: 'Our needs assessment is now closed. Thank you to every resident of Camella Homes Lipa who took part.',
  },
];

/** Form fields the person has touched. Untouched fields follow the live settings. */
type Edits = Partial<{ opensAt: string; closesAt: string; message: string; version: string }>;

type Confirm = { title: string; body: string; label: string; run: () => void };

type Feedback = { tone: 'ok' | 'error'; text: string };

type Pending = SurveyWindowStatus | 'save' | 'reset' | 'publish';

/** Current time, refreshed often enough to show a scheduled opening or closing as it happens. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function SurveyControlPanel() {
  const { isSuperadmin, user } = useAuth();
  const { records, status: responsesStatus } = useSurveyResponses();
  const online = useOnline();
  const now = useNow();
  const [live, setLive] = useState<LiveSurveyConfig | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sets, setSets] = useState<{ list: QuestionSetEntry[]; confirmed: boolean }>({
    list: [],
    confirmed: false,
  });
  const [history, setHistory] = useState<SurveyHistoryEntry[] | 'failed' | null>(null);
  const [edits, setEdits] = useState<Edits>({});
  const [pending, setPending] = useState<Pending | null>(null);
  const [slow, setSlow] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // Showing the on-device copy for more than a few seconds: say it is unconfirmed.
  const sync = useDelayedLoading(Boolean(live?.fromCache), { delayMs: 4000 });
  const unconfirmed = Boolean(live?.fromCache) && sync !== 'wait';
  const busyRef = useRef(false);
  const saveRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!isSuperadmin) return;
    setLoadError(false);
    const stops = [
      subscribeSurveyConfig(setLive, () => setLoadError(true)),
      subscribeQuestionSets((list, fromCache) => setSets({ list, confirmed: !fromCache })),
      subscribeSurveyHistory(setHistory, 8, () => setHistory('failed')),
    ];
    return () => stops.forEach((stop) => stop());
  }, [isSuperadmin, attempt]);

  useEffect(() => {
    if (feedback?.tone !== 'ok') return;
    const timer = window.setTimeout(() => setFeedback(null), 8000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    setSlow(false);
    if (!pending) return;
    const timer = window.setTimeout(() => setSlow(true), 6000);
    return () => window.clearTimeout(timer);
  }, [pending]);

  const config: SurveyConfig = live?.config ?? DEFAULT_SURVEY_CONFIG;
  const saved = {
    opensAt: toLocalInput(config.opensAt),
    closesAt: toLocalInput(config.closesAt),
    message: config.residentMessage,
    version: config.instrumentVersion,
  };
  const form = { ...saved, ...edits };
  const changed = (Object.keys(edits) as (keyof Edits)[]).filter((key) => edits[key] !== saved[key]);
  const dirty = changed.length > 0;

  const opensMs = fromLocalInput(form.opensAt);
  const closesMs = fromLocalInput(form.closesAt);
  const scheduleError =
    opensMs != null && closesMs != null && closesMs <= opensMs
      ? 'The closing time must be after the opening time.'
      : null;
  // A new future opening time means "open then", whatever the current status is.
  const schedulesOpening = changed.includes('opensAt') && opensMs != null && opensMs > now;

  /** Only the fields that were changed, so nothing else gets overwritten. */
  const formChange: Partial<SurveyConfig> = {
    ...(changed.includes('opensAt') ? { opensAt: opensMs } : {}),
    ...(changed.includes('closesAt') ? { closesAt: closesMs } : {}),
    ...(changed.includes('message') ? { residentMessage: form.message } : {}),
    ...(changed.includes('version') ? { instrumentVersion: form.version } : {}),
    ...(schedulesOpening ? { status: 'open' as const } : {}),
  };
  const next: SurveyConfig = { ...config, ...formChange };

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const stats = useMemo(() => {
    const onVersion = records.filter(
      (r) => (r.instrumentVersion || DEFAULT_INSTRUMENT_VERSION) === config.instrumentVersion,
    ).length;
    const weekAgo = now - 7 * 86_400_000;
    const lastWeek = records.filter((r) => Date.parse(r.submittedAt) >= weekAgo).length;
    const latest = records.reduce((best, r) => Math.max(best, Date.parse(r.submittedAt) || 0), 0);
    return { onVersion, lastWeek, latest };
  }, [records, config.instrumentVersion, now]);

  const by = { uid: user?.uid ?? '', name: user?.name || user?.email || 'Superadmin' };

  const run = async (kind: Pending, action: () => Promise<void>, done: string, after?: () => void) => {
    if (busyRef.current || !user) return;
    busyRef.current = true;
    setPending(kind);
    setFeedback(null);
    try {
      await action();
      after?.();
      setFeedback({ tone: 'ok', text: done });
    } catch (error) {
      setFeedback({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Could not save. Nothing was changed.',
      });
    } finally {
      busyRef.current = false;
      setPending(null);
    }
  };

  const setStatus = (status: SurveyWindowStatus) => {
    const word = status === 'open' ? 'open' : status === 'paused' ? 'paused' : 'closed';
    const send = () =>
      void run(
        status,
        () =>
          changeSurveyConfig(
            (current) => statusChange(current, status, Date.now()),
            by,
            status === 'open' ? 'Survey opened' : `Survey ${word}`,
          ),
        `Confirmed by the server: the survey is now ${word}.`,
      );
    if (status === 'open') {
      send();
      return;
    }
    const cancels =
      config.opensAt != null && config.opensAt > now
        ? ` The scheduled opening on ${when(config.opensAt)} will be cancelled.`
        : '';
    const message = residentViewMessage({ ...config, ...statusChange(config, status, now) }, now);
    setConfirm({
      title: status === 'paused' ? 'Pause responses?' : 'Close the survey?',
      body: `Residents will not be able to submit until you reopen it. They will see: “${message}”${cancels}`,
      label: status === 'paused' ? 'Pause responses' : 'Close survey',
      run: send,
    });
  };

  const requestSave = () => {
    if (!dirty || pending || confirm || !online) return;
    if (scheduleError) {
      document.getElementById('survey-closes')?.focus();
      return;
    }
    const change = formChange;
    const summary = [
      schedulesOpening ? `Scheduled to open ${when(opensMs!)}` : null,
      changed.includes('opensAt') && !schedulesOpening
        ? opensMs != null
          ? `Opening time ${when(opensMs)}`
          : 'Opening time cleared'
        : null,
      changed.includes('closesAt')
        ? closesMs != null
          ? `Closing time ${when(closesMs)}`
          : 'Closing time cleared'
        : null,
      changed.includes('message') ? 'Resident message updated' : null,
      changed.includes('version') ? `Question set ${config.instrumentVersion} → ${form.version}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    const send = () =>
      void run(
        'save',
        () => changeSurveyConfig(() => change, by, summary),
        'Saved. Residents see this the next time they load the page.',
        () => setEdits({}),
      );
    const stops =
      effectiveSurveyStatus(config, now) === 'open' && effectiveSurveyStatus(next, now) !== 'open';
    if (stops) {
      setConfirm({
        title: 'This stops responses now',
        body: `With these times the survey is not open right now, so residents will not be able to submit. They will see: “${residentViewMessage(next, now)}”`,
        label: 'Save and stop responses',
        run: send,
      });
    } else if (changed.includes('version')) {
      setConfirm({
        title: `Switch to question set ${form.version}?`,
        body: `New responses will use the ${form.version} questions. Earlier responses stay labelled with the set they answered.`,
        label: 'Switch and save',
        run: send,
      });
    } else {
      send();
    }
  };
  saveRef.current = requestSave;

  if (!isSuperadmin) {
    return (
      <p className="na-error" role="alert">
        Only a superadmin can change whether the survey is open, paused, or closed.
      </p>
    );
  }

  // Changes need the server, so they are off while offline.
  const locked = pending !== null || !online;
  const patch = (value: Edits) => setEdits((prev) => ({ ...prev, ...value }));

  // Versions residents can really be given: the built-in set, and saved sets that were published.
  const options = [
    DEFAULT_INSTRUMENT_VERSION,
    ...sets.list
      .filter((s) => s.usable && (s.status === 'published' || s.status === 'archived'))
      .map((s) => s.version),
    config.instrumentVersion,
  ]
    .filter((v, i, all) => all.indexOf(v) === i)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((v) => ({ value: v, label: v === config.instrumentVersion ? `${v} (in use)` : v }));
  const liveSet = sets.list.find((s) => s.version === config.instrumentVersion);
  const mislabelled =
    sets.confirmed &&
    config.instrumentVersion !== DEFAULT_INSTRUMENT_VERSION &&
    !(liveSet?.status === 'published' && liveSet.usable);
  const canRepublish = liveSet?.status === 'archived' && liveSet.usable;

  const ready = responsesStatus === 'ready';
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/survey/`);
      setFeedback({ tone: 'ok', text: 'Survey link copied.' });
    } catch {
      setFeedback({ tone: 'error', text: 'Could not copy the link. Open the survey and copy its address.' });
    }
  };

  return (
    <section className="dash-page sc-page" aria-labelledby="survey-control-title">
      <div className="dash-page__header">
        <PageHeading
          id="survey-control-title"
          title="Survey control"
          sub="Open, pause or close the resident survey. Schedule and message changes apply when you save."
        />
        <div className="dash-page__tools adm-actions">
          <a
            href="/survey/"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-btn adm-btn--secondary"
          >
            View live survey
          </a>
          <Button variant="secondary" onClick={() => void copyLink()}>
            Copy link
          </Button>
        </div>
      </div>

      {loadError && !live ? (
        <EmptyState
          title="Could not load the survey settings"
          reason="Check your connection, then try again."
          action={
            <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          }
        />
      ) : (
        <DelayedLoading
          loading={!live}
          onRetry={() => setAttempt((n) => n + 1)}
          label="Loading current settings"
        >
          {!online || loadError || unconfirmed ? (
            <p className="sc-alert" role="status">
              {online ? 'Not confirmed by the server yet.' : 'You’re offline.'} This is the last copy
              saved on this device and may be out of date.
            </p>
          ) : null}

          <StatusCard
            state={surveyState(config, now)}
            config={config}
            now={now}
            pending={
              pending === 'open' || pending === 'paused' || pending === 'closed' ? pending : null
            }
            disabled={locked}
            secondaryOnly={dirty}
            onSet={setStatus}
          />

          <p
            className={`sc-feedback${feedback ? ` sc-feedback--${feedback.tone}` : ''}`}
            role={feedback?.tone === 'error' ? 'alert' : 'status'}
          >
            {pending
              ? slow
                ? 'Still waiting for the server. The change is not live until it is confirmed.'
                : 'Sending to the server…'
              : feedback?.text}
          </p>

          {mislabelled ? (
            <div className="sc-alert" role="alert">
              <p>
                <strong>No published question set for {config.instrumentVersion}.</strong> Residents
                get the built-in {DEFAULT_INSTRUMENT_VERSION} questions, but their responses are
                labelled {config.instrumentVersion}. Choose another question set below
                {canRepublish ? ', or publish this one again.' : '.'}
              </p>
              {canRepublish ? (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={pending === 'publish'}
                  disabled={locked}
                  onClick={() =>
                    void run(
                      'publish',
                      () => republishQuestionSet(config.instrumentVersion, by),
                      `${config.instrumentVersion} is published again.`,
                    )
                  }
                >
                  Publish {config.instrumentVersion} again
                </Button>
              ) : null}
            </div>
          ) : null}

          <div className="sc-layout">
            <form
              className="sc-col"
              noValidate
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                requestSave();
              }}
            >
              <section className="sc-card" aria-labelledby="sc-schedule-title">
                <h2 id="sc-schedule-title" className="sc-title">
                  Schedule (optional)
                </h2>
                <div className="sc-fields">
                  {(
                    [
                      ['opensAt', 'survey-opens', 'Opens at', null],
                      ['closesAt', 'survey-closes', 'Closes at', scheduleError],
                    ] as const
                  ).map(([key, id, label, error]) => (
                    <div key={key} className="sc-field">
                      <TextInput
                        id={id}
                        type="datetime-local"
                        label={label}
                        value={form[key]}
                        error={error}
                        onChange={(e) => patch({ [key]: e.target.value })}
                      />
                      {form[key] ? (
                        <Button variant="quiet" size="sm" onClick={() => patch({ [key]: '' })}>
                          Clear time
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>
                <p className="sc-hint">
                  Leave empty for no limit. Times are in this device’s time zone ({zone}).
                </p>
                {schedulesOpening && !scheduleError ? (
                  <p className="sc-hint">
                    When you save, the survey will open by itself {countdown(opensMs!, now)}.
                  </p>
                ) : null}
                {!schedulesOpening && next.status !== 'open' && (opensMs || closesMs) ? (
                  <p className="sc-hint">These times do nothing while the survey is {next.status}.</p>
                ) : null}
                {changed.includes('closesAt') && closesMs != null && closesMs <= now ? (
                  <p className="sc-hint">That closing time has already passed.</p>
                ) : null}
              </section>

              <section className="sc-card" aria-labelledby="sc-message-title">
                <h2 id="sc-message-title" className="sc-title">
                  Message to residents
                </h2>
                <Textarea
                  id="survey-message"
                  label="Shown whenever the survey is not open"
                  value={form.message}
                  rows={4}
                  onChange={(e) => patch({ message: e.target.value.slice(0, MESSAGE_MAX) })}
                />
                <p className="sc-hint">
                  {form.message.length}/{MESSAGE_MAX}. Leave empty to use the standard message: “
                  {defaultResidentMessage(next.status === 'open' ? 'paused' : next.status)}”
                </p>
                <div className="adm-actions" role="group" aria-label="Message templates">
                  {MESSAGE_TEMPLATES.map((tpl) => (
                    <Button
                      key={tpl.label}
                      variant="secondary"
                      size="sm"
                      onClick={() => patch({ message: tpl.text })}
                    >
                      {tpl.label}
                    </Button>
                  ))}
                  {form.message ? (
                    <Button variant="quiet" size="sm" onClick={() => patch({ message: '' })}>
                      Use standard message
                    </Button>
                  ) : null}
                </div>
              </section>

              <section className="sc-card" aria-labelledby="sc-version-title">
                <h2 id="sc-version-title" className="sc-title">
                  Question set
                </h2>
                <Select
                  id="survey-version"
                  label="Questions residents answer"
                  placeholder={null}
                  options={options}
                  value={form.version}
                  onChange={(e) => patch({ version: e.target.value })}
                />
                <p className="sc-hint">
                  Only published question sets are listed. Each response is labelled with its set
                  {ready ? `; ${stats.onVersion} so far use ${config.instrumentVersion}.` : '.'}
                </p>
              </section>

              {dirty ? (
                <div className="sc-savebar">
                  <Button variant="secondary" disabled={pending !== null} onClick={() => setEdits({})}>
                    Discard edits
                  </Button>
                  <p role="status">
                    {!online
                      ? 'You’re offline. Your edits are not saved.'
                      : scheduleError
                        ? 'Fix the schedule to save.'
                        : 'You have unsaved changes.'}
                  </p>
                  <Button
                    type="submit"
                    loading={pending === 'save'}
                    disabled={locked || Boolean(scheduleError)}
                  >
                    Save changes
                  </Button>
                </div>
              ) : null}
            </form>

            <aside className="sc-col" aria-label="Preview, responses and history">
              <ResidentPreview
                status={effectiveSurveyStatus(next, now)}
                message={residentViewMessage(next, now)}
              />
              <CountLedger
                label="Responses"
                total={records.length}
                totalNote={
                  responsesStatus === 'error'
                    ? 'Could not load responses'
                    : `of ${RESPONDENT_TARGET} target`
                }
                ariaLabel="Survey summary"
                loading={responsesStatus === 'loading'}
                empty={!ready}
                rows={[
                  { label: 'Last 7 days', value: stats.lastWeek, note: '' },
                  {
                    label: 'Latest',
                    value: stats.latest ? formatRelativeTime(stats.latest, now) : 'None yet',
                    note: '',
                  },
                ]}
              />
              <ChangeHistory
                entries={history}
                onRetry={() => setAttempt((n) => n + 1)}
                now={now}
                onStart={() => document.getElementById('survey-opens')?.focus()}
              />
              {live?.exists ? (
                <div>
                  <Button
                    variant="quiet"
                    size="sm"
                    className="sc-reset"
                    loading={pending === 'reset'}
                    disabled={locked}
                    onClick={() =>
                      setConfirm({
                        title: 'Reset all survey settings?',
                        body: `The survey becomes open with question set ${DEFAULT_INSTRUMENT_VERSION}, no schedule and the standard messages.`,
                        label: 'Reset settings',
                        run: () =>
                          void run(
                            'reset',
                            () => resetSurveyConfig(by),
                            'Reset. The survey is open with the standard settings.',
                            () => setEdits({}),
                          ),
                      })
                    }
                  >
                    Reset all settings
                  </Button>
                </div>
              ) : null}
            </aside>
          </div>
        </DelayedLoading>
      )}

      <ConfirmDeleteModal
        open={confirm !== null}
        title={confirm?.title ?? ''}
        body={confirm?.body ?? ''}
        confirmLabel={confirm?.label ?? 'Confirm'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          confirm?.run();
        }}
      />
    </section>
  );
}
