'use client';

import { useCallback, useEffect, useState } from 'react';
import { getInstrument } from '@/lib/firebase/instruments';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import type { Instrument } from '@/survey/model';

interface Loaded {
  instrument: Instrument;
  /** False when nothing is saved under this label, so residents were served the built-in v1. */
  exact: boolean;
}

const cache = new Map<string, Loaded>();

async function loadVersion(version: string): Promise<Loaded> {
  const found = await getInstrument(version);
  if (found) return { instrument: found, exact: true };
  if (version === 'v2') {
    const { DRAFT_INSTRUMENT_V2 } = await import('@/survey/draftInstrumentV2');
    return { instrument: DRAFT_INSTRUMENT_V2, exact: true };
  }
  // Same fallback the live survey uses for a version with no published questions.
  return { instrument: { ...DEFAULT_INSTRUMENT, version }, exact: false };
}

export type ResponseInstrument =
  | ({ status: 'ready' } & Loaded)
  | { status: 'loading' | 'unavailable'; instrument: null; exact: false };

/**
 * The survey version a response was answered on, so its answers read in the original
 * wording. A version that cannot be read is reported, never swapped for other wording.
 */
export function useResponseInstrument(
  version: string | undefined,
): ResponseInstrument & { retry: () => void } {
  const key = version || DEFAULT_INSTRUMENT.version;
  const [failed, setFailed] = useState<string | null>(null);
  const [, setLoadedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (cache.has(key)) return;
    let stop = false;
    setFailed(null);
    loadVersion(key)
      .then((loaded) => {
        cache.set(key, loaded);
        if (!stop) setLoadedKey(key);
      })
      .catch((error) => {
        console.warn('Could not read survey version', key, error);
        if (!stop) setFailed(key);
      });
    return () => {
      stop = true;
    };
  }, [key, attempt]);

  const retry = useCallback(() => {
    setFailed(null);
    setAttempt((n) => n + 1);
  }, []);

  const loaded = cache.get(key);
  if (loaded) return { status: 'ready', ...loaded, retry };
  return { status: failed === key ? 'unavailable' : 'loading', instrument: null, exact: false, retry };
}
