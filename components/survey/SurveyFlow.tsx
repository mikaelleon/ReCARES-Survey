'use client';

import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { remainingLabel, useSurveyProgress, useThrottled } from '@/components/survey/useSurveyProgress';
import { SaveStatus } from '@/components/survey/SaveStatus';
import { readStoredSize, writeSize, SIZE_SCALE, type TextSize } from '@/components/survey/TextSizeControl';
import { StepPager } from '@/components/survey/StepPager';
import { useAutoAdvance } from '@/components/survey/useAutoAdvance';
import { StickyProgress } from '@/components/survey/StickyProgress';
import { ReviewSummary } from '@/components/survey/ReviewSummary';
import { LeaveSurvey } from '@/components/survey/LeaveSurvey';
import { RichText } from '@/components/survey/RichText';
import { CONSENT_NOTICE_VERSION, COPY } from '@/survey/copy';
import { InstrumentStep } from '@/components/survey/InstrumentStep';
import {
  SurveyLanguageProvider,
  SurveyLanguageToggle,
  useSurveyLanguage,
  useT,
} from '@/components/survey/SurveyLanguage';
import { submitNeedsAssessment } from '@/lib/firebase/firestore';
import { loadLiveInstrument } from '@/lib/firebase/instruments';
import { getSurveyConfig } from '@/lib/firebase/surveyConfig';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import { DRAFT_INSTRUMENT_V2 } from '@/survey/draftInstrumentV2';
import { DRAFT_INSTRUMENT_V4 } from '@/survey/draftInstrumentV4';
import {
  activeStepNumbers,
  chunkCodes,
  conditionRefs,
  firstStepNumber,
  groupQuestionRoots,
  isRequired,
  visibleQuestions,
  nextStepNumber,
  normalizeAnswers as normalizeWith,
  pageProgress,
  stepChunks,
  previousStepNumber,
  reconcileChunks,
  resolveStepSubtitle,
  resolveStepTitle,
  splitIntoChunks,
  stepAccess,
  stepRoster,
  validateStep as validateWith,
  type Answers,
  type Instrument,
} from '@/survey/model';
import {
  clearDraft,
  deviceAlreadySubmitted,
  draftNeedsConsent,
  markSubmittedOnDevice,
  readDraft,
  surveyDraftWriter,
  type SurveyDraft,
} from '@/survey/draft';
import {
  DEFAULT_SURVEY_CONFIG,
  residentSurveyMessage,
  surveyAcceptsResponses,
  type SurveyConfig,
} from '@/survey/instrument';
import type { SurveyAnswers, SurveyResponseDocument } from '@/survey/schema';

type Screen = 'welcome' | 'step' | 'review';

function screenSubtitle(screen: Screen): string {
  if (screen === 'review') {
    return 'Check your answers. Use Edit to change a section, then send when you are ready.';
  }
  return '';
}

const MIN_MS_BEFORE_SUBMIT = 30_000;

const branchDriverCache = new WeakMap<Instrument, Set<string>>();

/** Question codes whose change can hide, skip, or drop other stored answers. */
function branchDrivers(inst: Instrument): Set<string> {
  const cached = branchDriverCache.get(inst);
  if (cached) return cached;
  const codes = new Set<string>();
  const add = (cond: Parameters<typeof conditionRefs>[0]) => {
    if (!cond) return;
    conditionRefs(cond).forEach((ref) => codes.add(ref));
  };
  for (const question of inst.questions) {
    add(question.showWhen);
    add(question.skipCodeWhen);
    for (const option of question.options ?? []) add(option.showWhen);
  }
  branchDriverCache.set(inst, codes);
  return codes;
}

function patchNeedsNormalize(inst: Instrument, next: Answers): boolean {
  const drivers = branchDrivers(inst);
  for (const key of Object.keys(next)) {
    if (drivers.has(key)) return true;
    const base = key.endsWith('Details')
      ? key.slice(0, -'Details'.length)
      : key.endsWith('_other')
        ? key.slice(0, -'_other'.length)
        : key;
    const question = inst.questions.find((item) => item.code === base);
    if (question?.type === 'nested_multi') return true;
  }
  return false;
}

function sameStored(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      if (!Object.is(a[index], b[index])) return false;
    }
    return true;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = Object.keys(left);
    if (keys.length !== Object.keys(right).length) return false;
    for (const key of keys) {
      if (!sameStored(left[key], right[key])) return false;
    }
    return true;
  }
  return false;
}

function sameAnswers(a: Answers, b: Answers): boolean {
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  for (const key of aKeys) {
    if (!sameStored(a[key], b[key])) return false;
  }
  return true;
}

