'use client';

import { Fragment, memo, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { InterviewInvitationForm } from '@/components/survey/InterviewInvitationForm';
import {
  Card,
  ChoiceRow,
  ErrorLine,
  GroupedSingleChoice,
  Legend,
  QuestionSubtitle,
  LikertChoice,
  MultiChoice,
  NumberField,
  REQUIRED_NOTE,
  SingleChoice,
  TextField,
  type ChoiceOption,
} from '@/components/survey/SurveyFields';
import { optionIcon } from '@/components/survey/optionIcons';
import { useT } from '@/components/survey/SurveyLanguage';
import { Reveal } from '@/components/survey/Reveal';
import { exclusiveIdsOf, optionDisabled, toggleMulti } from '@/survey/exclusive';
import { questionSubtitle } from '@/survey/subtitles';
import {
  NOT_APPLICABLE,
  conditionRefs,
  evalCondition,
  resolveText,
  visibleOptions,
  visibleQuestions,
  type Answers,
  type Condition,
  type Instrument,
  type QuestionDef,
  type StepDef,
} from '@/survey/model';

type Patch = Record<string, unknown>;

function hintFor(q: QuestionDef, a: Answers): string | undefined {
  const texts = (q.hints ?? []).filter((h) => evalCondition(h.when, a)).map((h) => h.text);
  return texts.length ? texts.join(' ') : undefined;
}

function Note({ text, kind }: { text: string; kind: 'intro' | 'hint' }) {
  const t = useT();
  const lines = text.split('\n');
  return (
    <p className={kind === 'hint' ? 'na-hint' : 'na-intro'}>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 ? <br /> : null}
          {t(line)}
        </Fragment>
      ))}
    </p>
  );
}

/** Red asterisk inside the required-field sentence, so it matches the one on each question. */
function WithStar({ text }: { text: string }) {
  const parts = text.split('*');
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? (
            <span className="survey-guide__star" aria-hidden="true">
              *
            </span>
          ) : null}
          {part}
        </Fragment>
      ))}
    </>
  );
}

/**
 * The "how this step works" lines, grouped into one panel instead of several loose
 * paragraphs. Each sentence is its own list item, so it can be scanned.
 */
function StepGuide({ items }: { items: ReactNode[] }) {
  if (items.length === 0) return null;
  return (
    <div className="survey-guide" role="note">
      <ul className="survey-guide__list">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

type ViewOption = ChoiceOption & { group?: string };

interface CardProps {
  q: QuestionDef;
  text: string;
  hint?: string;
  subtitle?: string;
  required: boolean;
  options: ViewOption[];
  value: unknown;
  details?: Record<string, unknown>;
  other?: unknown;
  error?: string;
  otherError?: string;
  onPatch: (patch: Patch) => void;
  after?: ReactNode[];
}

const NO_QUESTIONS: QuestionDef[] = [];

/** Value compare for one answer (scalar, choice list, or nested details). Ignores object identity. */
function sameVal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      if (!Object.is(a[index], b[index])) return false;
    }
    return true;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = Object.keys(left);
    if (keys.length !== Object.keys(right).length) return false;
    for (const key of keys) {
      if (!sameVal(left[key], right[key])) return false;
    }
    return true;
  }
  return false;
}

function addRefs(cond: Condition | undefined, into: Set<string>) {
  if (!cond) return;
  conditionRefs(cond).forEach((ref) => into.add(ref));
}

const influenceCache = new WeakMap<QuestionDef, readonly string[]>();

/** Answer keys, other than this question's own, that change what the card shows. */
function influenceOf(q: QuestionDef, step: StepDef): readonly string[] {
  const cached = influenceCache.get(q);
  if (cached) return cached;
  const keys = new Set<string>();
  q.textVariants?.forEach((variant) => addRefs(variant.when, keys));
  q.hints?.forEach((hint) => addRefs(hint.when, keys));
  q.options?.forEach((option) => addRefs(option.showWhen, keys));
  addRefs(q.attachForm?.when, keys);
  step.notes?.forEach((note) => {
    if (note.after === q.code) addRefs(note.when, keys);
  });
  keys.delete(q.code);
  const list = Array.from(keys);
  influenceCache.set(q, list);
  return list;
}

