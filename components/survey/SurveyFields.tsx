'use client';

import type { LucideIcon } from 'lucide-react';
import { memo, useCallback, useId, useRef, type ReactNode } from 'react';
import { Reveal } from '@/components/survey/Reveal';
import { useT } from '@/components/survey/SurveyLanguage';
import { NOT_APPLICABLE } from '@/survey/model';
import { optionDisabled, toggleMulti } from '@/survey/exclusive';

export const REQUIRED_NOTE =
  'A red asterisk (*) means you need to answer that question before you can continue.';

const AGREEMENT = [
  { id: '1', label: 'Strongly disagree' },
  { id: '2', label: 'Disagree' },
  { id: '3', label: 'Neutral' },
  { id: '4', label: 'Agree' },
  { id: '5', label: 'Strongly agree' },
] as const;

const LIKELIHOOD = [
  { id: '1', label: 'Very unlikely' },
  { id: '2', label: 'Unlikely' },
  { id: '3', label: 'Not sure' },
  { id: '4', label: 'Likely' },
  { id: '5', label: 'Very likely' },
] as const;

/** Plain-language help under a question: what it means, with examples. */
export function QuestionSubtitle({ id, text }: { id: string; text?: string }) {
  const t = useT();
  if (!text) return null;
  return (
    <p className="sv-help" id={id}>
      {t(text)}
    </p>
  );
}

function describedBy(...ids: Array<string | undefined>): string | undefined {
  const joined = ids.filter(Boolean).join(' ');
  return joined || undefined;
}

type CardTag = 'div' | 'fieldset';

/** Short labels (all under 28 characters, no hints) may sit in two columns on wide screens. */
function shortLabels(options: readonly { label: string; hint?: string }[]): boolean {
  return options.length > 3 && options.every((o) => o.label.length < 28 && !o.hint);
}

export function Card({
  error,
  className,
  after,
  as = 'div',
  describedBy: described,
  children,
}: {
  error?: string;
  className?: string;
  /** Follow-up questions opened by an answer here. They stay inside this card. */
  after?: ReactNode;
  /** `fieldset` for a group of choices (pairs with a `<legend>`), `div` for a single input. */
  as?: CardTag;
  describedBy?: string;
  children: ReactNode;
}) {
  const Tag = as;
  const cls = `survey-card sv-card${error ? ' survey-card--error' : ''}${className ? ` ${className}` : ''}`;
  return (
    <Tag className={cls} aria-describedby={described}>
      {children}
      <Reveal open={Boolean(after)}>
        <div className="na-followups">{after}</div>
      </Reveal>
    </Tag>
  );
}

/** Red asterisk plus a screen reader word. Never colour only. */
export function RequiredMark({ required }: { required?: boolean }) {
  const t = useT();
  if (!required) return null;
  return (
    <>
      {' '}
      <span className="sv-req" aria-hidden="true">
        *
      </span>
      <span className="visually-hidden"> {t('required')}</span>
    </>
  );
}

/** Question title for a group of choices: the fieldset legend. */
export function Legend({ id, text, required }: { id: string; text: string; required?: boolean }) {
  const t = useT();
  return (
    <legend className="sv-q" id={id}>
      {t(text)}
      <RequiredMark required={required} />
    </legend>
  );
}

function Hint({ id, text }: { id: string; text?: string }) {
  const t = useT();
  if (!text) return null;
  return (
    <p className="sv-hint" id={id}>
      {t(text)}
    </p>
  );
}

export function ErrorLine({ id, message }: { id: string; message?: string }) {
  const t = useT();
  if (!message) return null;
  return (
    <p id={id} className="sv-error">
      <svg className="sv-error__icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 5.5v5.5M10 13.6v.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{t(message)}</span>
    </p>
  );
}

export type ChoiceOption = {
  id: string;
  label: string;
  hint?: string;
  wide?: boolean;
  /** Sentence shown once the option is selected. */
  note?: string;
  icon?: LucideIcon;
};

/** What a selected choice means, in a sentence. Appears only while selected. */
export function OptionNote({ text }: { text?: string }) {
  const t = useT();
  if (!text) return null;
  return (
    <span className="sv-opt__note" role="status">
      {t(text)}
    </span>
  );
}

/** Latest callback, with a stable identity so memoized rows are not recreated on every render. */
function useStableCallback<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void {
  const ref = useRef(fn);
  ref.current = fn;
  return useCallback((...args: A) => {
    ref.current(...args);
  }, []);
}

