'use client';

import { useMemo, type ReactNode } from 'react';
import { FIELD_CODE_HELP, FieldCodeHint } from '@/components/admin/FieldCodeHint';
import { ResponsesDrilldownLink } from '@/components/admin/ResponsesDrilldownLink';
import { AccessibilityNeedsRows } from '@/components/admin/charts/AccessibilityNeedsRows';
import { HorizontalBars } from '@/components/admin/charts/HorizontalBars';
import { MeanBars } from '@/components/admin/charts/MeanBars';
import { PhaseBarChart } from '@/components/admin/charts/PhaseBarChart';
import type { CountBucket } from '@/lib/admin/analytics';
import {
  accessibilityNeeds,
  openProblems,
  rankFeatures,
} from '@/lib/admin/extendedWidgets';
import type { SampleRecord } from '@/lib/admin/sampleResponses';

function InsightTile({
  title,
  info,
  className = '',
  responsesFocus,
  children,
}: {
  title: string;
  info?: string;
  className?: string;
  responsesFocus?: string;
  children: ReactNode;
}) {
  return (
    <article className={`dash-insight ${className}`.trim()} aria-label={title}>
      <header className="dash-insight__head">
        <h2 className="dash-insight__title">
          {info ? <FieldCodeHint content={info}>{title}</FieldCodeHint> : title}
        </h2>
        {responsesFocus ? <ResponsesDrilldownLink focus={responsesFocus} topic={title} /> : null}
      </header>
      <div className="dash-insight__body">{children}</div>
    </article>
  );
}

/**
 * Charts under the ledger: Phase · Features, then Problems · Accessibility.
 * Right-rail Quick Actions live in the page shell, not here.
 */
export function DashboardAnalyticsSections({
  records,
  phases,
  empty = false,
  allTimeCount,
}: {
  records: SampleRecord[];
  phases: CountBucket[];
  empty?: boolean;
  allTimeCount: number;
}) {
  const features = useMemo(() => rankFeatures(records), [records]);
  const problems = useMemo(() => openProblems(records), [records]);
  const ac = useMemo(() => accessibilityNeeds(records), [records]);
  const responseCount = records.length;
  // A tile with nothing answered says so instead of drawing a chart of zeros.
  const noFeatures = empty || features.every((f) => f.responseCount === 0);
  const noProblems = empty || problems.every((p) => p.count === 0);

  return (
    <div className="dash-bento__analytics">
      <div className="dash-bento__charts">
        <InsightTile
          title="Responses by phase"
          info={
            empty
              ? allTimeCount === 0
                ? 'No live submissions in Firestore yet.'
                : 'No responses in this date range. Try All time or widen the range.'
              : `${responseCount} response${responseCount === 1 ? '' : 's'} in the selected range. Hover a bar for count and share.`
          }
          responsesFocus="phase"
        >
          {empty ? (
            <p className="dash-tile__empty">No phase answers yet.</p>
          ) : (
            <PhaseBarChart buckets={phases} />
          )}
        </InsightTile>

        <InsightTile
          title="Most requested features"
          info={`${FIELD_CODE_HELP.f1f6} Hover a feature for average and sample size.`}
          responsesFocus="top-features"
        >
          {noFeatures ? (
            <p className="dash-tile__empty">No feature scores yet.</p>
          ) : (
            <MeanBars
              wrapLabels
              highlightTop={3}
              valueMode="tooltip"
              items={features.map((feature) => ({
                label: feature.label,
                mean: feature.averageLikelihood,
                n: feature.responseCount,
              }))}
            />
          )}
        </InsightTile>
      </div>

      <div className="dash-bento__detail">
        <InsightTile
          title="Open problems"
          info="Problems residents raised beyond the named survey topics. Hover a row for count and share."
          responsesFocus="open-problems"
        >
          {noProblems ? (
            <p className="dash-tile__empty">No answers here. Only older survey versions asked this.</p>
          ) : (
            <HorizontalBars buckets={problems} valueMode="tooltip" />
          )}
        </InsightTile>

        <InsightTile
          title="Accessibility needs"
          info={
            ac.baseN > 0
              ? `${FIELD_CODE_HELP.ac1} Path base: ${ac.baseN} respondent${ac.baseN === 1 ? '' : 's'}. Hover a row for count and share.`
              : FIELD_CODE_HELP.ac1
          }
          responsesFocus="accessibility-needs"
        >
          {empty || ac.baseN === 0 ? (
            <p className="dash-tile__empty">No accessibility needs reported yet.</p>
          ) : (
            <AccessibilityNeedsRows buckets={ac.buckets} baseN={ac.baseN} />
          )}
        </InsightTile>
      </div>
    </div>
  );
}
