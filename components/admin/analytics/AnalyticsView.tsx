'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import dynamic from 'next/dynamic';
import { Download, FileText, MapPin, Users } from 'lucide-react';
import { Button, DelayedLoading, EmptyState, SegmentedControl, Select } from '@/components/admin/ui';
import type { AnalyticsDocument } from '@/components/admin/analytics/AnalyticsDocument';
import { InterpretationPanel, type Fact } from '@/components/admin/analytics/InterpretationPanel';
import { buildEvidenceSummary } from '@/lib/admin/evidence';
import { buildInterpretation, positive } from '@/lib/admin/interpretation';
import { GroupCompare } from '@/components/admin/analytics/GroupCompare';
import { Heatmap } from '@/components/admin/analytics/Heatmap';
import { ColumnChart } from '@/components/admin/analytics/ColumnChart';
import { ScaleBars } from '@/components/admin/analytics/ScaleBars';
import { StackedArea } from '@/components/admin/analytics/StackedArea';
import { TrendChart } from '@/components/admin/analytics/TrendChart';
import { HorizontalBars } from '@/components/admin/charts/HorizontalBars';
import { PieChart } from '@/components/admin/charts/PieChart';
import { DateRangePicker } from '@/components/dashboard/DateRangePicker';
import { PageTitle } from '@/components/admin/PageTitle';
import { ChartSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { computeKpis } from '@/lib/admin/analytics';
import {
  ACCESS_ITEMS,
  FEATURE_ITEMS,
  READINESS_ITEMS,
  ageBuckets,
  averageFeatureInterest,
  dailySeries,
  deviceBuckets,
  featureByResidentGroup,
  highlightLines,
  interviewShare,
  phaseBuckets,
  residentSeries,
  problemBase,
  problemRanking,
  problemsByPhase,
  residentBuckets,
  scaleRows,
} from '@/lib/admin/dataAnalytics';
import {
  DEFAULT_DATE_RANGE,
  countInBounds,
  formatRangeLabel,
  filterRecordsByDateRange,
  loadStoredDateRange,
  previousPeriodBounds,
  resolveDateBounds,
  storeDateRange,
  type DateRangeValue,
} from '@/lib/admin/dateRange';
import { digitalFeasibility } from '@/lib/admin/extendedWidgets';
import { PHASE_OPTIONS } from '@/lib/admin/sampleResponses';
import type { SampleRecord } from '@/lib/admin/sampleResponses';
import { DRAFT_INSTRUMENT_V4 } from '@/survey/draftInstrumentV4';

// Loaded when first opened: it carries the older survey wordings and draws many cards.
const QuestionsPanel = dynamic(
  () => import('@/components/admin/analytics/QuestionsPanel').then((m) => m.QuestionsPanel),
  { ssr: false, loading: () => <div className="an-span-12"><DelayedLoading loading /></div> },
);

/** The printed report, fetched only when it is needed. */
const loadReport = () => import('@/components/admin/analytics/AnalyticsDocument').then((m) => m.AnalyticsDocument);

type TabId = 'overview' | 'insights' | 'features' | 'access' | 'problems' | 'people' | 'questions';

const TABS: Array<{ value: TabId; label: string }> = [
  { value: 'overview', label: 'Overview' },
  { value: 'questions', label: 'All questions' },
  { value: 'insights', label: 'Interpretation' },
  { value: 'features', label: 'Features' },
  { value: 'access', label: 'Access and readiness' },
  { value: 'problems', label: 'Problems' },
  { value: 'people', label: 'Respondents' },
];

/** v4 replaced the open problem question with this one. */
const CONCERNS = DRAFT_INSTRUMENT_V4.questions.find((q) => q.code === 'CC1');

function Card({
  title,
  hint,
  className = '',
  children,
}: {
  title: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article className={`dash-insight an-card ${className}`.trim()} aria-label={title}>
      <header className="dash-insight__head">
        <h2 className="dash-insight__title">{title}</h2>
        {hint ? <p className="an-card__hint">{hint}</p> : null}
      </header>
      <div className="dash-insight__body">{children}</div>
    </article>
  );
}

function LedgerRow({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="ledger__row">
      <dt>{label}</dt>
      <dd>
        <span className="ledger__value">{value}</span>
        {note ? <span className="ledger__note">{note}</span> : null}
      </dd>
    </div>
  );
}

export function AnalyticsView({
  records,
  status,
  source,
  usingDemoSample,
  allowed,
  onRetry,
}: {
  records: SampleRecord[];
  status: 'loading' | 'ready' | 'error';
  source: string;
  usingDemoSample: boolean;
  allowed: boolean;
  onRetry?: () => void;
}) {
  const [dateRange, setDateRange] = useState<DateRangeValue>(DEFAULT_DATE_RANGE);
  const [phase, setPhase] = useState('all');
  const [resident, setResident] = useState('all');
  const [tab, setTab] = useState<TabId>('overview');
  useEffect(() => {
    setDateRange(loadStoredDateRange());
  }, []);

  const ranged = useMemo(() => filterRecordsByDateRange(records, dateRange), [records, dateRange]);
  const residentOptions = useMemo(() => residentBuckets(ranged).map((b) => b.label), [ranged]);
  const filtered = useMemo(
    () =>
      ranged.filter(
        (r) => (phase === 'all' || r.phase === phase) && (resident === 'all' || r.resident === resident),
      ),
    [ranged, phase, resident],
  );

  const loading = status === 'loading';
  const failed = status === 'error' && !usingDemoSample;
  const empty = !loading && !failed && filtered.length === 0;
  const noneAtAll = !loading && records.length === 0;
  const filtering = phase !== 'all' || resident !== 'all';

  const kpis = useMemo(() => computeKpis(filtered), [filtered]);
  const series = useMemo(() => dailySeries(filtered), [filtered]);
  const byResident = useMemo(() => residentSeries(filtered), [filtered]);
  const digital = useMemo(() => digitalFeasibility(filtered), [filtered]);
  const interest = useMemo(() => averageFeatureInterest(filtered), [filtered]);
  const interview = useMemo(() => interviewShare(filtered), [filtered]);
  const devices = useMemo(() => deviceBuckets(filtered), [filtered]);
  const phases = useMemo(() => phaseBuckets(filtered), [filtered]);
  const ages = useMemo(() => ageBuckets(filtered), [filtered]);
  const residents = useMemo(() => residentBuckets(filtered), [filtered]);
  const asked = useMemo(() => problemBase(filtered).length, [filtered]);
  const concerns = useMemo(() => {
    const answers = filtered
      .map((r) => (r.answers as Record<string, unknown> | undefined)?.CC1)
      .filter((v): v is string[] => Array.isArray(v) && v.length > 0);
    return {
      base: answers.length,
      buckets: (CONCERNS?.options ?? []).map((o) => {
        const count = answers.filter((list) => list.includes(o.id)).length;
        return { label: o.label, count, pct: answers.length ? Math.round((count / answers.length) * 100) : 0 };
      }),
    };
  }, [filtered]);
  const problems = useMemo(
    () =>
      problemRanking(filtered)
        .filter((p) => p.count > 0)
        .slice(0, 8)
        .map((p) => ({ label: p.label, count: p.count, pct: p.pct })),
    [filtered],
  );
  const heat = useMemo(() => problemsByPhase(filtered), [filtered]);
  const compare = useMemo(() => featureByResidentGroup(filtered), [filtered]);
  const featureRows = useMemo(() => scaleRows(filtered, FEATURE_ITEMS), [filtered]);
  const accessRows = useMemo(() => scaleRows(filtered, ACCESS_ITEMS), [filtered]);
  const readinessRows = useMemo(() => scaleRows(filtered, READINESS_ITEMS), [filtered]);
  const rangeLabel = useMemo(() => formatRangeLabel(dateRange), [dateRange]);
  // The written reading is only built while its tab is open.
  const interpretation = useMemo(
    () => (tab === 'insights' ? buildInterpretation(filtered, rangeLabel) : null),
    [tab, filtered, rangeLabel],
  );
  const evidence = useMemo(() => (tab === 'insights' ? buildEvidenceSummary(filtered) : null), [tab, filtered]);
  const highlights = useMemo(() => highlightLines(filtered, kpis.last7DaysCount), [filtered, kpis.last7DaysCount]);

  const facts = useMemo<Fact[]>(() => {
    if (filtered.length === 0) return [];
    const out: Fact[] = [
      {
        id: 'responses',
        label: 'Responses',
        value: String(kpis.total),
        note: `${kpis.last7DaysCount} in the last 7 days`,
        topic: 'people',
      },
      {
        id: 'digital',
        label: 'Digital-ready',
        value: `${digital.pct}%`,
        note: `${digital.count} of ${digital.total} have a device and internet`,
        topic: 'readiness',
      },
    ];
    const topFeature = [...featureRows].filter((r) => r.n).sort((a, b) => b.mean - a.mean)[0];
    if (topFeature) {
      out.push({
        id: 'feature',
        label: 'Most wanted feature',
        value: `${topFeature.mean.toFixed(1)} / 5`,
        note: `${topFeature.label}, ${positive(topFeature)}% likely to use`,
        topic: 'features',
      });
    }
    const topProblem = problems[0];
    if (topProblem) {
      out.push({
        id: 'problem',
        label: 'Top reported problem',
        value: `${topProblem.pct}%`,
        note: topProblem.label,
        topic: 'problems',
      });
    }
    const weakest = [...readinessRows].filter((r) => r.n).sort((a, b) => positive(a) - positive(b))[0];
    if (weakest) {
      out.push({
        id: 'weakest',
        label: 'Weakest readiness',
        value: `${positive(weakest)}%`,
        note: `agree: ${weakest.label}`,
        topic: 'readiness',
      });
    }
    out.push({
      id: 'interview',
      label: 'Open to interview',
      value: `${interview.pct}%`,
      note: `${interview.yes} said yes`,
    });
    return out;
  }, [filtered.length, kpis, digital, featureRows, problems, readinessRows, interview]);

  const periodTrend = useMemo(() => {
    if (source !== 'firestore' || usingDemoSample || filtering) return null;
    const prev = previousPeriodBounds(dateRange);
    const cur = resolveDateBounds(dateRange);
    if (!prev || cur.startMs == null || cur.endMs == null) return null;
    const now = countInBounds(records, cur.startMs, cur.endMs);
    const before = countInBounds(records, prev.startMs, prev.endMs);
    if (now === 0 && before === 0) return null;
    const delta = now - before;
    return delta === 0 ? 'Same as before' : delta > 0 ? `+${delta} vs prior period` : `${delta} vs prior period`;
  }, [records, dateRange, source, usingDemoSample, filtering]);

  const reportMeta = useMemo(
    () => ({
      periodLabel: rangeLabel,
      phase: phase === 'all' ? 'All phases' : phase,
      resident: resident === 'all' ? 'All residents' : resident,
      generated: new Date().toLocaleDateString('en-PH', { month: 'long', year: 'numeric' }),
    }),
    [rangeLabel, phase, resident],
  );
  const [wordBusy, setWordBusy] = useState(false);
  const [wordError, setWordError] = useState('');
  const [Report, setReport] = useState<typeof AnalyticsDocument | null>(null);
  const [reportOn, setReportOn] = useState(false);

  // Ctrl+P must print the report too, so fetch it quietly once the screen is up.
  useEffect(() => {
    const idle = window.setTimeout(() => {
      loadReport().then((c) => setReport(() => c)).catch(() => {});
    }, 2500);
    return () => window.clearTimeout(idle);
  }, []);

  useEffect(() => {
    const before = () => flushSync(() => setReportOn(true));
    const after = () => setReportOn(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);

  /** Puts the hidden report on the page and waits for its charts to be drawn. */
  const mountReport = async () => {
    const component = await loadReport();
    flushSync(() => {
      setReport(() => component);
      setReportOn(true);
    });
    await new Promise((resolve) => window.setTimeout(resolve, 150));
  };

  const downloadWord = async () => {
    setWordBusy(true);
    setWordError('');
    try {
      const { downloadReportDocx } = await import('@/lib/admin/downloadDocx');
      await mountReport();
      await downloadReportDocx(filtered, reportMeta);
    } catch {
      setWordError('The Word file could not be created. Try again, or use Download PDF.');
    } finally {
      setReportOn(false);
      setWordBusy(false);
    }
  };

  const downloadPdf = async () => {
    setWordError('');
    try {
      await mountReport();
    } catch {
      setWordError('The report could not be loaded. Check your connection and try again.');
      return;
    }
    const previous = document.title;
    document.title = `ReCARES-Data-Analytics-${new Date().toISOString().slice(0, 10)}`;
    const restore = () => {
      document.title = previous;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
  };

  const resetAll = () => {
    setPhase('all');
    setResident('all');
    setDateRange(DEFAULT_DATE_RANGE);
    storeDateRange(DEFAULT_DATE_RANGE);
  };

  if (!allowed) {
    return (
      <section className="dash-page an-page" aria-labelledby="admin-analytics-title">
        <p className="na-error" role="alert">
          You do not have permission to view analytics. Ask a superadmin if you need access.
        </p>
      </section>
    );
  }

  return (
    <section className="dash-page an-page" aria-labelledby="admin-analytics-title">
      <div className="dash-page__header">
        <div>
          <PageTitle pageId="admin-analytics-title">Data analytics</PageTitle>
        </div>
        {loading || filtered.length > 0 ? (
          <div className="dash-page__tools adm-actions adm-actions--end" role="group" aria-label="Analytics downloads">
            <Button
              icon={<Download size={16} aria-hidden="true" />}
              onClick={() => void downloadPdf()}
              disabled={loading || filtered.length === 0}
              title="Opens the print dialog. Choose Save as PDF."
            >
              Download PDF
            </Button>
            <Button
              variant="secondary"
              icon={<FileText size={16} aria-hidden="true" />}
              onClick={() => void downloadWord()}
              disabled={loading || filtered.length === 0}
              loading={wordBusy}
              title="Downloads an editable Word file (.docx)"
            >
              Download Word file
            </Button>
            {wordError ? (
              <p className="na-error" role="alert">
                {wordError}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {failed || noneAtAll ? null : (
        <div className="adm-bar adm-bar--analytics">
          <div className="an-filters adm-onerow" role="group" aria-label="Narrow the data">
            <Select
              label="Phase"
              hideLabel
              icon={MapPin}
              placeholder={null}
              options={[{ value: 'all', label: 'All phases' }, ...PHASE_OPTIONS.map((p) => ({ value: p, label: p }))]}
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
            />
            <Select
              label="Resident type"
              hideLabel
              icon={Users}
              placeholder={null}
              options={[{ value: 'all', label: 'All residents' }, ...residentOptions.map((r) => ({ value: r, label: r }))]}
              value={resident}
              onChange={(e) => setResident(e.target.value)}
            />
            <DateRangePicker
              value={dateRange}
              onChange={(next) => {
                setDateRange(next);
                storeDateRange(next);
              }}
            />
            <div className="an-filters__end">
              {filtering ? (
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => {
                    setPhase('all');
                    setResident('all');
                  }}
                >
                  Reset filters
                </Button>
              ) : null}
              <p className="an-filters__count" aria-live="polite">
                {loading ? '' : `${filtered.length} ${filtered.length === 1 ? 'response' : 'responses'} in view`}
              </p>
            </div>
          </div>
        </div>
      )}

      {usingDemoSample ? (
        <p className="na-error" role="status">
          Demo sample mode (?demo=sample). Not live Firestore data.
        </p>
      ) : null}

      <DelayedLoading
        loading={loading}
        onRetry={onRetry}
        label="Loading analytics"
        skeleton={
          <div className="an-skeleton">
            <ChartSkeleton height={200} />
            <TableSkeleton rows={4} />
          </div>
        }
      >
        {failed ? (
          <div className="an-blank">
            <EmptyState
              title="Could not load responses"
              reason="Check your connection. The charts appear once the responses can be read."
              action={onRetry ? <Button onClick={onRetry}>Try again</Button> : undefined}
            />
          </div>
        ) : empty ? (
          <div className="an-blank">
            {records.length === 0 ? (
              <EmptyState
                title="No responses yet"
                reason="Charts appear here as soon as residents submit the survey."
                action={<Button href="/admin/survey/">Open survey control</Button>}
              />
            ) : (
              <EmptyState
                title="No responses match these filters"
                reason="Nothing fits this date range, phase and resident type together."
                action={<Button onClick={resetAll}>Clear filters</Button>}
              />
            )}
          </div>
        ) : (
          <>
            <div className="an-top">
              <section className="ledger an-ledger" aria-label="Headline numbers">
                <div className="ledger__count">
                  <p className="ledger__eyebrow">Responses</p>
                  <p className="ledger__figure">{kpis.total}</p>
                  <p className="ledger__trend">
                    {`${kpis.last7DaysCount} in the last 7 days${periodTrend ? ` · ${periodTrend}` : ''}`}
                  </p>
                </div>
                <dl className="ledger__rows">
                  <LedgerRow
                    label="Digital-ready"
                    value={digital.total ? `${digital.pct}%` : 'No answers'}
                    note={digital.total ? `${digital.count} of ${digital.total} have a device and internet` : undefined}
                  />
                  <LedgerRow
                    label="Feature interest"
                    value={interest.n ? `${interest.mean.toFixed(1)} / 5` : 'No answers'}
                    note="average interest in a proposed feature"
                  />
                  <LedgerRow label="Open to interview" value={`${interview.pct}%`} note={`${interview.yes} said yes`} />
                </dl>
              </section>

              <aside className="an-highlights" aria-label="Highlights">
                <h2>Highlights</h2>
                <ul>
                  {highlights.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </aside>
            </div>

            <SegmentedControl
              className="an-sections"
              label="Analytics sections"
              mode="tabs"
              idBase="an"
              value={tab}
              options={TABS}
              onChange={setTab}
            />

            <div className="an-grid an-panel" role="tabpanel" id="an-panel" aria-labelledby={`an-tab-${tab}`}>
              {tab === 'overview' ? (
                <>
                  <Card title="Responses over time" hint="Daily submissions, or the running total." className="an-span-8">
                    <TrendChart points={series} />
                  </Card>
                  <Card title="Device used" className="an-span-4">
                    <PieChart buckets={devices} />
                    <p className="an-card__note">Phone-first answers mean the online service must work well on small screens.</p>
                  </Card>
                  <Card title="Responses by resident type" hint="Who is answering over time, one colour per group." className="an-span-12">
                    <StackedArea series={byResident} />
                  </Card>
                  <Card title="Responses by phase" className="an-span-12">
                    <ColumnChart buckets={phases} />
                  </Card>
                </>
              ) : null}

              {tab === 'questions' ? <QuestionsPanel records={filtered} /> : null}

              {interpretation && evidence ? (
                <InterpretationPanel interpretation={interpretation} evidence={evidence} facts={facts} />
              ) : null}

              {tab === 'features' ? (
                <>
                  <Card title="Which features residents want" hint="1 is the least interest, 5 the most. Older versions asked likelihood of use, version 4 asks importance." className="an-span-7">
                    <ScaleBars rows={featureRows} kind="scale" />
                  </Card>
                  <Card title="Homeowners and tenants compared" hint="Average interest in each feature, out of 5." className="an-span-5">
                    <GroupCompare rows={compare.rows} homeownerCount={compare.homeownerCount} tenantCount={compare.tenantCount} />
                  </Card>
                </>
              ) : null}

              {tab === 'access' ? (
                <>
                  <Card title="Reaching the HOA today" hint="Agreement with each statement." className="an-span-6">
                    <ScaleBars rows={accessRows} kind="agreement" />
                  </Card>
                  <Card title="Readiness for online services" hint="Comfort with devices, internet, and ID upload." className="an-span-6">
                    <ScaleBars rows={readinessRows} kind="agreement" />
                  </Card>
                  <p className="an-card__hint an-span-12">
                    Version 4 asks these as direct questions. They are lined up so a higher score always agrees with the
                    statement shown; All questions has each exact wording and answer scale.
                  </p>
                </>
              ) : null}

              {tab === 'problems' ? (
                <>
                  {concerns.base ? (
                    <Card title={CONCERNS?.text ?? 'Neighborhood concerns'} hint={`Share of ${concerns.base} residents who answered (version 4 on).`} className="an-span-12">
                      <HorizontalBars buckets={concerns.buckets} wrapLabels />
                    </Card>
                  ) : null}
                  {asked ? (
                    <>
                      <Card title="Most reported problems" hint={`Share of ${asked} residents asked (versions 1 to 3).`} className="an-span-5">
                        <HorizontalBars buckets={problems} wrapLabels />
                      </Card>
                      <Card title="Problems by phase" hint="Share of each phase reporting the top problems." className="an-span-7">
                        <Heatmap phases={heat.phases} rows={heat.rows} max={heat.max} />
                      </Card>
                    </>
                  ) : null}
                  {!asked && !concerns.base ? (
                    <div className="an-span-12">
                      <EmptyState
                        title="No problem or concern answers"
                        reason="No resident in this view answered a problem or concern question."
                        action={
                          <Button variant="secondary" onClick={() => setTab('questions')}>
                            See all questions
                          </Button>
                        }
                      />
                    </div>
                  ) : null}
                </>
              ) : null}

              {tab === 'people' ? (
                <>
                  <Card title="Resident type" className="an-span-6">
                    <HorizontalBars buckets={residents} wrapLabels />
                  </Card>
                  <Card title="Age range" className="an-span-6">
                    <ColumnChart buckets={ages} />
                  </Card>
                </>
              ) : null}
            </div>
          </>
        )}
      </DelayedLoading>
      {reportOn && Report ? <Report records={filtered} meta={reportMeta} /> : null}
    </section>
  );
}