/**
 * One full-width tap row: native radio or checkbox, label, optional hint and
 * selected-state sentence. The whole row is the target.
 * Memoized on the row's own value, so a tap updates the rows whose checked state changed.
 */
export const ChoiceRow = memo(function ChoiceRow({
  type,
  name,
  value,
  checked,
  disabled,
  exclusive,
  label,
  icon: Icon,
  hint,
  note,
  onPick,
}: {
  type: 'radio' | 'checkbox';
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  exclusive?: boolean;
  label: string;
  icon?: LucideIcon;
  hint?: string;
  note?: string;
  onPick: (value: string) => void;
}) {
  const t = useT();
  const noteId = useId();
  const nameId = useId();
  const cls = `sv-opt${checked ? ' is-checked' : ''}${exclusive ? ' sv-opt--exclusive' : ''}${disabled ? ' is-disabled' : ''}`;
  return (
    <label className={cls}>
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        // With a note inside the card, the name stays the option alone; the note is its description.
        aria-labelledby={note ? nameId : undefined}
        aria-describedby={note && checked ? noteId : undefined}
        onChange={() => onPick(value)}
      />
      <span className="sv-opt__copy">
        <span className="sv-opt__label">
          {Icon ? <Icon className="sv-opt__icon" size={18} strokeWidth={2} aria-hidden="true" /> : null}
          <span id={nameId}>{t(label)}</span>
        </span>
        {hint ? <span className="sv-opt__hint">{t(hint)}</span> : null}
        {/* What a ticked choice covers, shown inside its card. */}
        {note && checked ? (
          <span id={noteId} className="sv-opt__note">
            {t(note)}
          </span>
        ) : null}
      </span>
    </label>
  );
});