/** This question, its follow-ups, and the other answers that change their wording or choices. */
function watchCodes(q: QuestionDef, map: Map<string, QuestionDef[]>, step: StepDef): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (code: string) => {
    if (seen.has(code)) return;
    seen.add(code);
    out.push(code);
  };
  const walk = (question: QuestionDef) => {
    add(question.code);
    add(`${question.code}_other`);
    if (question.type === 'nested_multi') add(`${question.code}Details`);
    for (const key of influenceOf(question, step)) add(key);
    for (const kid of map.get(question.code) ?? []) walk(kid);
  };
  walk(q);
  return out;
}

interface QuestionCardProps {
  q: QuestionDef;
  step: StepDef;
  answers: Answers;
  errors: Record<string, string>;
  onPatch: (patch: Patch) => void;
  plain: boolean;
  childQs: QuestionDef[];
  childrenByParent: Map<string, QuestionDef[]>;
  watch: string[];
}

function errorsEqual(code: string, a: QuestionCardProps, b: QuestionCardProps): boolean {
  if ((a.errors[code] || '') !== (b.errors[code] || '')) return false;
  if ((a.errors[`${code}_other`] || '') !== (b.errors[`${code}_other`] || '')) return false;
  const kids = a.childrenByParent.get(code) ?? [];
  const other = b.childrenByParent.get(code) ?? [];
  if (kids.length !== other.length) return false;
  for (let index = 0; index < kids.length; index += 1) {
    if (kids[index] !== other[index]) return false;
    if (!errorsEqual(kids[index]!.code, a, b)) return false;
  }
  return true;
}

/** True when this card's own answer, error, and the answers it displays did not change. */
function cardsEqual(a: QuestionCardProps, b: QuestionCardProps): boolean {
  if (a.q !== b.q || a.step !== b.step || a.plain !== b.plain || a.onPatch !== b.onPatch) return false;
  if (a.watch.length !== b.watch.length || a.childQs.length !== b.childQs.length) return false;
  for (let index = 0; index < a.watch.length; index += 1) {
    const key = a.watch[index]!;
    if (key !== b.watch[index] || !sameVal(a.answers[key], b.answers[key])) return false;
  }
  for (let index = 0; index < a.childQs.length; index += 1) {
    if (a.childQs[index] !== b.childQs[index]) return false;
  }
  return errorsEqual(a.q.code, a, b);
}

function QuestionCardImpl({
  q,
  text,
  hint,
  subtitle,
  required,
  options,
  value,
  details,
  other,
  error,
  otherError,
  onPatch,
  after,
}: CardProps) {
  const followUps = after && after.length ? after : undefined;

  if (q.type === 'single') {
    const current = value == null || typeof value === 'object' ? undefined : String(value);
    const choose = (id: string) => onPatch({ [q.code]: q.numericValues ? Number(id) : id });
    if (options.some((o) => o.group)) {
      return (
        <GroupedSingleChoice
          code={q.code}
          question={text}
          required={required}
          value={current === '99' ? undefined : current}
          options={options}
          error={error}
          hint={hint}
          subtitle={subtitle}
          after={followUps}
          className={q.cardClass}
          onChange={choose}
        />
      );
    }
    return (
      <SingleChoice
        code={q.code}
        question={text}
        required={required}
        columns={q.columns}
        value={current === '99' ? undefined : current}
        options={options}
        error={error}
        hint={hint}
        subtitle={subtitle}
        after={followUps}
        className={q.cardClass}
        onChange={choose}
      />
    );
  }

  if (q.type === 'likert') {
    return (
      <LikertChoice
        code={q.code}
        scale={q.scale ?? 'agreement'}
        question={text}
        required={required}
        allowNA={q.allowNA}
        scaleLabels={q.scaleLabels}
        naLabel={q.naLabel}
        value={typeof value === 'number' || value === NOT_APPLICABLE ? value : undefined}
        error={error}
        hint={hint}
        subtitle={subtitle}
        after={followUps}
        onChange={(next) => onPatch({ [q.code]: next })}
      />
    );
  }

  if (q.type === 'multi') {
    return (
      <MultiChoice
        code={q.code}
        question={text}
        required={required}
        value={Array.isArray(value) ? (value as string[]) : undefined}
        options={options}
        exclusiveId={exclusiveIdsOf(q)}
        maxNonExclusive={q.maxSelect}
        error={error}
        hint={hint}
        subtitle={subtitle}
        after={followUps}
        onChange={(next) => onPatch({ [q.code]: next })}
      />
    );
  }

  if (q.type === 'text') {
    return (
      <TextField
        code={q.code}
        question={text}
        required={required}
        value={typeof value === 'string' ? value : undefined}
        maxLength={q.maxLength ?? 300}
        error={error}
        hint={hint}
        subtitle={subtitle}
        after={followUps}
        onChange={(next) => onPatch({ [q.code]: next })}
      />
    );
  }

  if (q.type === 'number') {
    return (
      <NumberField
        code={q.code}
        question={text}
        required={required}
        value={typeof value === 'number' ? value : undefined}
        min={q.min ?? 0}
        max={q.max ?? 1_000_000}
        error={error}
        hint={hint}
        subtitle={subtitle}
        after={followUps}
        onChange={(next) => onPatch({ [q.code]: next })}
      />
    );
  }

  return (
    <NestedChoiceField
      q={q}
      text={text}
      subtitle={subtitle}
      after={followUps}
      required={required}
      selected={Array.isArray(value) ? (value as string[]) : []}
      details={details ?? {}}
      other={typeof other === 'string' ? other : ''}
      extra={options}
      error={error}
      otherError={otherError}
      onPatch={onPatch}
    />
  );
}

