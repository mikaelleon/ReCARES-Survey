'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { DashboardAnalyticsSections } from '@/components/admin/DashboardAnalyticsSections';
import { DashboardLedger } from '@/components/admin/DashboardLedger';
import { RecentSubmissionsTable } from '@/components/admin/RecentSubmissionsTable';
import { DashboardHeaderTools } from '@/components/admin/DashboardHeaderTools';
import { PageTitle } from '@/components/admin/PageTitle';
import { RecentActivityCard } from '@/components/admin/RecentActivityCard';
import { Button, DelayedLoading, EmptyLayout, Ghost, GhostCard } from '@/components/admin/ui';
import { ChartSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { computeKpis } from '@/lib/admin/analytics';
import {
  loadDashboardViewMode,
  storeDashboardViewMode,
  type DashboardViewMode,
} from '@/lib/admin/dashboardView';
import {
  DEFAULT_DATE_RANGE,
  countInBounds,
  filterRecordsByDateRange,
  loadStoredDateRange,
  previousPeriodBounds,
  resolveDateBounds,
  storeDateRange,
  type DateRangeValue,
} from '@/lib/admin/dateRange';
import { PHASE_OPTIONS } from '@/lib/admin/sampleResponses';
import { useSurveyResponses } from '@/lib/admin/useSurveyResponses';
import { useSurveyWindow } from '@/lib/admin/useSurveyWindow';
import { useAuth } from '@/lib/auth/AuthProvider';

// The second view is rarely opened, so it loads when asked for.
const DashboardSimpleView = dynamic(
  () => import('@/components/admin/DashboardSimpleView').then((m) => m.DashboardSimpleView),
  { loading: () => <DelayedLoading loading skeleton={<ChartSkeleton height={180} />} /> },
);

function DashboardSkeleton() {
  return (
    <div className="dash-bento__main">
      <ChartSkeleton height={150} />
      <ChartSkeleton height={200} />
      <TableSkeleton rows={3} />
    </div>
  );
}

function phaseBuckets(records: { phase: string }[]) {
  const total = records.length;
  return PHASE_OPTIONS.map((label) => {
    const count = records.filter((r) => r.phase === label).length;
    return {
      label,
      count,
      pct: total <= 0 ? 0 : Math.round((count / total) * 100),
    };
  });
}

/** Nothing submitted yet: the same layout as the filled screen, drawn as still placeholders. */
function EmptyDashboard({ simple, superadmin }: { simple: boolean; superadmin: boolean }) {
  return (
    <EmptyLayout
      title="No responses yet"
      reason="Submitted surveys show up here as soon as residents send them."
      action={
        superadmin ? (
          <Button size="sm" href="/admin/survey/">
            Check survey status
          </Button>
        ) : (
          <Button size="sm" variant="secondary" href="/admin/responses/">
            Open responses
          </Button>
        )
      }
    >
      {simple ? (
        <Ghost className="dash-simple">
          <GhostCard title="Respondents" rows={1} />
          <GhostCard title="What this means for the system plan" rows={3} />
          <GhostCard title="Recent submissions" rows={3} />
        </Ghost>
      ) : (
        <div className="dash-bento">
          <Ghost className="dash-bento__main">
            <GhostCard title="Respondents" rows={2} />
            <div className="dash-bento__charts">
              <GhostCard title="Responses by phase" />
              <GhostCard title="Most requested features" />
            </div>
            <div className="dash-bento__detail">
              <GhostCard title="Open problems" />
              <GhostCard title="Accessibility needs" />
            </div>
          </Ghost>
          <aside className="dash-bento__rail">
            <RecentActivityCard limit={3} />
            <Ghost>
              <GhostCard title="Recent submissions" rows={3} />
            </Ghost>
          </aside>
        </div>
      )}
    </EmptyLayout>
  );
}

function DashboardContent() {
  const { can, isSuperadmin } = useAuth();
  const { records, status, source, usingDemoSample, reload } = useSurveyResponses();
  const { config: surveyWindow, acceptsResponses, ready: windowReady } = useSurveyWindow();
  const [dateRange, setDateRange] = useState<DateRangeValue>(DEFAULT_DATE_RANGE);
  const [viewMode, setViewMode] = useState<DashboardViewMode>('detailed');
  // Stored range and view are read after mount; hold the skeleton until then so
  // the page never paints the default and then jumps to the saved choice.
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    setDateRange(loadStoredDateRange());
    setViewMode(loadDashboardViewMode());
    setRestored(true);
  }, []);

  const ranged = useMemo(
    () => filterRecordsByDateRange(records, dateRange),
    [records, dateRange],
  );
  const kpis = useMemo(() => computeKpis(ranged), [ranged]);
  const phases = useMemo(() => phaseBuckets(ranged), [ranged]);
  const canResponses = can('responsesDashboard');

  const loading = status === 'loading' || !restored;
  const failed = status === 'error' && !usingDemoSample;
  const empty = !loading && !failed && ranged.length === 0;
  const allTimeCount = records.length;

  const periodTrend = useMemo(() => {
    if (source !== 'firestore' || usingDemoSample) return null;
    const prev = previousPeriodBounds(dateRange);
    const cur = resolveDateBounds(dateRange);
    if (!prev || cur.startMs == null || cur.endMs == null) return null;
    const currentCount = countInBounds(records, cur.startMs, cur.endMs);
    const prevCount = countInBounds(records, prev.startMs, prev.endMs);
    if (prevCount === 0 && currentCount === 0) return null;
    const delta = currentCount - prevCount;
    if (delta === 0) return 'Same as prior period';
    return delta > 0 ? `+${delta} from prior period` : `${delta} from prior period`;
  }, [records, dateRange, source, usingDemoSample]);

  const changeDateRange = (next: DateRangeValue) => {
    setDateRange(next);
    storeDateRange(next);
  };

  return (
    <section
      className={`dash-page${viewMode === 'simple' ? ' dash-page--simple' : ''}`}
      aria-labelledby="admin-overview-title"
    >
      {!canResponses ? (
        <p className="na-error" role="alert">
          You do not have permission to view the responses dashboard. Ask a superadmin if you
          need access.
        </p>
      ) : (
        <>
          <div className="dash-page__header">
            <div>
              <PageTitle pageId="admin-overview-title">Dashboard</PageTitle>
              <p className="visually-hidden">A live summary of survey responses. Use the date range to focus on a period, and the cards to jump into detail.</p>
              {/* Hidden until the real setting arrives, so it never claims the wrong state. */}
              {windowReady ? (
                <p
                  className={`survey-window-chip survey-window-chip--${surveyWindow.status}`}
                  title={
                    acceptsResponses
                      ? 'New submissions are being accepted'
                      : 'Residents cannot submit until a superadmin reopens the survey'
                  }
                >
                  {acceptsResponses
                    ? 'Survey open'
                    : surveyWindow.status === 'paused'
                      ? 'Survey paused'
                      : 'Survey closed'}
                  <span aria-hidden="true"> · </span>
                  {surveyWindow.instrumentVersion}
                </p>
              ) : null}
            </div>
            <DashboardHeaderTools
              dateRange={dateRange}
              onDateRangeChange={changeDateRange}
              viewMode={viewMode}
              onViewModeChange={(mode) => {
                setViewMode(mode);
                storeDashboardViewMode(mode);
              }}
            />
          </div>

          {failed ? (
            <div className="dash-notice" role="alert">
              <p className="dash-notice__title">Could not load responses</p>
              <p>The numbers stay empty until the connection works again.</p>
              <Button variant="secondary" size="sm" onClick={() => void reload()}>
                Try again
              </Button>
            </div>
          ) : null}
          {empty && allTimeCount > 0 ? (
            <div className="dash-notice" role="status">
              <p className="dash-notice__title">No responses in this date range</p>
              <p>{allTimeCount} were submitted at other times.</p>
              <Button size="sm" onClick={() => changeDateRange(DEFAULT_DATE_RANGE)}>
                Show all time
              </Button>
            </div>
          ) : null}
          {usingDemoSample ? (
            <p className="na-error" role="status">
              Demo sample mode (?demo=sample). Not live Firestore data.
            </p>
          ) : null}

          <div id="dash-view-panel" role="tabpanel" aria-labelledby={`dash-view-tab-${viewMode}`}>
            <DelayedLoading
              loading={loading}
              skeleton={<DashboardSkeleton />}
              onRetry={() => void reload()}
              label="Loading dashboard"
            >
              {empty && allTimeCount === 0 ? (
                <EmptyDashboard simple={viewMode === 'simple'} superadmin={isSuperadmin} />
              ) : viewMode === 'simple' ? (
                <DashboardSimpleView kpis={kpis} records={ranged} empty={empty || failed} />
              ) : (
                <div className="dash-bento">
                  <div className="dash-bento__main">
                    <div className="dash-bento__kpis">
                      <DashboardLedger
                        kpis={kpis}
                        records={ranged}
                        empty={empty || failed}
                        periodTrend={periodTrend}
                      />
                    </div>

                    <DashboardAnalyticsSections
                      records={ranged}
                      phases={phases}
                      empty={empty || failed}
                      allTimeCount={allTimeCount}
                    />
                  </div>

                  <aside className="dash-bento__rail">
                    <RecentActivityCard limit={3} />
                    <RecentSubmissionsTable records={ranged} limit={3} />
                  </aside>
                </div>
              )}
            </DelayedLoading>
          </div>
        </>
      )}
    </section>
  );
}

/**
 * Dashboard — summary over live Firestore responses (Detailed default; Simple optional).
 */
export default function AdminDashboardPage() {
  return <DashboardContent />;
}
