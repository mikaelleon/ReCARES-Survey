'use client';

import { useCallback, useEffect, useState } from 'react';

export const CONTRAST_KEY = 'recares.survey.contrast';
const ATTR = 'data-sx-contrast';

/**
 * Black and white (colorblind friendly) state. The pre-paint script in the survey layout sets the
 * html attribute first, so this only reads it and flips it.
 */
export function useContrast(): { mono: boolean; setMono: (next: boolean) => void } {
  const [mono, setMonoState] = useState(false);

  useEffect(() => {
    setMonoState(document.documentElement.getAttribute(ATTR) === 'mono');
  }, []);

  const setMono = useCallback((next: boolean) => {
    if (next) document.documentElement.setAttribute(ATTR, 'mono');
    else document.documentElement.removeAttribute(ATTR);
    try {
      window.localStorage.setItem(CONTRAST_KEY, next ? 'mono' : 'color');
    } catch {
      /* storage blocked: still works for this visit */
    }
    setMonoState(next);
  }, []);

  return { mono, setMono };
}