/**
 * One question card. Compares this question's answer and error, not the answers object.
 * Follow-ups render inside the card, so their answers are part of the same check.
 */
const QuestionCard = memo(function QuestionCard(props: QuestionCardProps) {
  const { q, step, answers, errors, onPatch, plain, childQs, childrenByParent } = props;
  const notesHere = (step.notes ?? []).filter((note) => note.after === q.code && evalCondition(note.when, answers));
  const followUps = [
    ...childQs.map((child) => (
      <QuestionCard
        key={child.code}
        q={child}
        step={step}
        answers={answers}
        errors={errors}
        onPatch={onPatch}
        plain={plain}
        childQs={childrenByParent.get(child.code) ?? NO_QUESTIONS}
        childrenByParent={childrenByParent}
        watch={watchCodes(child, childrenByParent, step)}
      />
    )),
    ...notesHere.map((note, index) => (
      <Note key={`${q.code}-note-${index}`} text={note.text} kind={note.kind ?? 'hint'} />
    )),
    q.attachForm && evalCondition(q.attachForm.when, answers) ? (
      <InterviewInvitationForm key={`${q.code}-form`} variant="embedded" />
    ) : null,
  ].filter(Boolean);
  const nested = q.type === 'nested_multi';
  const options: ViewOption[] = visibleOptions(q, answers).map((option) => ({
    ...option,
    hint: plain ? undefined : option.hint,
    group: plain ? undefined : option.group,
    note: plain ? undefined : option.note,
    icon: optionIcon(q.code, option.id),
  }));
  return (
    <QuestionCardImpl
      q={q}
      text={resolveText(q, answers)}
      hint={plain ? undefined : hintFor(q, answers)}
      subtitle={plain ? undefined : questionSubtitle(q)}
      required={q.required ?? !(q.type === 'text' || q.type === 'number')}
      options={options}
      value={answers[q.code]}
      details={nested ? ((answers[`${q.code}Details`] as Record<string, unknown> | undefined) ?? undefined) : undefined}
      other={nested ? answers[`${q.code}_other`] : undefined}
      error={errors[q.code]}
      otherError={nested ? errors[`${q.code}_other`] : undefined}
      onPatch={onPatch}
      after={followUps.length ? followUps : undefined}
    />
  );
}, cardsEqual);

