'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthProvider';
import { mapResponseDocs } from '@/lib/admin/mapSurveyResponse';
import { SAMPLE_RESPONSES, type SampleRecord } from '@/lib/admin/sampleResponses';
import { withSubmissionNumbers } from '@/lib/admin/submissionLabel';
import { getFirestoreDb } from '@/lib/firebase/config';

export type SurveyResponseSource = 'firestore' | 'unavailable' | 'error';

export interface UseSurveyResponsesResult {
  records: SampleRecord[];
  setRecords: Dispatch<SetStateAction<SampleRecord[]>>;
  status: 'loading' | 'ready' | 'error';
  /** Live query only — never 'sample'. Demo stub is opt-in via ?demo=sample. */
  source: SurveyResponseSource;
  /** True only when intentionally using SAMPLE_RESPONSES (?demo=sample). */
  usingDemoSample: boolean;
  reload: () => Promise<void>;
}

function wantsDemoSample(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('demo') === 'sample';
  } catch {
    return false;
  }
}

const SurveyResponsesContext = createContext<UseSurveyResponsesResult | null>(null);

/**
 * Shared provider — Dashboard + Responses read the same in-memory set.
 * Live path: Firestore `needsAssessmentResponses` only. No silent SAMPLE inject.
 */
export function SurveyResponsesProvider({ children }: { children: ReactNode }) {
  const [records, setRecordsState] = useState<SampleRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [source, setSource] = useState<SurveyResponseSource>('unavailable');
  const [usingDemoSample, setUsingDemoSample] = useState(false);

  const setRecords = useCallback<Dispatch<SetStateAction<SampleRecord[]>>>((action) => {
    setRecordsState((prev) => {
      const next = typeof action === 'function' ? action(prev) : action;
      return withSubmissionNumbers(next);
    });
  }, []);

  // The provider outlives navigation, so ?demo=sample is re-read when the screen changes.
  const pathname = usePathname();
  const [demo, setDemo] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setDemo(wantsDemoSample());
  }, [pathname, attempt]);

  // A live listener: the saved copy paints first, then the server's changes arrive quietly.
  const { can } = useAuth();
  const allowed = can('responsesDashboard');
  useEffect(() => {
    if (demo === null) return;
    setUsingDemoSample(demo);
    if (demo) {
      setRecords(SAMPLE_RESPONSES);
      setSource('unavailable');
      setStatus('ready');
      return;
    }
    if (!allowed) {
      setRecords([]);
      setSource('unavailable');
      setStatus('ready');
      return;
    }
    const db = getFirestoreDb();
    if (!db) {
      setRecords([]);
      setSource('unavailable');
      setStatus('error');
      return;
    }
    return onSnapshot(
      collection(db, 'needsAssessmentResponses'),
      { includeMetadataChanges: true },
      (snap) => {
        // An empty saved copy is not yet an answer: keep loading until the server replies.
        if (snap.empty && snap.metadata.fromCache) return;
        setRecords(mapResponseDocs(snap.docs));
        setSource('firestore');
        setStatus('ready');
      },
      (error) => {
        console.warn('useSurveyResponses: Firestore read failed', error);
        setRecords([]);
        setSource('error');
        setStatus('error');
      },
    );
  }, [demo, attempt, allowed, setRecords]);

  /** Restarts the listener. Data already on screen stays there. */
  const reload = useCallback(async () => {
    setStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'));
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo(
    () => ({ records, setRecords, status, source, usingDemoSample, reload }),
    [records, setRecords, status, source, usingDemoSample, reload],
  );

  return (
    <SurveyResponsesContext.Provider value={value}>{children}</SurveyResponsesContext.Provider>
  );
}

/**
 * Single source of truth for Dashboard + Responses (must be under SurveyResponsesProvider).
 */
export function useSurveyResponses(): UseSurveyResponsesResult {
  const ctx = useContext(SurveyResponsesContext);
  if (!ctx) {
    throw new Error('useSurveyResponses must be used within SurveyResponsesProvider');
  }
  return ctx;
}
