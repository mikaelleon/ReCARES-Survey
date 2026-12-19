'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { useContrast } from '@/components/survey/ContrastToggle';
import { SIZE_LABELS, type TextSize } from '@/components/survey/TextSizeControl';
import { useSurveyLanguage } from '@/components/survey/SurveyLanguage';

type Choice<T extends string> = { id: T; label: string; sample?: string };

function Segmented<T extends string>({
  legend,
  value,
  choices,
  onChange,
}: {
  legend: string;
  value: T;
  choices: Array<Choice<T>>;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="sx-disp__group">
      <legend className="sx-disp__legend">{legend}</legend>
      <div className="sx-disp__seg" style={{ ['--cols' as string]: choices.length }}>
        {choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className="sx-disp__opt"
            aria-pressed={value === choice.id}
            onClick={() => onChange(choice.id)}
          >
            {choice.sample ? (
              <span className="sx-disp__sample" aria-hidden="true">
                {choice.sample}
              </span>
            ) : null}
            <span>{choice.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="sx-disp__switch" onClick={() => onChange(!checked)}>
      <span className="sx-disp__switch-text">
        <span className="sx-disp__switch-label">{label}</span>
        {hint ? <span className="sx-disp__switch-hint">{hint}</span> : null}
      </span>
      <span className="sx-disp__track" aria-hidden="true">
        <span className="sx-disp__thumb" />
      </span>
    </button>
  );
}

/**
 * One labelled "Display" button that holds text size, colors and light or dark.
 * Replaces four separate icons in the top bar. Panel is a dropdown on wide screens and a
 * bottom sheet on phones. Escape or a tap outside closes it and focus goes back to the button.
 */
export function DisplayMenu({ size, onSize }: { size?: TextSize; onSize?: (next: TextSize) => void }) {
  const { lang } = useSurveyLanguage();
  const fil = lang === 'FIL';
  const { theme, toggleTheme } = useTheme();
  const { mono, setMono } = useContrast();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, close]);

  const title = fil ? 'Itsura' : 'Display';
  return (
    <div className="sx-disp" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="sx-disp__btn"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={title}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sx-disp__aa" aria-hidden="true">
          Aa
        </span>
      </button>
      {open ? (
        <>
          <div className="sx-disp__scrim" aria-hidden="true" onClick={() => setOpen(false)} />
          <div id={panelId} className="sx-disp__panel" role="dialog" aria-label={fil ? 'Itsura ng pahina' : 'Page display'}>
            <div className="sx-disp__head">
              <h2 className="sx-disp__title">{fil ? 'Itsura ng pahina' : 'Page display'}</h2>
              <button type="button" className="sx-iconbtn" aria-label={fil ? 'Isara' : 'Close'} onClick={close}>
                <X size={20} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
            {size && onSize ? (
              <Segmented<TextSize>
                legend={fil ? 'Laki ng letra' : 'Text size'}
                value={size}
                onChange={onSize}
                choices={[
                  { id: 'normal', label: fil ? SIZE_LABELS.normal.fil : SIZE_LABELS.normal.en, sample: 'A' },
                  { id: 'large', label: fil ? SIZE_LABELS.large.fil : SIZE_LABELS.large.en, sample: 'A' },
                  { id: 'largest', label: fil ? SIZE_LABELS.largest.fil : SIZE_LABELS.largest.en, sample: 'A' },
                ]}
              />
            ) : null}
            <div className="sx-disp__switches">
              <Switch
                label={fil ? 'Madilim na itsura' : 'Dark mode'}
                checked={theme === 'dark'}
                onChange={(next) => {
                  if (next !== (theme === 'dark')) toggleTheme();
                }}
              />
              <Switch
                label={fil ? 'Itim at puti' : 'Black and white'}
                hint={fil ? 'Mas madaling makita ang pagkakaiba' : 'Easier to tell apart if colors are hard to see'}
                checked={mono}
                onChange={setMono}
              />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
