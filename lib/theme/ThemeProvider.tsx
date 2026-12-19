'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

type Theme = 'light' | 'dark';

/** Fired just before the theme changes by a toggle. detail: the new Theme. */
export const THEME_SHIFT = 'theme:shift';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  themeLabel: string;
}

/**
 * Only an explicit choice (the moon button) is stored. With nothing stored, the screens follow the
 * device's light or dark setting, live. The old `recares-theme` key is ignored on purpose: it was
 * written on every first visit, so it cannot tell a real choice from a default.
 */
const STORAGE_KEY = 'recares-theme-choice';
const DARK_QUERY = '(prefers-color-scheme: dark)';
const ThemeContext = createContext<ThemeContextValue | null>(null);

function readChoice(): Theme | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // storage unavailable: behave as if nothing was chosen
  }
  return null;
}

function systemTheme(): Theme {
  try {
    return window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/**
 * The painted `data-theme` on <html> is the single source of truth. The inline script in
 * app/layout.tsx sets it before first paint, and this store reads it back, so the switch in the
 * display menu can never say "dark" while the page is light (or the reverse). A copy kept in React
 * state could drift from the attribute whenever something else rewrote it.
 */
function readDomTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function subscribeDomTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function applyTheme(next: Theme) {
  document.documentElement.setAttribute('data-theme', next);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<Theme>(subscribeDomTheme, readDomTheme, () => 'light');

  useEffect(() => {
    /* Settle the attribute once on mount: a saved choice wins, then the device setting. This also
       repairs a page restored from the back-forward cache or rewritten by a later render. */
    const settle = () => {
      const wanted = readChoice() ?? systemTheme();
      if (readDomTheme() !== wanted) applyTheme(wanted);
    };
    settle();
    window.addEventListener('pageshow', settle);

    // Follow the device while the visitor has not picked a mode themselves.
    const media = window.matchMedia?.(DARK_QUERY);
    const onChange = () => {
      if (readChoice() !== null) return;
      applyTheme(media?.matches ? 'dark' : 'light');
    };
    media?.addEventListener('change', onChange);
    return () => {
      window.removeEventListener('pageshow', settle);
      media?.removeEventListener('change', onChange);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    // Flip what is actually painted, not a remembered value.
    const next: Theme = readDomTheme() === 'dark' ? 'light' : 'dark';
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // the choice still applies for this visit
    }
    /* Tell the landing stage first, so it can start its dusk or dawn crossfade before the
       theme attribute flips under it (see FenceStage). */
    window.dispatchEvent(new CustomEvent<Theme>(THEME_SHIFT, { detail: next }));
    /* Every colour flips on the same frame: transitions are off for the swap, so no part of the page
       fades at its own speed (see globals.css). Two frames later they are back. */
    const root = document.documentElement;
    root.setAttribute('data-theme-switching', '');
    applyTheme(next);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => root.removeAttribute('data-theme-switching')),
    );
  }, []);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      themeLabel: theme === 'dark' ? 'Light mode' : 'Dark mode',
    }),
    [theme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