let normalizeTimer = 0;

/** Run after the selection has painted. Skips a second render when nothing else changed. */
function scheduleNormalize(
  inst: Instrument,
  setAnswers: (update: (prev: Answers) => Answers) => void,
) {
  if (normalizeTimer) window.clearTimeout(normalizeTimer);
  normalizeTimer = window.setTimeout(() => {
    normalizeTimer = 0;
    setAnswers((prev) => {
      const normalized = normalizeWith(inst, prev);
      return sameAnswers(prev, normalized) ? prev : normalized;
    });
  }, 0);
}

function deviceClass(): 'phone' | 'computer' {
  return window.matchMedia('(max-width: 767px)').matches ? 'phone' : 'computer';
}

function dateOnly(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function newResponseId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `r-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function storageWorks(): boolean {
  try {
    window.localStorage.setItem('recares-na-probe', '1');
    window.localStorage.removeItem('recares-na-probe');
    return true;
  } catch {
    return false;
  }
}

/** One quiet line under the page title: how much is left. Spoken once per page, never on every answer. */
function HeadRemain({
  position,
  total,
  remaining,
  pageKey,
}: {
  position: number;
  total: number;
  remaining: number;
  pageKey: string;
}) {
  const t = useT();
  const { lang } = useSurveyLanguage();
  const fil = lang === 'FIL';
  const shown = useThrottled(remaining, 600);
  const latest = useRef({ shown, position, total });
  latest.current = { shown, position, total };
  const [announce, setAnnounce] = useState('');
  useEffect(() => {
    const now = latest.current;
    setAnnounce(`${t('Page')} ${now.position} ${t('of')} ${now.total}.${t(remainingLabel(now.shown, fil))}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey, fil]);
  return (
    <>
      <span className="visually-hidden" role="status" aria-live="polite">
        {announce}
      </span>
    </>
  );
}

export function SurveyFlow() {
  return (
    <SurveyLanguageProvider>
      <SurveyFlowInner />
    </SurveyLanguageProvider>
  );
}

