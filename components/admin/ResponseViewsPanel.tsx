'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  ClipboardCopy,
  Download,
  Minus,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { ExtendedWidgetCard } from '@/components/admin/charts/ExtendedWidgetCard';
import { QuestionChartCard } from '@/components/admin/charts/QuestionChartCard';
import { IndividualAnswers } from '@/components/admin/IndividualAnswers';
import { ResponseEmptyState } from '@/components/admin/ResponseEmptyState';
import { RowMenu } from '@/components/admin/RowMenu';
import { DelayedLoading, EmptyState, IconButton, SegmentedControl } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/lib/auth/AuthProvider';
import { canWriteFindingNotes } from '@/lib/admin/access';
import {
  EXTENDED_COMPACT_IDS,
  EXTENDED_FULL_IDS,
  isExtendedWidgetId,
} from '@/lib/admin/extendedWidgets';
import { LIKERT_LABELS, type SampleRecord } from '@/lib/admin/sampleResponses';
import {
  SUMMARY_FULL_IDS,
  SUMMARY_LIKERT_IDS,
  SUMMARY_PIE_IDS,
  summarizeQuestion,
  surveyQuestions,
  versionOf,
} from '@/lib/admin/responseQuestions';
import { getQuestionById } from '@/lib/admin/questionIndex';
import { formatSubmissionLabel } from '@/lib/admin/submissionLabel';
import { useResponseInstrument } from '@/lib/admin/useResponseInstrument';
import type { Answers, QuestionDef } from '@/survey/model';

export type ResponseViewTab = 'summary' | 'question' | 'individual' | 'list';

const TABS: { value: ResponseViewTab; label: string }[] = [
  { value: 'summary', label: 'Summary' },
  { value: 'question', label: 'Question' },
  { value: 'individual', label: 'Individual' },
  { value: 'list', label: 'List' },
];

const LIST_PAGE_SIZE = 25;
const QUESTION_BATCH = 8;
const TEXT_BATCH = 10;

const PIE_SET = new Set<string>(SUMMARY_PIE_IDS);
const FULL_SET = new Set<string>([...SUMMARY_FULL_IDS, ...EXTENDED_FULL_IDS]);
const LIKERT_SET = new Set<string>(SUMMARY_LIKERT_IDS);
const EXT_COMPACT_SET = new Set<string>(EXTENDED_COMPACT_IDS);

