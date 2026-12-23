'use client';

import { useEffect, useState } from 'react';

/**
 * Text a person has typed but not saved. It outlives the form, so switching threads,
 * filtering, or closing the note drawer does not lose it (until the page is left).
 */
const texts = new Map<string, string>();
const choices = new Map<string, string>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (event) => {
    if (texts.size > 0) event.preventDefault();
  });
}

/** `guard` false: a remembered choice (a select), which is not worth a leave-page warning. */
export function useDraft(key: string, initial = '', guard = true) {
  const store = guard ? texts : choices;
  const [value, setValue] = useState(() => store.get(key) ?? initial);
  useEffect(() => {
    if (value === initial) store.delete(key);
    else store.set(key, value);
  }, [store, key, value, initial]);
  const clear = () => {
    store.delete(key);
    setValue(initial);
  };
  return [value, setValue, clear] as const;
}