function SurveyFlowInner() {
  const t = useT();
  const { setOverrides, lang: uiLang } = useSurveyLanguage();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>('welcome');
  const [step, setStep] = useState(1);
  const [chunk, setChunk] = useState(0);
  const [lock, setLock] = useState<{ stepId: string; codes: string[][] } | null>(null);
  const [lastStepReached, setLastStepReached] = useState(0);
  const [instrument, setInstrument] = useState<Instrument>(DEFAULT_INSTRUMENT);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [e1, setE1] = useState<'agree' | 'decline' | ''>('');
  const [e2, setE2] = useState<'yes' | 'no' | ''>('');
  const [consentedAt, setConsentedAt] = useState(0);
  const [hasDraft, setHasDraft] = useState(false);
  /** The saved draft predates the current privacy notice, so consent is asked again before resuming. */
  const [reconsent, setReconsent] = useState(false);
  const [alreadySent, setAlreadySent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmRef = useRef<HTMLDialogElement | null>(null);
  const [saveStamp, setSaveStamp] = useState(0);
  const [size, setSize] = useState<TextSize>('normal');
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const mounted = useRef(false);
  const depth = useRef(0);
  const storageOk = useRef(true);
  const [surveyConfig, setSurveyConfig] = useState<SurveyConfig>(DEFAULT_SURVEY_CONFIG);

  // Text size is read before the first paint of the survey (the flow renders nothing until it is ready).
  useLayoutEffect(() => {
    setSize(readStoredSize());
  }, []);

  useEffect(() => {
    let cancelled = false;
    setAlreadySent(deviceAlreadySubmitted());
    storageOk.current = storageWorks();
    const finish = (config: SurveyConfig, live: Instrument) => {
      if (cancelled) return;
      const draft = readDraft();
      // A draft from another instrument version may not fit these questions.
      const usable = draft && (!draft.instrumentVersion || draft.instrumentVersion === live.version);
      if (draft && !usable) clearDraft();
      setSurveyConfig(config);
      setInstrument(live);
      setOverrides(live.translations ?? {});
      setHasDraft(Boolean(usable));
      setReconsent(Boolean(draft && usable && draftNeedsConsent(draft, CONSENT_NOTICE_VERSION)));
      setReady(true);
    };
    // Local development only: /survey?instrument=v2 loads the bundled draft v2 without reading Firestore.
    if (process.env.NODE_ENV !== 'production' && new URLSearchParams(window.location.search).get('instrument') === 'v2') {
      finish(DEFAULT_SURVEY_CONFIG, structuredClone(DRAFT_INSTRUMENT_V2));
      return () => {
        cancelled = true;
      };
    }
    // Same for the generated v4: /survey?instrument=v4
    if (process.env.NODE_ENV !== 'production' && new URLSearchParams(window.location.search).get('instrument') === 'v4') {
      finish(DEFAULT_SURVEY_CONFIG, structuredClone(DRAFT_INSTRUMENT_V4));
      return () => {
        cancelled = true;
      };
    }
    const fallback = window.setTimeout(() => finish(DEFAULT_SURVEY_CONFIG, DEFAULT_INSTRUMENT), 8000);
    void getSurveyConfig()
      .then(async (config) => ({ config, live: await loadLiveInstrument(config) }))
      .then(({ config, live }) => {
        window.clearTimeout(fallback);
        finish(config, live);
      })
      .catch(() => {
        window.clearTimeout(fallback);
        finish(DEFAULT_SURVEY_CONFIG, DEFAULT_INSTRUMENT);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stepCount = instrument.steps.length;
  const active = activeStepNumbers(instrument, answers);
  const roster = stepRoster(instrument, answers, step);
  const access = stepAccess(instrument, answers);
  const lastActive = active[active.length - 1] ?? stepCount;
  const stepDef = instrument.steps[step - 1];
  const surveyProgress = useSurveyProgress(instrument, answers);

  // The cards of this step, split into pages. While the respondent stays on the step the split is
  // frozen (`lock`), so answering never moves a card to another page under their finger.
  const stepVisible = useMemo(
    () => (stepDef ? visibleQuestions(instrument, stepDef.id, answers) : []),
    [instrument, stepDef, answers],
  );
  const chunks = useMemo(() => {
    const roots = groupQuestionRoots(stepVisible).roots;
    return lock && stepDef && lock.stepId === stepDef.id ? reconcileChunks(lock.codes, roots) : splitIntoChunks(roots);
  }, [stepVisible, lock, stepDef]);
  const chunkIndex = Math.min(chunk, Math.max(0, chunks.length - 1));
  const chunkTotal = Math.max(1, chunks.length);
  const { position, total } = useMemo(
    () => pageProgress(instrument, answers, step, chunkIndex, chunkTotal),
    [instrument, answers, step, chunkIndex, chunkTotal],
  );

  useEffect(() => {
    if (chunk !== chunkIndex) setChunk(chunkIndex);
  }, [chunk, chunkIndex]);

  /** Open a step on one of its pages. `at` is a page number or 'last'. Pages are split from `ans`. */
  const goTo = (stepNumber: number, at: number | 'last', ans: Answers) => {
    const def = instrument.steps[stepNumber - 1];
    const fresh = def ? splitIntoChunks(groupQuestionRoots(visibleQuestions(instrument, def.id, ans)).roots) : [];
    setLock(def ? { stepId: def.id, codes: fresh.map((c) => c.map((q) => q.code)) } : null);
    setStep(stepNumber);
    setChunk(at === 'last' ? Math.max(0, fresh.length - 1) : Math.max(0, Math.min(at, fresh.length - 1)));
  };

  /** Browser history entry per forward move, so the browser Back button steps back one page. */
  const pushPage = () => {
    try {
      depth.current += 1;
      window.history.pushState({ sx: depth.current }, '');
    } catch {
      /* history blocked: the on-page Back button still works */
    }
  };

  /** First page of a step that still has a problem (so Edit and "Answer now" land on it). */
  const firstProblemPage = (stepNumber: number): number => {
    const def = instrument.steps[stepNumber - 1];
    if (!def) return 0;
    const problems = Object.keys(validateWith(instrument, stepNumber, answers)).map((k) => k.replace(/_other$/, ''));
    if (problems.length === 0) return 0;
    const visible = visibleQuestions(instrument, def.id, answers);
    const fresh = splitIntoChunks(groupQuestionRoots(visible).roots);
    const found = fresh.findIndex((c) => {
      const codes = chunkCodes(c, visible);
      return problems.some((p) => codes.has(p));
    });
    return Math.max(0, found);
  };

  /** First shown step that still has a required answer, opened on the page that holds it. */
  const openFirstGap = () => {
    let next: number | undefined;
    access.missing.forEach((count, stepNumber) => {
      if (next == null && count > 0) next = stepNumber;
    });
    if (next == null) return;
    setSubmitError('');
    setErrors({});
    pushPage();
    goTo(next, firstProblemPage(next), answers);
    setScreen('step');
  };

  useEffect(() => {
    const writer = surveyDraftWriter();
    const shouldSave = ready && !sent && (screen === 'step' || screen === 'review');
    if (!shouldSave) {
      writer.flush(true);
      return;
    }
    const draft: SurveyDraft = {
      answers,
      currentStep: screen === 'review' ? stepCount + 1 : step,
      stepId: screen === 'review' ? undefined : stepDef?.id,
      chunk: screen === 'review' ? undefined : chunkIndex,
      lastStepReached,
      consentedAt,
      // Steps and review are only reachable after agreeing to the current notice.
      consentNoticeVersion: CONSENT_NOTICE_VERSION,
      instrumentVersion: instrument.version,
    };
    writer.schedule(draft, () => setSaveStamp(Date.now()));
    const flushNow = () => {
      writer.flush(true);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', onHide);
      writer.release();
    };
  }, [ready, sent, screen, step, stepDef, chunkIndex, answers, lastStepReached, consentedAt, instrument.version, stepCount]);

  // Only when the browser cannot keep a draft: warn before leaving with answers that would be lost.
  useEffect(() => {
    if (storageOk.current || sent || Object.keys(answers).length === 0) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [answers, sent]);

  // New page: return to the top and move focus to the heading so keyboard and
  // screen-reader users start at the new content.
  useEffect(() => {
    if (!ready) return;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    titleRef.current?.focus({ preventScroll: true });
  }, [ready, screen, step, chunkIndex]);

  // All sizes: after a single-choice answer, glide to the next question.
  useAutoAdvance(ready && screen === 'step');

  // Validation failed: bring the first problem into view and focus it.
  const focusFirstError = useCallback(() => {
    const card = document.querySelector<HTMLElement>('.survey-card--error');
    if (!card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.querySelector<HTMLElement>('input, button, textarea, select')?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (Object.values(errors).every((message) => !message)) return;
    focusFirstError();
  }, [errors, focusFirstError]);

  const patch = (next: Answers) => {
    setAnswers((prev) => {
      let changed = false;
      for (const key of Object.keys(next)) {
        if (!Object.is(prev[key], next[key])) changed = true;
      }
      if (!changed) return prev;
      return { ...prev, ...next };
    });
    setErrors((current) => {
      for (const message of Object.values(current)) {
        if (message) return {};
      }
      return current;
    });
    if (patchNeedsNormalize(instrument, next)) scheduleNormalize(instrument, setAnswers);
  };

  const resume = () => {
    if (!surveyAcceptsResponses(surveyConfig.status)) return;
    const draft = readDraft();
    if (!draft) return;
    if (draftNeedsConsent(draft, CONSENT_NOTICE_VERSION)) {
      if (!confirmConsent()) return;
      setReconsent(false);
    }
    const restored = normalizeWith(instrument, draft.answers as Answers);
    setAnswers(restored);
    setLastStepReached(draft.lastStepReached);
    setConsentedAt(draft.consentedAt || Date.now());
    pushPage();
    if (draft.currentStep > stepCount) {
      setScreen('review');
      setStep(lastActive);
      return;
    }
    // Newer drafts name the step; older ones only have its number.
    const byId = draft.stepId ? instrument.steps.findIndex((s) => s.id === draft.stepId) + 1 : 0;
    const stepNumber = byId > 0 ? byId : Math.min(stepCount, Math.max(1, draft.currentStep));
    goTo(stepNumber, draft.chunk ?? 0, restored);
    setScreen('step');
  };

  const startAgain = () => {
    if (!surveyAcceptsResponses(surveyConfig.status)) return;
    const ok = window.confirm(t('Start again? Your saved answers on this device will be erased.'));
    if (!ok) return;
    clearDraft();
    setAnswers({});
    setLastStepReached(0);
    setE1('');
    setE2('');
    setErrors({});
    setHasDraft(false);
    setReconsent(false);
  };

  /** True when both boxes are ticked. Otherwise shows the errors and focuses the first open box. */
  const confirmConsent = (): boolean => {
    if (e1 !== 'agree' || e2 !== 'yes') {
      const next: Record<string, string> = { consent: 'Please tick both boxes to continue' };
      if (e1 !== 'agree') next.E1 = 'Please tick this box to continue.';
      if (e2 !== 'yes') next.E2 = 'Please tick this box to continue.';
      setErrors(next);
      window.setTimeout(() => {
        document.getElementById(e1 !== 'agree' ? 'E1-input' : 'E2-input')?.focus();
      }, 0);
      return false;
    }
    setErrors({});
    return true;
  };

  const startSurvey = () => {
    if (!surveyAcceptsResponses(surveyConfig.status)) return;
    if (!confirmConsent()) return;
    setConsentedAt(Date.now());
    setLastStepReached(0);
    pushPage();
    goTo(firstStepNumber(instrument, answers), 0, answers);
    setScreen('step');
  };

  const continueStep = () => {
    const all = validateWith(instrument, step, answers);
    const here = chunkCodes(chunks[chunkIndex] ?? [], stepVisible);
    const onThisPage: Record<string, string> = {};
    for (const [key, message] of Object.entries(all)) {
      if (here.has(key.replace(/_other$/, ''))) onThisPage[key] = message;
    }
    const isLastPage = chunkIndex >= chunks.length - 1;
    // On the last page of a step, also catch a question left open on an earlier page.
    const nextErrors = isLastPage ? all : onThisPage;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (isLastPage && Object.keys(onThisPage).length === 0) {
        const visible = stepVisible;
        const target = chunks.findIndex((c) => {
          const codes = chunkCodes(c, visible);
          return Object.keys(all).some((k) => codes.has(k.replace(/_other$/, '')));
        });
        if (target >= 0) setChunk(target);
      }
      return;
    }
    const normalized = normalizeWith(instrument, answers);
    setAnswers(normalized);
    if (!isLastPage) {
      pushPage();
      setChunk(chunkIndex + 1);
      return;
    }
    setLastStepReached(step);
    const following = nextStepNumber(instrument, normalized, step);
    pushPage();
    if (following == null) {
      setScreen('review');
      return;
    }
    goTo(following, 0, normalized);
  };

  /** One page back. Runs for the on-page Back button and the browser Back button alike. */
  const goBack = () => {
    setErrors({});
    setConfirmOpen(false);
    if (screen === 'review') {
      setScreen('step');
      goTo(lastActive, 'last', answers);
      return;
    }
    if (screen === 'step') {
      if (chunkIndex > 0) {
        setChunk(chunkIndex - 1);
        return;
      }
      const earlier = previousStepNumber(instrument, answers, step);
      if (earlier != null) {
        goTo(earlier, 'last', answers);
        return;
      }
      setScreen('welcome');
    }
  };
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const to = typeof event.state?.sx === 'number' ? (event.state.sx as number) : 0;
      if (to < depth.current) {
        depth.current = to;
        goBackRef.current();
      } else {
        depth.current = to;
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const back = () => {
    if (depth.current > 0) window.history.back();
    else goBack();
  };

  const submit = async () => {
    if (!access.complete) {
      setSubmitError('Finish the required questions before sending.');
      return;
    }
    if (honeypot.trim()) {
      setSubmitError('Please review your answers and try again.');
      return;
    }
    const liveConfig = await getSurveyConfig();
    setSurveyConfig(liveConfig);
    if (!surveyAcceptsResponses(liveConfig.status)) {
      setSubmitError(residentSurveyMessage(liveConfig));
      return;
    }
    if (Date.now() - consentedAt < MIN_MS_BEFORE_SUBMIT) {
      setSubmitError('Please take a moment to review your answers before submitting.');
      return;
    }
    const finalAnswers = normalizeWith(instrument, answers) as Partial<SurveyAnswers>;
    const document: SurveyResponseDocument = {
      responseId: newResponseId(),
      submittedDate: dateOnly(),
      status: 'complete',
      lastStepReached: lastActive,
      deviceClass: deviceClass(),
      answers: finalAnswers,
      instrumentVersion: instrument.version,
      consentGiven: true,
      consentNoticeVersion: CONSENT_NOTICE_VERSION,
    };
    setSubmitting(true);
    setSubmitError('');
    try {
      await submitNeedsAssessment(document);
      setSent(true);
      clearDraft();
      markSubmittedOnDevice();
      router.push('/survey/thank-you');
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: string }).code)
          : '';
      const closed =
        error instanceof Error && error.message === 'SURVEY_WINDOW_CLOSED';
      if (closed || code === 'permission-denied') {
        setSubmitError(residentSurveyMessage(liveConfig));
      } else {
        setSubmitError('The response could not be saved. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // The send dialog is a native modal: focus is trapped, Escape closes it and focus returns.
  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (confirmOpen && !dialog.open) dialog.showModal();
    if (!confirmOpen && dialog.open) dialog.close();
  }, [confirmOpen]);

  if (!ready) return null;

  const privacyBody = (
    <>
      <p className="sx-privacy__text"><RichText text={t(COPY.privacyPurpose)} /></p>
      <p className="sx-privacy__text"><RichText text={t(COPY.privacyChoice)} /></p>
      <p className="sx-privacy__text"><RichText text={t(COPY.privacyData)} /></p>
      <p className="sx-privacy__text"><RichText text={t(COPY.privacyInterview)} /></p>
      <p className="sx-privacy__text"><RichText text={t(COPY.privacyAnonymity)} /></p>
      <p className="sx-privacy__text"><RichText text={t(COPY.privacyStorage)} /></p>
      <p className="sx-privacy__text">
        {t(COPY.privacyContact)}{' '}
        <a href="/#contact" target="_blank" rel="noopener noreferrer">{t(COPY.privacyContactLink)}</a>.
      </p>
    </>
  );

  const title =
    screen === 'welcome'
      ? 'Resident Needs Assessment Survey'
      : screen === 'review'
        ? 'Review and send'
        : stepDef
          ? resolveStepTitle(stepDef, answers)
          : '';
  const subtitle =
    screen === 'step' && stepDef ? resolveStepSubtitle(stepDef, answers) : screenSubtitle(screen);
  const hasRequired = stepDef ? visibleQuestions(instrument, stepDef.id, answers).some(isRequired) : false;
  const errorCount = Object.entries(errors).filter(([key, message]) => key !== 'consent' && Boolean(message)).length;
  const accepting = surveyAcceptsResponses(surveyConfig.status);
  const barProgress =
    screen === 'review' ? 1 : screen === 'step' ? Math.max(0.02, surveyProgress.fill) : null;
  // "Page X of Y" counts pages of the survey the way the pager list does: steps the answers
  // rule out are not counted.
  const countedRoster = roster.filter((item) => item.plan !== 'hidden');
  const pageNo = Math.max(1, countedRoster.findIndex((item) => item.number === step) + 1);
  // A long page is shown in parts. Say which part, so "Page 8 of 14" never hides that more follows.
  const partsText = chunks.length > 1 ? `${t('Part')} ${chunkIndex + 1} ${t('of')} ${chunks.length}` : '';
  const pageText = `${t('Page')} ${pageNo} ${t('of')} ${Math.max(1, countedRoster.length)}${partsText ? ` · ${partsText}` : ''}`;
  // How many parts each shown page has right now; the current page uses its frozen split.
  const partsOf = new Map<number, number>();
  roster.forEach((item) => {
    if (!item.shown) return;
    const def = instrument.steps[item.number - 1];
    if (!def) return;
    const count = item.number === step ? chunks.length : stepChunks(instrument, def.id, answers).length;
    if (count > 1) partsOf.set(item.number, count);
  });
  const leftWord = uiLang === 'FIL' ? 'natitira' : 'left';
  const leftShort = `${surveyProgress.remaining} ${leftWord}`;
  const arrowBack = <ArrowLeft size={18} strokeWidth={2.4} aria-hidden="true" />;
  const arrowNext = <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />;
  const lastPageOfSurvey =
    screen === 'step' && chunkIndex >= chunks.length - 1 && nextStepNumber(instrument, answers, step) == null;
  const nextLabel = lastPageOfSurvey ? t('Review answers') : t('Next');
  const onSteps = screen === 'step' || screen === 'review';
  let gapTotal = 0;
  access.missing.forEach((count) => {
    gapTotal += count;
  });

  return (
    <div
      className="survey-flow survey-flow--wide sx-flow"
      data-screen={screen}
      data-sx-size={size}
      style={{ ['--sx-scale' as string]: SIZE_SCALE[size] }}
    >
      <StickyProgress
        progress={barProgress}
        label={screen === 'step' ? pageText : screen === 'review' ? t('Review') : undefined}
      >
        <LeaveSurvey hasProgress={onSteps} />
        <div className="sx-topbar__center">
          {onSteps ? (
            <StepPager
              roster={roster}
              current={screen === 'review' ? 'review' : step}
              reachable={access.reachable}
              done={access.done}
              reviewReachable={access.review}
              missing={access.missing}
              parts={partsOf}
              part={chunkIndex}
              visitedThrough={Math.max(lastStepReached, step)}
              titleOf={(n) => t(resolveStepTitle(instrument.steps[n - 1]!, answers))}
              label={screen === 'review' ? t('Review') : leftShort}
              labelLong={screen === 'review' ? t('Review') : `${pageText} · ${leftShort}`}
              onGo={(n) => {
                setErrors({});
                pushPage();
                const gap = access.missing.get(n) ?? 0;
                goTo(n, gap > 0 ? firstProblemPage(n) : 0, answers);
                setScreen('step');
              }}
              onReview={() => {
                setErrors({});
                pushPage();
                setScreen('review');
              }}
            />
          ) : null}
        </div>
        <SurveyLanguageToggle
          size={size}
          onSize={(next) => {
            setSize(next);
            writeSize(next);
          }}
        />
      </StickyProgress>

      <div className="survey-body sx-col">
        <div className="sx-page" key={`${screen}-${step}-${chunkIndex}`}>
          <header className="sx-head">
            {onSteps ? (
              <div className="sx-head__meta">
                {screen === 'step' && hasRequired ? (
                  <span className="sx-head__req">
                    <span aria-hidden="true">*</span> {t('Required')}
                  </span>
                ) : null}
                <SaveStatus stamp={saveStamp} />
              </div>
            ) : null}
            <h1 ref={titleRef} tabIndex={-1} id="sx-title" className="sx-head__title">
              {title ? t(title) : title}
            </h1>
            {subtitle ? <p className="sx-head__sub">{t(subtitle)}</p> : null}
            {screen === 'step' ? (
              <HeadRemain
                position={pageNo}
                total={Math.max(1, countedRoster.length)}
                remaining={surveyProgress.remaining}
                pageKey={`${screen}-${step}-${chunkIndex}`}
              />
            ) : null}
          </header>

          {screen === 'welcome' ? (
            <div className="survey-questions sx-stack">
              {!accepting ? (
                <div className="survey-card sx-prose">
                  <p className="na-intro">{residentSurveyMessage(surveyConfig)}</p>
                </div>
              ) : (
                <>
                  {alreadySent ? (
                    <div className="survey-card sx-prose">
                      <p className="na-intro"><RichText text={t(COPY.alreadySent)} /></p>
                    </div>
                  ) : null}
                  <section className="survey-card sx-intro" aria-label={t('About this survey')}>
                    <p><RichText text={t(COPY.welcomeSummary)} /></p>
                    <ul>
                      {[COPY.welcomePoint1, COPY.welcomePoint2, COPY.welcomePoint3, COPY.welcomePoint4, COPY.welcomePoint5].map((point) => (
                        <li key={point}><RichText text={t(point)} /></li>
                      ))}
                    </ul>
                  </section>
                  <details className="survey-card sx-privacy sx-privacy--fold">
                    <summary>{t(COPY.privacyMore)}</summary>
                    {privacyBody}
                  </details>
                  {hasDraft ? <p className="survey-resume-note sx-note">{t(COPY.resume)}</p> : null}
                  {reconsent ? <p className="sx-note">{t(COPY.reconsent)}</p> : null}
                  {!hasDraft || reconsent ? (
                    <div className={errors.consent ? 'survey-card survey-card--error' : 'survey-card'}>
                      <div className="na-checks" role="group" aria-label={t('Consent')}>
                        <label className="na-check">
                          <input
                            id="E1-input"
                            type="checkbox"
                            checked={e1 === 'agree'}
                            aria-invalid={errors.E1 ? true : undefined}
                            aria-describedby={errors.E1 ? 'E1-error' : undefined}
                            onChange={(event) => {
                              setE1(event.target.checked ? 'agree' : '');
                              setErrors({});
                            }}
                          />
                          <span className="na-box" aria-hidden="true">
                            {e1 === 'agree' ? '✓' : ''}
                          </span>
                          <span>
                            <RichText text={t(COPY.consentAgree)} />
                          </span>
                        </label>
                        {errors.E1 ? (
                          <p id="E1-error" className="na-error">
                            {t(errors.E1)}
                          </p>
                        ) : null}
                        <label className="na-check">
                          <input
                            id="E2-input"
                            type="checkbox"
                            checked={e2 === 'yes'}
                            aria-invalid={errors.E2 ? true : undefined}
                            aria-describedby={errors.E2 ? 'E2-error' : undefined}
                            onChange={(event) => {
                              setE2(event.target.checked ? 'yes' : '');
                              setErrors({});
                            }}
                          />
                          <span className="na-box" aria-hidden="true">
                            {e2 === 'yes' ? '✓' : ''}
                          </span>
                          <span>
                            <RichText text={t(COPY.consentEligible)} />
                          </span>
                        </label>
                        {errors.E2 ? (
                          <p id="E2-error" className="na-error">
                            {t(errors.E2)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                  {errors.consent ? (
                    <p className="na-error survey-error-summary sx-error-summary" role="alert">
                      <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
                      <span>{t(errors.consent)}</span>
                    </p>
                  ) : null}
                </>
              )}
            </div>
          ) : null}

          {screen === 'step' ? (
            <>
              {errorCount > 0 ? (
                <p className="na-error survey-error-summary sx-error-summary" role="alert">
                  <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
                  <button type="button" className="sx-error-link" onClick={focusFirstError}>
                    {errorCount === 1
                      ? t('1 question needs an answer')
                      : `${errorCount} ${t('questions need an answer')}`}
                  </button>
                </p>
              ) : null}
              <div className="survey-questions sx-stack">
                {stepDef ? (
                  <InstrumentStep
                    instrument={instrument}
                    step={stepDef}
                    answers={answers}
                    errors={errors}
                    onPatch={patch}
                    chunk={chunks[chunkIndex]}
                    showIntro={chunkIndex === 0}
                  />
                ) : null}
              </div>
            </>
          ) : null}

          {screen === 'review' ? (
            <>
              <ReviewSummary
                instrument={instrument}
                answers={answers}
                onEdit={(stepNumber) => {
                  setErrors({});
                  pushPage();
                  goTo(stepNumber, firstProblemPage(stepNumber), answers);
                  setScreen('step');
                }}
              />
              {/* Honeypot for bots: hidden from sight and from screen readers. */}
              <div className="visually-hidden" aria-hidden="true">
                <label htmlFor="company">{t('Company')}</label>
                <input
                  id="company"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                />
              </div>
              {submitError ? (
                <p className="na-error sx-error-summary" role="alert">
                  <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
                  <span>{t(submitError)}</span>
                </p>
              ) : null}
            </>
          ) : null}
        </div>

        {screen === 'welcome' ? (
          <div className="sx-actions sx-actions--stack">
            {accepting ? (
              hasDraft ? (
                <>
                  <button type="button" className="sx-btn sx-btn--primary" onClick={resume}>
                    {t('Continue where you stopped')}
                  </button>
                  <button type="button" className="sx-textbtn" onClick={startAgain}>
                    {t('Start again')}
                  </button>
                </>
              ) : (
                <button type="button" className="sx-btn sx-btn--primary" onClick={startSurvey}>
                  {t('Start the survey')}
                </button>
              )
            ) : (
              <Link href="/" className="sx-btn sx-btn--secondary">
                {t('Back to home')}
              </Link>
            )}
          </div>
        ) : null}

        {screen === 'step' ? (
          <div className="sx-actions sx-actions--nav">
            <button type="button" className="sx-btn sx-btn--secondary sx-btn--back" onClick={back}>
              {arrowBack}
              {t('Back')}
            </button>
            <button type="button" className="sx-btn sx-btn--primary sx-btn--next" onClick={continueStep}>
              {nextLabel}
              {arrowNext}
            </button>
          </div>
        ) : null}

        {screen === 'review' ? (
          <div className="sx-actions sx-actions--nav">
            <button type="button" className="sx-btn sx-btn--secondary sx-btn--back" onClick={back}>
              {arrowBack}
              {t('Back')}
            </button>
            <button
              type="button"
              className="sx-btn sx-btn--primary sx-btn--next"
              data-state={sent ? 'success' : submitting ? 'loading' : undefined}
              aria-busy={submitting || undefined}
              onClick={() => {
                if (submitting || sent) return;
                if (!access.complete) {
                  openFirstGap();
                  return;
                }
                setConfirmOpen(true);
              }}
            >
              {sent ? <Check size={18} strokeWidth={2.6} aria-hidden="true" /> : null}
              {access.complete
                ? t('Send my answers')
                : gapTotal === 1
                  ? t('Answer 1 missing question')
                  : `${t('Answer')} ${gapTotal} ${t('missing questions')}`}
            </button>
          </div>
        ) : null}
      </div>

      {/* Always mounted so close() can return focus. The class is set only while open,
          because .sx-confirm sets display and would show a closed dialog. */}
      <dialog
        ref={confirmRef}
        className={confirmOpen ? 'sx-confirm' : undefined}
        style={{ boxSizing: 'border-box', width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', margin: 0, border: 0 }}
        role="alertdialog"
        aria-labelledby="sx-confirm-title"
        onClose={() => setConfirmOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setConfirmOpen(false);
        }}
      >
        <div className="sx-confirm__box">
          <h2 id="sx-confirm-title" className="sx-confirm__title">
            {t('Send your answers?')}
          </h2>
          <p className="sx-confirm__text">{t('You cannot change them after sending.')}</p>
          <div className="sx-actions sx-actions--nav">
            <button
              type="button"
              className="sx-btn sx-btn--secondary sx-btn--back"
              onClick={() => setConfirmOpen(false)}
            >
              {t('Go back')}
            </button>
            <button
              type="button"
              className="sx-btn sx-btn--primary sx-btn--next"
              onClick={() => {
                setConfirmOpen(false);
                void submit();
              }}
            >
              {t('Send now')}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
