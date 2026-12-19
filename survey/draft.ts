
const DRAFT_KEY = 'recares-na-draft';
const SUBMITTED_KEY = 'recares-na-submitted';

export interface SurveyDraft {
  answers: Record<string, unknown>;
  /** Step the respondent was on (1-based), or one past the last step for review. */
  currentStep: number;
  lastStepReached: number;
  /** Id of the step the respondent was on. Older drafts only have `currentStep`. */
  stepId?: string;
  /** Split page within that step (0-based). */
  chunk?: number;
  /** Milliseconds when consent was passed. Used only as a local bot check. Never stored on the response. */
  consentedAt: number;
  /** Privacy notice the resident agreed to. Missing on drafts saved before it was recorded. */
  consentNoticeVersion?: string;
  /** Instrument the answers belong to. A draft from another version is discarded. */
  instrumentVersion?: string;
}

export function readDraft(): SurveyDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SurveyDraft;
    if (!parsed || typeof parsed.currentStep !== 'number' || !parsed.answers) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** True when a saved draft was agreed to under another privacy notice, or one that was not recorded. */
export function draftNeedsConsent(draft: SurveyDraft, noticeVersion: string): boolean {
  return draft.consentNoticeVersion !== noticeVersion;
}

export function writeDraft(draft: SurveyDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage may be blocked. The survey still runs for this visit.
  }
}

/**
 * Coalesces draft writes so a burst of answers hits localStorage a few times a second.
 * `flush` writes immediately (page hide or unmount). `notify` runs only for a visible save.
 */
export function createDraftWriter(delayMs = 400): {
  schedule: (draft: SurveyDraft, onWrite: () => void) => void;
  flush: (notify: boolean) => boolean;
  release: () => void;
  drop: () => void;
} {
  let timer = 0;
  let pending: SurveyDraft | null = null;
  let notify: (() => void) | null = null;
  let epoch = 0;

  const flush = (shouldNotify: boolean): boolean => {
    if (timer) {
      window.clearTimeout(timer);
      timer = 0;
    }
    if (!pending) return false;
    const draft = pending;
    const done = notify;
    pending = null;
    notify = null;
    writeDraft(draft);
    if (shouldNotify && done) done();
    return true;
  };

  const schedule = (draft: SurveyDraft, onWrite: () => void) => {
    epoch += 1;
    const token = epoch;
    pending = draft;
    notify = onWrite;
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = 0;
      if (epoch === token) flush(true);
    }, delayMs);
  };

  /** After the effect cleans up: write only if nothing scheduled a newer draft (real unmount). */
  const release = () => {
    const token = epoch;
    queueMicrotask(() => {
      if (epoch === token) flush(false);
    });
  };

  /** Forget a queued draft. Used when the stored draft is deleted on purpose. */
  const drop = () => {
    epoch += 1;
    if (timer) window.clearTimeout(timer);
    timer = 0;
    pending = null;
    notify = null;
  };

  return { schedule, flush, release, drop };
}

let sharedWriter: ReturnType<typeof createDraftWriter> | null = null;

/** One writer for the resident survey. Survives re-renders so a debounce timer is not reset by React. */
export function surveyDraftWriter(): ReturnType<typeof createDraftWriter> {
  sharedWriter ??= createDraftWriter(400);
  return sharedWriter;
}

export function clearDraft(): void {
  surveyDraftWriter().drop();
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function markSubmittedOnDevice(): void {
  try {
    window.localStorage.setItem(SUBMITTED_KEY, '1');
  } catch {
    // ignore
  }
}

export function deviceAlreadySubmitted(): boolean {
  try {
    return window.localStorage.getItem(SUBMITTED_KEY) === '1';
  } catch {
    return false;
  }
}
