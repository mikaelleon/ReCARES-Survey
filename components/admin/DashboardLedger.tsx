'use client';

import { useMemo, type ReactNode } from 'react';
import { AdminNavLink } from '@/components/admin/AdminNavLink';
import { FIELD_CODE_HELP, FieldCodeHint } from '@/components/admin/FieldCodeHint';
import type { DashboardKpis } from '@/lib/admin/analytics';
import {
  digitalFeasibility,
  interviewOptIn,
  serviceQualityGauge,
  waitTimeStat,
} from '@/lib/admin/extendedWidgets';
import type { SampleRecord } from '@/lib/admin/sampleResponses';

/** Research sample-size target. */
const RESPONDENT_TARGET = 100;

function Row({
  label,
  href,
  hint,
  value,
  note,
}: {
  label: string;
  href?: string;
  hint?: { content: string };
  value: ReactNode;
  note?: string;
}) {
  const name = href ? (
    <AdminNavLink href={href} className="ledger__link">
      {label}
    </AdminNavLink>
  ) : (
    label
  );
  return (
    <div className="ledger__row">
      <dt>
        {hint ? <FieldCodeHint content={hint.content}>{name}</FieldCodeHint> : name}
      </dt>
      <dd>
        <span className="ledger__value">{value}</span>
        {note ? <span className="ledger__note">{note}</span> : null}
      </dd>
    </div>
  );
}

/**
 * Detailed dashboard head: the respondent count is the figure, every other
 * headline number is one ruled row. Row labels link to the matching Responses
 * view (Interview opt-ins live on Interview Invites, not Responses).
 */
export function DashboardLedger({
  kpis,
  records,
  periodTrend = null,
}: {
  kpis: DashboardKpis;
  records: SampleRecord[];
  periodTrend?: string | null;
}) {
  const { digital, service, wait, interview } = useMemo(
    () => ({
      digital: digitalFeasibility(records),
      service: serviceQualityGauge(records),
      wait: waitTimeStat(records),
      interview: interviewOptIn(records),
    }),
    [records],
  );
  const none = <span className="ledger__none">No answers</span>;
  const counted = Math.min(kpis.total, RESPONDENT_TARGET);
  const progress = Math.round((counted / RESPONDENT_TARGET) * 100);

  return (
    <section className="ledger" aria-label="Headline numbers">
      <div className="ledger__count">
        <p className="ledger__eyebrow">Respondents</p>
        <p className="ledger__figure">
          {kpis.total}
          <span> of {RESPONDENT_TARGET}</span>
        </p>
        <div
          className="ledger__track"
          role="progressbar"
          aria-label={`Respondents toward target of ${RESPONDENT_TARGET}`}
          aria-valuemin={0}
          aria-valuemax={RESPONDENT_TARGET}
          aria-valuenow={counted}
        >
          <div className="ledger__track-fill" style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
        <p className="ledger__trend">
          {periodTrend ? periodTrend.replace('from prior period', 'vs prior period') : `${progress}% of target`}
        </p>
      </div>

      <dl className="ledger__rows">
        <Row
          label="Homeowners"
          hint={{
            content:
              'Grouped total: A1 options 1–4 (living-in, OFW, absentee, and family/household member of a homeowner).',
          }}
          value={kpis.homeownerCount}
          note={`${kpis.homeownerPct}%`}
        />
        <Row
          label="Tenants"
          hint={{
            content:
              'Grouped total: A1 options 5–6 (tenant/lessee and family/household member of a tenant).',
          }}
          value={kpis.tenantCount}
          note={`${kpis.tenantPct}%`}
        />
        <Row
          label="Accessibility screening"
          hint={{ content: FIELD_CODE_HELP.a4 }}
          value={kpis.pwdRelatedCount}
          note={`${kpis.pwdRelatedPct}%`}
        />
        <Row
          label="Interview opt-ins"
          href="/admin/interviews/"
          hint={{ content: FIELD_CODE_HELP.iv1 }}
          value={interview.yes}
        />
        <Row
          label="Digital feasibility"
          href="/admin/responses/?focus=digital-feasibility"
          note="smartphone + internet"
          value={`${digital.pct}%`}
        />
        <Row
          label="Service quality"
          href="/admin/responses/?focus=service-quality"
          hint={{
            content:
              service.n === 0
                ? FIELD_CODE_HELP.s1s3
                : `${FIELD_CODE_HELP.s1s3} Current average ${service.average}/5 from ${service.respondentN} respondent${service.respondentN === 1 ? '' : 's'}.`,
          }}
          value={service.n === 0 ? none : `${service.pctOfScale}%`}
          note="office access, response time"
        />
        <Row
          label="Wait at the gate"
          href="/admin/responses/?focus=wait-time"
          hint={{
            content:
              wait.answered > 0
                ? `${FIELD_CODE_HELP.p4} Based on ${wait.answered} answer${wait.answered === 1 ? '' : 's'} in this range.`
                : FIELD_CODE_HELP.p4,
          }}
          value={wait.averageMinutes == null ? none : `${wait.averageMinutes} min`}
        />
      </dl>
    </section>
  );
}
