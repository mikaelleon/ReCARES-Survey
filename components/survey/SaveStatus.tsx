'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/components/survey/SurveyLanguage';

/**
 * "Saved on this device" note. `stamp` changes each time the draft is written; the note shows
 * "Saving…" for a moment, then "Saved". Screen readers hear "Saved on this device" at most once
 * every 10 seconds, so typing does not chatter.
 */
export function SaveStatus({ stamp }: { stamp: number }) {
  const t = useT();
  const [state, setState] = useState<'saved' | 'saving'>('saved');
  const [spoken, setSpoken] = useState('');
  const lastSpoken = useRef(0);

  useEffect(() => {
    if (!stamp) return;
    setState('saving');
    const id = window.setTimeout(() => {
      setState('saved');
      if (Date.now() - lastSpoken.current > 10_000) {
        lastSpoken.current = Date.now();
        setSpoken(t('Saved on this device'));
      }
    }, 500);
    const clear = window.setTimeout(() => setSpoken(''), 3000);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(clear);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp]);

  return (
    <span className="sx-save" data-state={state}>
      <span aria-hidden="true">{state === 'saving' ? t('Saving…') : t('Saved on this device')}</span>
      <span className="visually-hidden" role="status" aria-live="polite">
        {spoken}
      </span>
    </span>
  );
}