/** One survey question, counted over the respondents on the selected version. */
function QuestionSummaryCard({
  question,
  respondents,
}: {
  question: QuestionDef;
  respondents: Answers[];
}) {
  const summary = useMemo(
    () => summarizeQuestion(question, respondents),
    [question, respondents],
  );
  const [textLimit, setTextLimit] = useState(TEXT_BATCH);
  const multi = question.type === 'multi' || question.type === 'nested_multi';
  const written = question.type === 'text' || question.type === 'number';
  const meta = [
    `${summary.answered} answered of ${summary.shown} asked`,
    summary.mean !== null ? `average ${summary.mean}` : null,
    multi ? 'more than one choice allowed' : null,
    question.textVariants?.length ? 'wording varied by respondent' : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const title = `${question.code} · ${question.text}`;
  const more = Math.min(TEXT_BATCH * 2, summary.texts.length - textLimit);
  const texts = summary.texts.length ? (
    <div className="resp-texts">
      {written ? null : <p className="resp-texts__label">“Other” answers</p>}
      <ul>
        {summary.texts.slice(0, textLimit).map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ul>
      {more > 0 ? (
        <Button variant="quiet" size="sm" onClick={() => setTextLimit((n) => n + TEXT_BATCH * 2)}>
          Show {more} more answers
        </Button>
      ) : null}
    </div>
  ) : null;

  return (
    <div className="gf-bento__cell">
      {written ? (
        <article className="gf-card">
          <h3 className="gf-card__title">{title}</h3>
          {texts ?? <p className="gf-chart-empty">No responses yet for this question.</p>}
        </article>
      ) : (
        <QuestionChartCard
          title={title}
          responseCount={summary.answered}
          kind="hbar"
          buckets={summary.buckets}
        />
      )}
      <p className="gf-chart-hint">{meta}</p>
      {written ? null : texts}
    </div>
  );
}

/**
 * Answers laid out question by question, in the wording of one survey version at a time.
 * Summary mode shows a section; question mode shows a single question.
 */
function SurveyAnswersView({
  mode,
  records,
  version,
  onVersionChange,
  canAddFindingNote,
  onOpenList,
}: {
  mode: 'summary' | 'question';
  records: SampleRecord[];
  version: string | null;
  onVersionChange: (next: string) => void;
  canAddFindingNote: boolean;
  onOpenList: () => void;
}) {
  const versions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) counts.set(versionOf(r), (counts.get(versionOf(r)) ?? 0) + 1);
    return Array.from(counts).sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]));
  }, [records]);
  const current = versions.some(([v]) => v === version) ? version! : (versions[0]?.[0] ?? 'v1');
  const { status, instrument, exact, retry } = useResponseInstrument(current);

  const onVersion = useMemo(
    () => records.filter((r) => versionOf(r) === current),
    [records, current],
  );
  const respondents = useMemo(
    () =>
      onVersion
        .filter((r) => r.answers && Object.keys(r.answers).length > 0)
        .map((r) => r.answers as Answers),
    [onVersion],
  );
  const questions = useMemo(() => (instrument ? surveyQuestions(instrument) : []), [instrument]);
  const sections = useMemo(
    () => Array.from(new Set(questions.map((q) => q.section))),
    [questions],
  );

  const [code, setCode] = useState<string | null>(null);
  const [sectionName, setSectionName] = useState<string | null>(null);
  const [limit, setLimit] = useState(QUESTION_BATCH);

  const index = Math.max(0, questions.findIndex((q) => q.question.code === code));
  const sectionIndex = Math.max(0, sections.indexOf(sectionName ?? ''));
  const inSection = questions.filter((q) => q.section === sections[sectionIndex]);
  const total = mode === 'question' ? questions.length : sections.length;
  const position = mode === 'question' ? index : sectionIndex;

  const go = (next: number) => {
    if (next < 0 || next >= total) return;
    if (mode === 'question') setCode(questions[next]!.question.code);
    else {
      setSectionName(sections[next]!);
      setLimit(QUESTION_BATCH);
    }
  };

  const noun = mode === 'question' ? 'question' : 'section';
  const active = questions[index];
  const missing = onVersion.length - respondents.length;

  return (
    <div className="resp-answers">
      {versions.length > 1 ? (
        <Select
          label="Survey version"
          placeholder={null}
          options={versions.map(([v, n]) => ({
            value: v,
            label: `${v} (${n} ${n === 1 ? 'response' : 'responses'})`,
          }))}
          value={current}
          onChange={(e) => onVersionChange(e.target.value)}
        />
      ) : null}

      {status === 'unavailable' ? (
        <EmptyState
          title="Could not load the questions"
          reason={`The questions for survey version ${current} could not be read.`}
          action={<Button onClick={retry}>Try again</Button>}
        />
      ) : (
        <DelayedLoading loading={status === 'loading'} onRetry={retry}>
          {respondents.length === 0 || questions.length === 0 ? (
            <EmptyState
              title="No answers to chart"
              reason={
                questions.length === 0
                  ? `Survey version ${current} has no questions.`
                  : `The responses on version ${current} were saved without question-by-question answers.`
              }
              action={<Button onClick={onOpenList}>View response list</Button>}
            />
          ) : (
            <>
          {!exact ? (
            <p className="gf-answers__note" role="status">
              No questions are saved for version {current}, so the built-in v1 wording is used.
            </p>
          ) : null}
          {missing > 0 ? (
            <p className="gf-answers__note" role="status">
              {missing} {missing === 1 ? 'response has' : 'responses have'} no stored answers and{' '}
              {missing === 1 ? 'is' : 'are'} not counted below.
            </p>
          ) : null}
          <div className="gf-pager">
            <IconButton
              variant="secondary"
              label={`Previous ${noun}`}
              icon={<ChevronLeft size={20} aria-hidden="true" />}
              disabled={position <= 0}
              onClick={() => go(position - 1)}
            />
            <Select
              label={`${mode === 'question' ? 'Question' : 'Section'} ${position + 1} of ${total}`}
              placeholder={null}
              options={
                mode === 'question'
                  ? questions.map((q) => ({
                      value: q.question.code,
                      label: `${q.question.code} — ${q.question.text}`,
                    }))
                  : sections
              }
              value={
                mode === 'question' ? (active?.question.code ?? '') : (sections[sectionIndex] ?? '')
              }
              onChange={(e) =>
                go(
                  mode === 'question'
                    ? questions.findIndex((q) => q.question.code === e.target.value)
                    : sections.indexOf(e.target.value),
                )
              }
            />
            <IconButton
              variant="secondary"
              label={`Next ${noun}`}
              icon={<ChevronRight size={20} aria-hidden="true" />}
              disabled={position >= total - 1}
              onClick={() => go(position + 1)}
            />
          </div>

          {mode === 'question' ? (
            active ? (
              <>
                <p className="resp-answers__section">{active.section}</p>
                <QuestionSummaryCard
                  key={`${current}-${active.question.code}`}
                  question={active.question}
                  respondents={respondents}
                />
                {canAddFindingNote && getQuestionById(active.question.code) ? (
                  <p className="gf-question__note-link">
                    <Button
                      variant="quiet"
                      size="sm"
                      href={`/admin/notes/?new=1&questionId=${encodeURIComponent(active.question.code)}`}
                    >
                      Add note for this question
                    </Button>
                  </p>
                ) : null}
              </>
            ) : null
          ) : (
            <div className="resp-answers__list">
              {inSection.slice(0, limit).map(({ question }) => (
                <QuestionSummaryCard
                  key={`${current}-${question.code}`}
                  question={question}
                  respondents={respondents}
                />
              ))}
              {inSection.length > limit ? (
                <Button variant="secondary" onClick={() => setLimit((n) => n + QUESTION_BATCH)}>
                  Show {Math.min(QUESTION_BATCH, inSection.length - limit)} more questions
                </Button>
              ) : null}
            </div>
          )}
            </>
          )}
        </DelayedLoading>
      )}
    </div>
  );
}