export function SingleChoice({
  code,
  question,
  required = true,
  value,
  options,
  error,
  onChange,
  hint,
  subtitle,
  after,
  columns = 1,
  className,
}: {
  code: string;
  question: string;
  required?: boolean;
  value?: string;
  options: readonly ChoiceOption[];
  error?: string;
  onChange: (value: string) => void;
  hint?: string;
  subtitle?: string;
  after?: ReactNode;
  columns?: 1 | 2;
  className?: string;
}) {
  const errorId = `${code}-error`;
  const labelId = `${code}-label`;
  const pick = useStableCallback(onChange);
  return (
    <Card
      as="fieldset"
      error={error}
      className={className}
      after={after}
      describedBy={describedBy(subtitle ? `${labelId}-sub` : undefined, hint ? `${code}-hint` : undefined, error ? errorId : undefined)}
    >
      <Legend id={labelId} text={question} required={required} />
      <QuestionSubtitle id={`${labelId}-sub`} text={subtitle} />
      <Hint id={`${code}-hint`} text={hint} />
      <div className={columns === 2 || shortLabels(options) ? 'sv-opts sv-opts--2' : 'sv-opts'}>
        {options.map((option) => (
          <ChoiceRow
            key={option.id}
            type="radio"
            name={code}
            value={option.id}
            checked={value === option.id}
            label={option.label}
            icon={option.icon}
            hint={option.hint}
            note={option.note}
            onPick={pick}
          />
        ))}
      </div>
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}

export function MultiChoice({
  code,
  question,
  required = true,
  value,
  options,
  exclusiveId,
  maxNonExclusive,
  error,
  onChange,
  hint,
  subtitle,
  after,
}: {
  code: string;
  question: string;
  required?: boolean;
  value?: string[];
  options: readonly { id: string; label: string; note?: string; icon?: LucideIcon }[];
  exclusiveId?: string | readonly string[];
  maxNonExclusive?: number;
  error?: string;
  onChange: (value: string[]) => void;
  hint?: string;
  subtitle?: string;
  after?: ReactNode;
}) {
  const errorId = `${code}-error`;
  const labelId = `${code}-label`;
  const pick = useStableCallback((id: string) => onChange(toggleMulti(value, id, exclusiveId, maxNonExclusive)));
  return (
    <Card
      as="fieldset"
      error={error}
      after={after}
      describedBy={describedBy(subtitle ? `${labelId}-sub` : undefined, hint ? `${code}-hint` : undefined, error ? errorId : undefined)}
    >
      <Legend id={labelId} text={question} required={required} />
      <QuestionSubtitle id={`${labelId}-sub`} text={subtitle} />
      <Hint id={`${code}-hint`} text={hint} />
      <div className={shortLabels(options) ? 'sv-opts sv-opts--2' : 'sv-opts'}>
        {options.map((option) => (
          <ChoiceRow
            key={option.id}
            type="checkbox"
            name={code}
            value={option.id}
            checked={(value ?? []).includes(option.id)}
            disabled={optionDisabled(value, option.id, exclusiveId, maxNonExclusive)}
            exclusive={[exclusiveId].flat().includes(option.id)}
            label={option.label}
            icon={option.icon}
            note={option.note}
            onPick={pick}
          />
        ))}
      </div>
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}

const LikertRow = memo(function LikertRow({
  name,
  id,
  checked,
  num,
  word,
  na,
  onPick,
}: {
  name: string;
  id: string;
  checked: boolean;
  num?: string;
  word: string;
  na?: boolean;
  onPick: (id: string) => void;
}) {
  const t = useT();
  return (
    <label className={`sv-lk${checked ? ' is-checked' : ''}${na ? ' sv-lk--na' : ''}`}>
      <input type="radio" name={name} value={id} checked={checked} onChange={() => onPick(id)} />
      {num ? (
        <span className="sv-lk__num" aria-hidden="true">
          {num}
        </span>
      ) : null}
      <span className="sv-lk__word">{t(word)}</span>
    </label>
  );
});

export function LikertChoice({
  code,
  question,
  scale,
  required = true,
  allowNA = false,
  scaleLabels,
  naLabel,
  value,
  error,
  hint,
  subtitle,
  after,
  onChange,
}: {
  code: string;
  question: string;
  scale: 'agreement' | 'likelihood';
  /** Five custom labels, low to high. Replaces the default wording. */
  scaleLabels?: string[];
  /** Wording of the Not applicable choice. */
  naLabel?: string;
  required?: boolean;
  /** Adds a Not applicable choice under the scale. */
  allowNA?: boolean;
  value?: number | typeof NOT_APPLICABLE;
  error?: string;
  hint?: string;
  subtitle?: string;
  after?: ReactNode;
  onChange: (value: number | typeof NOT_APPLICABLE) => void;
}) {
  const custom = Array.isArray(scaleLabels) && scaleLabels.length === 5 && scaleLabels.every((l) => l && l.trim());
  const base = scale === 'likelihood' ? LIKELIHOOD : AGREEMENT;
  const options: ReadonlyArray<{ id: string; label: string }> = custom
    ? base.map((o, i) => ({ id: o.id, label: scaleLabels![i]! }))
    : base;
  const naText = naLabel && naLabel.trim() ? naLabel : 'Not applicable';
  const errorId = `${code}-error`;
  const labelId = `${code}-label`;
  const pick = useStableCallback((id: string) => {
    onChange(id === NOT_APPLICABLE ? NOT_APPLICABLE : Number(id));
  });
  return (
    <Card
      as="fieldset"
      error={error}
      after={after}
      describedBy={describedBy(subtitle ? `${labelId}-sub` : undefined, hint ? `${code}-hint` : undefined, error ? errorId : undefined)}
    >
      <Legend id={labelId} text={question} required={required} />
      <QuestionSubtitle id={`${labelId}-sub`} text={subtitle} />
      <Hint id={`${code}-hint`} text={hint} />
      <div className="sv-likert">
        {options.map((option) => (
          <LikertRow
            key={option.id}
            name={code}
            id={option.id}
            num={option.id}
            word={option.label}
            checked={typeof value === 'number' && String(value) === option.id}
            onPick={pick}
          />
        ))}
      </div>
      {allowNA ? (
        <div className="sv-likert-na">
          <LikertRow
            name={code}
            id={NOT_APPLICABLE}
            word={naText}
            na
            checked={value === NOT_APPLICABLE}
            onPick={pick}
          />
        </div>
      ) : null}
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}

export function NumberField({
  code,
  question,
  required = false,
  value,
  min,
  max,
  error,
  hint,
  subtitle,
  after,
  onChange,
}: {
  code: string;
  question: string;
  required?: boolean;
  value?: number;
  min: number;
  max: number;
  error?: string;
  hint?: string;
  subtitle?: string;
  after?: ReactNode;
  onChange: (value: number | undefined) => void;
}) {
  const t = useT();
  const errorId = `${code}-error`;
  const inputId = `${code}-input`;
  return (
    <Card error={error} after={after}>
      <label className="sv-q" htmlFor={inputId}>
        {t(question)}
        <RequiredMark required={required} />
      </label>
      <QuestionSubtitle id={`${code}-sub`} text={subtitle} />
      <Hint id={`${code}-hint`} text={hint} />
      <input
        id={inputId}
        className="sv-input"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value ?? ''}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(subtitle ? `${code}-sub` : undefined, hint ? `${code}-hint` : undefined, error ? errorId : undefined)}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw === '') {
            onChange(undefined);
            return;
          }
          const parsed = Number(raw);
          onChange(Number.isNaN(parsed) ? undefined : parsed);
        }}
      />
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}

