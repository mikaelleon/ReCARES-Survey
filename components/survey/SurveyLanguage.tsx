'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DisplayMenu } from '@/components/survey/DisplayMenu';
import type { TextSize } from '@/components/survey/TextSizeControl';
import { translate, type SurveyLang } from '@/survey/i18n';

const STORAGE_KEY = 'recares-survey-lang';

interface SurveyLanguageValue {
  lang: SurveyLang;
  setLang: (lang: SurveyLang) => void;
  t: (text: string) => string;
  /** Tagalog wording supplied by the live instrument (English text to Tagalog text). */
  setOverrides: (overrides: Record<string, string>) => void;
}

const SurveyLanguageContext = createContext<SurveyLanguageValue>({
  lang: 'EN',
  setLang: () => {},
  t: (text) => text,
  setOverrides: () => {},
});

export function SurveyLanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SurveyLang>('EN');
  const [overrides, setOverrides] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'FIL') setLangState('FIL');
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'FIL' ? 'fil' : 'en';
    return () => {
      document.documentElement.lang = 'en';
    };
  }, [lang]);

  const langRef = useRef<SurveyLang>('EN');
  const timers = useRef<number[]>([]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      delete document.documentElement.dataset.langPhase;
    };
  }, []);

  const commit = useCallback((next: SurveyLang) => {
    langRef.current = next;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  /**
   * Switching dips the page content for a beat while the words change, then
   * brings it back (see data-lang-phase in globals.css). With reduced motion
   * the words simply swap.
   */
  const setLang = useCallback(
    (next: SurveyLang) => {
      if (next === langRef.current) return;
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        commit(next);
        return;
      }
      const root = document.documentElement;
      root.dataset.langPhase = 'out';
      timers.current.push(
        window.setTimeout(() => {
          commit(next);
          root.dataset.langPhase = 'in';
        }, 150),
        window.setTimeout(() => {
          delete root.dataset.langPhase;
        }, 480),
      );
    },
    [commit],
  );

  const value = useMemo<SurveyLanguageValue>(
    () => ({
      lang,
      setLang,
      setOverrides,
      t: (text) => (lang === 'FIL' && overrides[text] ? overrides[text]! : translate(text, lang)),
    }),
    [lang, setLang, overrides],
  );

  return <SurveyLanguageContext.Provider value={value}>{children}</SurveyLanguageContext.Provider>;
}

export function useSurveyLanguage(): SurveyLanguageValue {
  return useContext(SurveyLanguageContext);
}

export function useT(): (text: string) => string {
  return useContext(SurveyLanguageContext).t;
}

/** Compact EN | TL switch and theme toggle for the survey top bar. */
export function SurveyLanguageToggle({ size, onSize }: { size?: TextSize; onSize?: (next: TextSize) => void } = {}) {
  const { lang, setLang } = useSurveyLanguage();
  const options: Array<{ id: SurveyLang; short: string; label: string }> = [
    { id: 'EN', short: 'EN', label: 'English' },
    { id: 'FIL', short: 'TL', label: 'Tagalog' },
  ];
  return (
    <div className="sx-controls">
      <div className="sx-langwrap">
        <button
          type="button"
          role="switch"
          className="sx-lang"
          aria-checked={lang === 'FIL'}
          aria-label="Show survey in Tagalog / Wika"
          data-lang={lang}
          onClick={() => setLang(lang === 'FIL' ? 'EN' : 'FIL')}
        >
          {options.map((option) => (
            <span key={option.id} className="sx-lang__opt" lang={option.id === 'FIL' ? 'fil' : 'en'} aria-hidden="true">
              {option.short}
            </span>
          ))}
          <span className="sx-lang__thumb" aria-hidden="true" />
        </button>
        <span className="visually-hidden" role="status" aria-live="polite">
          {lang === 'FIL' ? 'Wika: Tagalog' : 'Language: English'}
        </span>
      </div>
      <DisplayMenu size={size} onSize={onSize} />
    </div>
  );
}