function ChartById({
  id,
  records,
  responseCount,
  compact = false,
  onRemove,
}: {
  id: string;
  records: SampleRecord[];
  responseCount: number;
  compact?: boolean;
  onRemove?: () => void;
}) {
  if (isExtendedWidgetId(id)) {
    return (
      <div className="gf-bento__cell" id={`summary-widget-${id}`}>
        <ExtendedWidgetCard
          id={id}
          records={records}
          compact={compact}
          onRemove={onRemove}
        />
      </div>
    );
  }
  const q = getQuestionById(id);
  if (!q) return null;
  return (
    <div className="gf-bento__cell" id={`summary-widget-${id}`}>
      <QuestionChartCard
        title={q.title}
        responseCount={responseCount}
        kind={q.kind}
        buckets={q.buckets(records)}
        compact={compact}
        onRemove={onRemove}
      />
      {q.hint ? <p className="gf-chart-hint">{q.hint}</p> : null}
    </div>
  );
}

/**
 * Google Forms–style response views: Summary, Question, Individual.
 * Page-level filters live in ResponsesToolbar above this panel.
 */
export function ResponseViewsPanel({
  records,
  filtered,
  onCopySummary,
  onExport,
  exportDisabled,
  onDelete,
  onBulkDelete,
  bulkClearSignal = 0,
  canDelete = false,
  onResetFilters,
  status,
  emptyDataset,
  summaryWidgets,
  onOpenWidgetPicker,
  onRemoveWidget,
  initialTab,
  focusResponseId,
  rangeEmpty = false,
  onResetDateRange,
  filterDetail,
}: {
  records: SampleRecord[];
  filtered: SampleRecord[];
  onCopySummary: () => void;
  onExport: () => void;
  exportDisabled: boolean;
  onDelete: (r: SampleRecord) => void;
  onBulkDelete?: (ids: string[]) => void;
  /** Increment to clear the List-tab selection (after a successful bulk delete). */
  bulkClearSignal?: number;
  canDelete?: boolean;
  onResetFilters: () => void;
  /** "Showing 3 of 9", left of the view tabs. */
  status?: string;
  emptyDataset: boolean;
  summaryWidgets: string[];
  onOpenWidgetPicker: () => void;
  onRemoveWidget: (id: string) => void;
  initialTab?: ResponseViewTab;
  focusResponseId?: string | null;
  /** True when responses exist but the selected date range excludes all of them. */
  rangeEmpty?: boolean;
  onResetDateRange?: () => void;
  /** The active search and filters in words, for the no-match state. */
  filterDetail?: string;
}) {
  const { user, can } = useAuth();
  const canAddFindingNote =
    can('findingNotes') &&
    can('findingNotesCreate') &&
    canWriteFindingNotes(
      user
        ? {
            fullName: user.name || '',
            email: user.email,
            requestedRole: user.requestedRole || '',
            role: user.role,
            status: user.status === 'active' ? 'active' : 'pending',
            permissions: user.permissions,
          }
        : null,
    );
  const [tab, setTab] = useState<ResponseViewTab>(initialTab ?? 'summary');
  const [version, setVersion] = useState<string | null>(null);
  // Tracked by id so live updates, sorting and filtering keep the same person on screen.
  const [individualId, setIndividualId] = useState<string | null>(null);
  const lastIndex = useRef(0);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const focused = useRef<string | null>(null);

  useEffect(() => {
    setSelected(new Set());
  }, [bulkClearSignal]);

  /** Drop selections that filters or deletes removed from view. */
  useEffect(() => {
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const visible = new Set(filtered.map((r) => r.id));
      const next = new Set(Array.from(prev).filter((id) => visible.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [filtered]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / LIST_PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * LIST_PAGE_SIZE, (safePage + 1) * LIST_PAGE_SIZE);
  const pageSelected = pageRows.filter((r) => selected.has(r.id)).length;
  const allOnPage = pageRows.length > 0 && pageSelected === pageRows.length;

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const togglePage = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const r of pageRows) {
        if (allOnPage) next.delete(r.id);
        else next.add(r.id);
      }
      return next;
    });

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  // A linked response is opened once; later data updates must not pull the reader back to it.
  useEffect(() => {
    if (!focusResponseId || focused.current === focusResponseId) return;
    if (!filtered.some((r) => r.id === focusResponseId)) return;
    focused.current = focusResponseId;
    setTab('individual');
    setIndividualId(focusResponseId);
  }, [focusResponseId, filtered]);

  const pieWidgets = summaryWidgets.filter((id) => PIE_SET.has(id));
  const fullWidgets = summaryWidgets.filter((id) => FULL_SET.has(id));
  const likertWidgets = summaryWidgets.filter((id) => LIKERT_SET.has(id));
  const extCompactWidgets = summaryWidgets.filter((id) => EXT_COMPACT_SET.has(id));
  const otherWidgets = summaryWidgets.filter(
    (id) =>
      !PIE_SET.has(id) && !FULL_SET.has(id) && !LIKERT_SET.has(id) && !EXT_COMPACT_SET.has(id),
  );
  const responseCount = filtered.length;

  const foundIndex = filtered.findIndex((r) => r.id === individualId);
  const safeIndividualIndex =
    foundIndex >= 0 ? foundIndex : Math.max(0, Math.min(lastIndex.current, filtered.length - 1));
  const individualDetail = filtered[safeIndividualIndex] ?? null;
  lastIndex.current = safeIndividualIndex;
  const showIndividual = (i: number) => setIndividualId(filtered[i]?.id ?? null);

  // Pin whoever is on screen, so a newly arriving response does not replace them.
  useEffect(() => {
    if (tab !== 'individual' || !individualDetail || individualDetail.id === individualId) return;
    // A linked response still waiting to open takes priority over the first row.
    if (focusResponseId && focused.current !== focusResponseId) return;
    setIndividualId(individualDetail.id);
  }, [tab, individualDetail, individualId, focusResponseId]);

  const hasStoredAnswers = Boolean(
    individualDetail?.answers && Object.keys(individualDetail.answers).length > 0,
  );
  /** The branch flags come from the v1 rules, so they only describe v1 responses. */
  const showGates =
    !hasStoredAnswers || (individualDetail !== null && versionOf(individualDetail) === 'v1');

  if (emptyDataset) {
    return (
      <ResponseEmptyState
        kind={rangeEmpty ? 'range' : 'empty'}
        onReset={rangeEmpty ? onResetDateRange : undefined}
      />
    );
  }

  return (
    <div className="admin-panel gf-panel">
      <div className="gf-panel__bar">
        <p className="gf-panel__bar-spacer gf-panel__count" aria-live="polite">{status}</p>
        <SegmentedControl
          label="Response views"
          mode="tabs"
          idBase="resp-view"
          value={tab}
          options={TABS}
          onChange={setTab}
        />
        <div className="gf-panel__actions adm-actions">
          {tab === 'summary' && summaryWidgets.length > 0 && filtered.length > 0 ? (
            <IconButton variant="secondary" label="Add widget" onClick={onOpenWidgetPicker} icon={<Plus size={16} strokeWidth={2.2} />} />
          ) : null}
          <RowMenu
            label="More response actions"
            items={[
              {
                key: 'copy',
                label: 'Copy summary text',
                icon: <ClipboardCopy size={16} aria-hidden="true" />,
                disabled: records.length === 0,
                onSelect: onCopySummary,
              },
              {
                key: 'csv',
                label: 'Download CSV',
                icon: <Download size={16} aria-hidden="true" />,
                disabled: exportDisabled,
                onSelect: onExport,
              },
            ]}
          />
        </div>
      </div>

      <div
        id="resp-view-panel"
        role="tabpanel"
        aria-labelledby={`resp-view-tab-${tab}`}
        className="gf-tabpanel"
      >
        {tab === 'summary' ? (
          <div className="gf-summary">
            {filtered.length === 0 ? (
              <ResponseEmptyState kind="filtered" onReset={onResetFilters} detail={filterDetail} />
            ) : (
              <>
                {summaryWidgets.length === 0 ? (
                  <EmptyState
                    title="No overview charts pinned"
                    reason="Pinned charts show here, above the answers to each question."
                    action={<Button onClick={onOpenWidgetPicker}>Add widget</Button>}
                  />
                ) : (
              <div className="gf-bento">
                {pieWidgets.length > 0 ? (
                  <div className="gf-bento__pies">
                    {pieWidgets.map((id) => (
                      <ChartById
                        key={id}
                        id={id}
                        records={filtered}
                        responseCount={responseCount}
                        compact
                        onRemove={() => onRemoveWidget(id)}
                      />
                    ))}
                  </div>
                ) : null}
                {fullWidgets.length > 0 ? (
                  <div className="gf-bento__full">
                    {fullWidgets.map((id) => (
                      <ChartById
                        key={id}
                        id={id}
                        records={filtered}
                        responseCount={responseCount}
                        onRemove={() => onRemoveWidget(id)}
                      />
                    ))}
                  </div>
                ) : null}
                {extCompactWidgets.length > 0 ? (
                  <div className="gf-bento__likert">
                    {extCompactWidgets.map((id) => (
                      <ChartById
                        key={id}
                        id={id}
                        records={filtered}
                        responseCount={responseCount}
                        compact
                        onRemove={() => onRemoveWidget(id)}
                      />
                    ))}
                  </div>
                ) : null}
                {likertWidgets.length > 0 ? (
                  <div className="gf-bento__likert">
                    {likertWidgets.map((id) => (
                      <ChartById
                        key={id}
                        id={id}
                        records={filtered}
                        responseCount={responseCount}
                        compact
                        onRemove={() => onRemoveWidget(id)}
                      />
                    ))}
                  </div>
                ) : null}
                {otherWidgets.length > 0 ? (
                  <div className="gf-bento__full">
                    {otherWidgets.map((id) => (
                      <ChartById
                        key={id}
                        id={id}
                        records={filtered}
                        responseCount={responseCount}
                        onRemove={() => onRemoveWidget(id)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
                )}
                <h3 className="resp-answers__heading">Answers by question</h3>
                <SurveyAnswersView
                  mode="summary"
                  records={filtered}
                  version={version}
                  onVersionChange={setVersion}
                  canAddFindingNote={canAddFindingNote}
                  onOpenList={() => setTab('list')}
                />
              </>
            )}
          </div>
        ) : null}

        {tab === 'question' ? (
          <div className="gf-question">
            {filtered.length === 0 ? (
              <ResponseEmptyState kind="filtered" onReset={onResetFilters} detail={filterDetail} />
            ) : (
              <SurveyAnswersView
                mode="question"
                records={filtered}
                version={version}
                onVersionChange={setVersion}
                canAddFindingNote={canAddFindingNote}
                onOpenList={() => setTab('list')}
              />
            )}
          </div>
        ) : null}

        {tab === 'list' ? (
          <div className="gf-list">
            {filtered.length === 0 ? (
              <ResponseEmptyState kind="filtered" onReset={onResetFilters} detail={filterDetail} />
            ) : (
              <>
                {selected.size > 0 ? (
                  <div className="members-bulk adm-actions" role="region" aria-label="Bulk actions">
                    <span className="members-bulk__count">{selected.size} selected</span>
                    <Button variant="quiet" size="sm" onClick={() => setSelected(new Set())}>
                      Clear selection
                    </Button>
                    {selected.size < filtered.length ? (
                      <Button
                        variant="quiet"
                        size="sm"
                        onClick={() => setSelected(new Set(filtered.map((r) => r.id)))}
                      >
                        Select all {filtered.length}
                      </Button>
                    ) : null}
                    {canDelete && onBulkDelete ? (
                      <span className="resp-bulk__end">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onBulkDelete(Array.from(selected))}
                          icon={<Trash2 size={16} aria-hidden="true" />}
                        >
                          Delete selected
                        </Button>
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <div className="members-table-wrap">
                  <table className="members-table">
                    <thead>
                      <tr>
                        <th className="members-table__check" scope="col">
                          <Checkbox
                            ariaLabel="Select all responses on this page"
                            checked={allOnPage}
                            indeterminate={pageSelected > 0 && !allOnPage}
                            onChange={togglePage}
                          />
                        </th>
                        <th scope="col">Response</th>
                        <th scope="col">Submitted</th>
                        <th scope="col">Resident type</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((r) => {
                        const label = formatSubmissionLabel(r.submissionNumber ?? 0, r.phase);
                        return (
                          <tr
                            key={r.id}
                            className={`members-table__row${selected.has(r.id) ? ' is-selected' : ''}`}
                          >
                            <td className="members-table__check">
                              <Checkbox
                                ariaLabel={`Select ${label}`}
                                checked={selected.has(r.id)}
                                onChange={() => toggleOne(r.id)}
                              />
                            </td>
                            <td>{label}</td>
                            <td>{r.ts}</td>
                            <td>{r.resident}</td>
                            <td>{r.status === 'partial' ? 'Partial' : 'Complete'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {pageCount > 1 ? (
                  <div className="gf-pager">
                    <IconButton
                      variant="secondary"
                      label="Previous page"
                      icon={<ChevronLeft size={20} aria-hidden="true" />}
                      disabled={safePage <= 0}
                      onClick={() => setPage(safePage - 1)}
                    />
                    <span className="gf-pager__count" aria-live="polite">
                      Page {safePage + 1} of {pageCount}
                    </span>
                    <IconButton
                      variant="secondary"
                      label="Next page"
                      icon={<ChevronRight size={20} aria-hidden="true" />}
                      disabled={safePage >= pageCount - 1}
                      onClick={() => setPage(safePage + 1)}
                    />
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {tab === 'individual' ? (
          <div className="gf-individual">
            {filtered.length === 0 ? (
              <ResponseEmptyState kind="filtered" onReset={onResetFilters} detail={filterDetail} />
            ) : (
              <>
                <div className="gf-pager">
                  <IconButton
                    variant="secondary"
                    label="Previous response"
                    icon={<ChevronLeft size={20} aria-hidden="true" />}
                    disabled={safeIndividualIndex <= 0}
                    onClick={() => showIndividual(safeIndividualIndex - 1)}
                  />
                  <Select
                    label={`Response ${safeIndividualIndex + 1} of ${filtered.length}`}
                    placeholder={null}
                    options={filtered.map((r) => ({
                      value: r.id,
                      label: formatSubmissionLabel(r.submissionNumber ?? 0, r.phase),
                    }))}
                    value={individualDetail?.id ?? ''}
                    onChange={(e) => setIndividualId(e.target.value)}
                  />
                  <IconButton
                    variant="secondary"
                    label="Next response"
                    icon={<ChevronRight size={20} aria-hidden="true" />}
                    disabled={safeIndividualIndex >= filtered.length - 1}
                    onClick={() => showIndividual(safeIndividualIndex + 1)}
                  />
                </div>

                {individualDetail ? (
                  <article className="gf-card gf-individual__card" aria-labelledby="gf-individual-title">
                    <header className="gf-individual__head">
                      <div className="gf-individual__id">
                        <h3 id="gf-individual-title" className="gf-card__title">
                          {formatSubmissionLabel(
                            individualDetail.submissionNumber ?? 0,
                            individualDetail.phase,
                          )}
                        </h3>
                        <p className="gf-card__meta">
                          {individualDetail.ts}
                          <span className={`rr-pill${individualDetail.status === 'partial' ? ' rr-pill--partial' : ''}`}>
                            {individualDetail.status === 'partial' ? (
                              <CircleDashed size={14} strokeWidth={2.4} aria-hidden="true" />
                            ) : (
                              <CircleCheck size={14} strokeWidth={2.4} aria-hidden="true" />
                            )}
                            {individualDetail.status === 'partial' ? 'Partial' : 'Complete'}
                          </span>
                        </p>
                      </div>
                      {canAddFindingNote || canDelete ? (
                      <RowMenu
                        label="More actions for this response"
                        items={[
                          ...(canAddFindingNote
                            ? [
                                {
                                  key: 'note',
                                  label: 'Add finding note',
                                  icon: <StickyNote size={16} aria-hidden="true" />,
                                  href: '/admin/notes/?new=1',
                                },
                              ]
                            : []),
                          ...(canDelete
                            ? [
                                {
                                  key: 'delete',
                                  label: 'Delete response…',
                                  icon: <Trash2 size={16} aria-hidden="true" />,
                                  danger: true,
                                  onSelect: () => onDelete(individualDetail),
                                },
                              ]
                            : []),
                        ]}
                      />
                      ) : null}
                    </header>

                    <div className="gf-individual__cols">
                      <section className="gf-individual__block" aria-labelledby="gf-ind-resp">
                        <h4 id="gf-ind-resp" className="gf-individual__sub">Respondent</h4>
                        <dl className="gf-individual__dl">
                          <div>
                            <dt>Phase</dt>
                            <dd>{individualDetail.phase}</dd>
                          </div>
                          <div>
                            <dt>Resident type</dt>
                            <dd>{individualDetail.resident}</dd>
                          </div>
                          {hasStoredAnswers ? null : (
                            <>
                              <div>
                                <dt>PWD (screening)</dt>
                                <dd>{individualDetail.pwd}</dd>
                              </div>
                            </>
                          )}
                          <div>
                            <dt>Survey version</dt>
                            <dd>{individualDetail.instrumentVersion || 'Not recorded'}</dd>
                          </div>
                        </dl>
                      </section>

                      {showGates ? (
                      <section className="gf-individual__block" aria-labelledby="gf-ind-branch">
                        <h4 id="gf-ind-branch" className="gf-individual__sub">
                          Extra sections this person saw
                        </h4>
                        <ul className="gf-individual__gates">
                          {[
                            { label: 'Homeowner', on: individualDetail.homeowner },
                            { label: 'Tenant / lessee', on: individualDetail.tenant },
                            { label: 'Accessibility', on: individualDetail.accessibility },
                            { label: 'Permit follow-ups', on: individualDetail.permitsExtended },
                            { label: 'Device-dependent digital', on: individualDetail.deviceDependent },
                          ].map((g) => (
                            <li key={g.label} className={g.on ? 'is-on' : ''}>
                              <span>{g.label}</span>
                              <span className="gf-individual__gate-state">
                                {g.on ? (
                                  <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                                ) : (
                                  <Minus size={14} strokeWidth={2.6} aria-hidden="true" />
                                )}
                                {g.on ? 'Shown' : 'Not shown'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>
                      ) : null}

                      {hasStoredAnswers ? null : (
                      <section className="gf-individual__block" aria-labelledby="gf-ind-comm">
                        <h4 id="gf-ind-comm" className="gf-individual__sub">Feature ratings</h4>
                        {LIKERT_LABELS.every(({ key }) => individualDetail.section2[key] == null) ? (
                          <p className="gf-individual__empty">No features were rated.</p>
                        ) : null}
                        <ul className="gf-individual__likert">
                          {LIKERT_LABELS.filter(({ key }) => individualDetail.section2[key] != null).map(({ key, label }) => (
                            <li key={key}>
                              <span>{label}</span>
                              <meter
                                className="gf-individual__meter"
                                min={1}
                                max={5}
                                value={individualDetail.section2[key] ?? undefined}
                                aria-label={`${label}: ${individualDetail.section2[key]} out of 5`}
                              />
                              <strong>{individualDetail.section2[key]} / 5</strong>
                            </li>
                          ))}
                        </ul>
                      </section>
                      )}

                      <section className="gf-individual__block" aria-labelledby="gf-ind-notes">
                        <h4 id="gf-ind-notes" className="gf-individual__sub">Screening notes</h4>
                        {individualDetail.screeningNotes.length === 0 ? (
                          <p className="gf-individual__empty">No screening notes for this response.</p>
                        ) : null}
                        <ul className="gf-individual__notes">
                          {individualDetail.screeningNotes.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      </section>
                    </div>

                    <section className="gf-individual__answers" aria-labelledby="gf-ind-answers">
                      <h4 id="gf-ind-answers" className="gf-individual__sub">
                        Their answers
                      </h4>
                      <IndividualAnswers key={individualDetail.id} record={individualDetail} />
                    </section>
                  </article>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>

      <p className="admin-panel__footnote">
        Questions in a section a respondent never saw are saved as “not shown”, not left blank,
        so a skipped question and an unasked one stay distinguishable in analysis.
      </p>
    </div>
  );
}