export function TextField({
  code,
  question,
  required = false,
  value,
  maxLength,
  error,
  onChange,
  hint,
  subtitle,
  after,
}: {
  code: string;
  question: string;
  required?: boolean;
  value?: string;
  maxLength: number;
  error?: string;
  onChange: (value: string) => void;
  hint?: string;
  subtitle?: string;
  after?: ReactNode;
}) {
  const t = useT();
  const errorId = `${code}-error`;
  const inputId = `${code}-input`;
  const length = (value ?? '').length;
  return (
    <Card error={error} after={after}>
      <label className="sv-q" htmlFor={inputId}>
        {t(question)}
        <RequiredMark required={required} />
      </label>
      <QuestionSubtitle id={`${code}-sub`} text={subtitle} />
      <Hint id={`${code}-hint`} text={hint} />
      <textarea
        id={inputId}
        className="sv-area"
        maxLength={maxLength}
        value={value ?? ''}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(subtitle ? `${code}-sub` : undefined, hint ? `${code}-hint` : undefined, error ? errorId : undefined)}
        onChange={(event) => onChange(event.target.value)}
      />
      {length >= Math.floor(maxLength * 0.8) ? (
        <p className="sv-counter" aria-hidden="true">
          {length} / {maxLength}
        </p>
      ) : null}
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}

export function SelectChoice({
  code,
  question,
  required = true,
  value,
  options,
  error,
  onChange,
}: {
  code: string;
  question: string;
  required?: boolean;
  value?: string;
  options: readonly { id: string; label: string }[];
  error?: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  const errorId = `${code}-error`;
  const inputId = `${code}-input`;
  return (
    <Card error={error}>
      <label className="sv-q" htmlFor={inputId}>
        {t(question)}
        <RequiredMark required={required} />
      </label>
      <select
        id={inputId}
        className="sv-input"
        value={value ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" disabled>
          {t('Select…')}
        </option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {t(option.label)}
          </option>
        ))}
      </select>
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}

/** Single choice where consecutive options with the same `group` sit under one legend. */
export function GroupedSingleChoice({
  code,
  question,
  required = true,
  value,
  options,
  error,
  hint,
  subtitle,
  after,
  className,
  onChange,
}: {
  code: string;
  question: string;
  required?: boolean;
  value?: string;
  options: readonly (ChoiceOption & { group?: string })[];
  error?: string;
  hint?: string;
  subtitle?: string;
  after?: ReactNode;
  className?: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  const errorId = `${code}-error`;
  const labelId = `${code}-label`;
  const pick = useStableCallback(onChange);

  const blocks: Array<{ group?: string; items: (ChoiceOption & { group?: string })[] }> = [];
  for (const option of options) {
    const last = blocks[blocks.length - 1];
    if (last && last.group && last.group === option.group) last.items.push(option);
    else blocks.push({ group: option.group, items: [option] });
  }

  const row = (option: ChoiceOption) => (
    <ChoiceRow
      key={option.id}
      type="radio"
      name={code}
      value={option.id}
      checked={value === option.id}
      label={option.label}
      icon={option.icon}
      hint={option.hint}
      note={option.note}
      onPick={pick}
    />
  );

  return (
    <Card
      as="fieldset"
      error={error}
      className={className}
      after={after}
      describedBy={describedBy(subtitle ? `${labelId}-sub` : undefined, hint ? `${code}-hint` : undefined, error ? errorId : undefined)}
    >
      <Legend id={labelId} text={question} required={required} />
      <QuestionSubtitle id={`${labelId}-sub`} text={subtitle} />
      <Hint id={`${code}-hint`} text={hint} />
      <div className="sv-opts">
        {blocks.map((block) =>
          block.group ? (
            <div key={`g-${block.items[0]!.id}`} className="sv-group" role="group" aria-label={t(block.group)}>
              <p className="sv-group__title" aria-hidden="true">
                {t(block.group)}
              </p>
              {block.items.map(row)}
            </div>
          ) : (
            row(block.items[0]!)
          ),
        )}
      </div>
      <ErrorLine id={errorId} message={error} />
    </Card>
  );
}