/** Multi-choice whose choices open their own list of sub-choices (expandable categories). */
function NestedChoiceField({
  q,
  text,
  subtitle,
  after,
  required,
  selected,
  details,
  other,
  extra,
  error,
  otherError,
  onPatch,
}: {
  q: QuestionDef;
  text: string;
  subtitle?: string;
  after?: ReactNode;
  required: boolean;
  selected: string[];
  details: Record<string, unknown>;
  other: string;
  extra: ChoiceOption[];
  error?: string;
  otherError?: string;
  onPatch: (patch: Patch) => void;
}) {
  const t = useT();
  const detailsCode = `${q.code}Details`;
  const otherCode = `${q.code}_other`;
  const exclusiveId = q.exclusiveId;
  const labelId = `${q.code}-label`;
  const errorId = `${q.code}-error`;
  const categories = q.categories ?? [];
  const options = [...categories.map((c) => ({ id: c.id, label: c.label })), ...extra];
  const message = error || otherError;
  const setDetails = (next: Record<string, unknown>) => onPatch({ [detailsCode]: next });

  return (
    <Card
      as="fieldset"
      error={error}
      after={after}
      describedBy={[subtitle ? `${labelId}-sub` : '', message ? errorId : ''].filter(Boolean).join(' ') || undefined}
    >
      <Legend id={labelId} text={text} required={required} />
      <QuestionSubtitle id={`${labelId}-sub`} text={subtitle} />
      <div className="sv-opts">
        {options.map((option) => {
          const checked = selected.includes(option.id);
          const disabled = optionDisabled(selected, option.id, exclusiveId, q.maxSelect);
          const category = categories.find((item) => item.id === option.id);
          const picks = category && Array.isArray(details[category.id]) ? (details[category.id] as string[]) : [];
          const otherKey = category ? `${category.id}_other` : null;
          return (
            <div key={option.id} className={`sv-cat${category ? ' sv-cat--parent' : ''}${checked && category ? ' is-open' : ''}`}>
              <ChoiceRow
                type="checkbox"
                name={q.code}
                value={option.id}
                checked={checked}
                disabled={disabled}
                exclusive={Boolean(exclusiveId && option.id === exclusiveId)}
                label={option.label}
                onPick={(id) => onPatch({ [q.code]: toggleMulti(selected, id, exclusiveId, q.maxSelect) })}
              />
              {checked && category ? (
                <div className="sv-sub" role="group" aria-label={t(category.label)}>
                  {q.subHint ? <p className="sv-sub__hint">{t(q.subHint)}</p> : null}
                  <div className="sv-sub__grid">
                    {category.items.map((item) => (
                      <ChoiceRow
                        key={item}
                        type="checkbox"
                        name={`${q.code}-${category.id}`}
                        value={item}
                        checked={picks.includes(item)}
                        label={item}
                        onPick={(id) => setDetails({ ...details, [category.id]: toggleMulti(picks, id) })}
                      />
                    ))}
                  </div>
                  <Reveal open={picks.includes('Other') && Boolean(otherKey)}>
                    <label className="sv-fieldlabel" htmlFor={`${q.code}-${category.id}-other`}>
                      {`${t(category.label)}: ${t('Other')}`}
                    </label>
                    <textarea
                      id={`${q.code}-${category.id}-other`}
                      className="sv-area"
                      maxLength={200}
                      value={otherKey && typeof details[otherKey] === 'string' ? (details[otherKey] as string) : ''}
                      onChange={(event) => otherKey && setDetails({ ...details, [otherKey]: event.target.value })}
                    />
                  </Reveal>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <Reveal open={selected.includes('other')}>
        <label className="sv-fieldlabel" htmlFor={`${q.code}-other-input`}>
          {t('Other problem')}
        </label>
        <textarea
          id={`${q.code}-other-input`}
          className="sv-area"
          maxLength={200}
          value={other}
          onChange={(event) => onPatch({ [otherCode]: event.target.value })}
        />
      </Reveal>
      <ErrorLine id={errorId} message={message} />
    </Card>
  );
}


/**
 * A follow-up question (one that appears only because of a single earlier
 * answer in the same step) belongs to the question that opens it.
 */
function groupFollowUps(questions: QuestionDef[]): {
  roots: QuestionDef[];
  children: Map<string, QuestionDef[]>;
} {
  const indexOf = new Map(questions.map((item, index) => [item.code, index]));
  const children = new Map<string, QuestionDef[]>();
  const roots: QuestionDef[] = [];
  questions.forEach((q, position) => {
    const when = q.showWhen;
    const parentIndex = when && 'q' in when ? indexOf.get(when.q) : undefined;
    const parent = when && 'q' in when && parentIndex !== undefined && parentIndex < position ? when.q : undefined;
    if (parent) children.set(parent, [...(children.get(parent) ?? []), q]);
    else roots.push(q);
  });
  return { roots, children };
}

interface Item {
  q: QuestionDef;
  node: ReactNode;
}

/** Re-create the wrapper divs (bento grid) that questions ask for. */
function wrap(items: Item[], depth: number): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  while (i < items.length) {
    const cls = items[i]!.q.layout?.[depth];
    if (!cls) {
      out.push(items[i]!.node);
      i += 1;
      continue;
    }
    let j = i;
    while (j < items.length && items[j]!.q.layout?.[depth] === cls) j += 1;
    out.push(
      <div key={`${cls}-${items[i]!.q.code}`} className={cls}>
        {wrap(items.slice(i, j), depth + 1)}
      </div>,
    );
    i = j;
  }
  return out;
}

export function InstrumentStep({
  instrument,
  step,
  answers,
  errors,
  onPatch,
  chunk,
  showIntro = true,
}: {
  instrument: Instrument;
  step: StepDef;
  answers: Answers;
  errors: Record<string, string>;
  onPatch: (patch: Patch) => void;
  /** Cards of one split page. Omit to show the whole step. */
  chunk?: QuestionDef[];
  /** Intro notes and the guide panel belong to the first page of a step only. */
  showIntro?: boolean;
}) {
  const t = useT();
  const plain = step.id === 'OPEN' || instrument.steps[0]?.id === step.id;
  // The parent may hand a new function every render; cards get one that never changes.
  const patchRef = useRef(onPatch);
  patchRef.current = onPatch;
  const patch = useCallback((next: Patch) => patchRef.current(next), []);

  // Visible questions are worked out once per answers change.
  const { roots: allRoots, children } = useMemo(
    () => groupFollowUps(visibleQuestions(instrument, step.id, answers)),
    [instrument, step.id, answers],
  );
  const roots = chunk ? allRoots.filter((q) => chunk.some((c) => c.code === q.code)) : allRoots;
  const notes = (step.notes ?? []).filter((n) => evalCondition(n.when, answers));
  const top = showIntro ? notes.filter((n) => !n.after) : [];
  // The screening page stays plain: no intro notes either.
  const guideNotes = plain ? [] : top.filter((n) => (n.kind ?? 'intro') === 'intro');
  const otherTop = top.filter((n) => (n.kind ?? 'intro') !== 'intro');
  const guideItems: ReactNode[] = [
    ...(step.showRequiredNote && showIntro ? [<WithStar key="required" text={t(REQUIRED_NOTE)} />] : []),
    ...guideNotes.flatMap((n, noteIndex) =>
      n.text
        .split('\n')
        .filter((line) => line.trim())
        .map((line, lineIndex) => <Fragment key={`${noteIndex}-${lineIndex}`}>{t(line)}</Fragment>),
    ),
  ];

  const items: Item[] = roots.map((q) => {
    const node = (
      <QuestionCard
        key={q.code}
        q={q}
        step={step}
        answers={answers}
        errors={errors}
        onPatch={patch}
        plain={plain}
        childQs={children.get(q.code) ?? NO_QUESTIONS}
        childrenByParent={children}
        watch={watchCodes(q, children, step)}
      />
    );
    if (!q.sectionTitle) return { q, node };
    return {
      q,
      node: (
        <Fragment key={q.code}>
          <h3 className="na-section-title" id={`${q.code}-section`}>
            {t(q.sectionTitle)}
          </h3>
          {node}
        </Fragment>
      ),
    };
  });

  return (
    <>
      <StepGuide items={guideItems} />
      {otherTop.map((n, index) => (
        <Note key={`top-${index}`} text={n.text} kind={n.kind ?? 'intro'} />
      ))}
      {wrap(items, 0)}
    </>
  );
}
