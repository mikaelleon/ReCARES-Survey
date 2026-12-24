'use client';

import { Layers, History } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DelayedLoading, Button, EmptyState, SearchField, Select } from '@/components/admin/ui';
import {
  buildQuestionResults,
  recordVersion,
  versionNumber,
  type CountRow,
  type QuestionResult,
} from '@/components/admin/analytics/questionBreakdown';
import type { SampleRecord } from '@/lib/admin/sampleResponses';
import { getInstrument } from '@/lib/firebase/instruments';
import { DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import { DRAFT_INSTRUMENT_V2 } from '@/survey/draftInstrumentV2';
import { DRAFT_INSTRUMENT_V4 } from '@/survey/draftInstrumentV4';
import type { Instrument } from '@/survey/model';

const cache = new Map<string, { instrument: Instrument; exact: boolean }>();

/** The published wording first, then the copy bundled with the app. */
async function loadInstrument(version: string): Promise<{ instrument: Instrument; exact: boolean }> {
  const hit = cache.get(version);
  if (hit) return hit;
  const published = await getInstrument(version).catch(() => null);
  const bundled = version === 'v1' ? DEFAULT_INSTRUMENT : version === 'v2' ? DRAFT_INSTRUMENT_V2 : null;
  const found = published ?? bundled ?? (version === 'v4' ? DRAFT_INSTRUMENT_V4 : null);
  // v5 and later are published copies of v4.
  const result = found
    ? { instrument: found, exact: true }
    : { instrument: versionNumber(version) >= 4 ? DRAFT_INSTRUMENT_V4 : DEFAULT_INSTRUMENT, exact: false };
  cache.set(version, result);
  return result;
}

function useInstruments(versions: string[]) {
  const key = versions.join('|');
  const [state, setState] = useState<{ key: string; map: Map<string, Instrument>; approximate: string[] } | null>(null);
  useEffect(() => {
    let stop = false;
    const list = key ? key.split('|') : [];
    Promise.all(list.map(loadInstrument)).then((loaded) => {
      if (stop) return;
      setState({
        key,
        map: new Map(list.map((v, i) => [v, loaded[i]!.instrument])),
        approximate: list.filter((_, i) => !loaded[i]!.exact),
      });
    });
    return () => {
      stop = true;
    };
  }, [key]);
  return state?.key === key ? state : null;
}

function Rows({ rows }: { rows: CountRow[] }) {
  return (
    <>
      {rows.map((row) => (
        <tbody key={row.label}>
          <tr>
            <th scope="row">
              <span className="an-q__bar" style={{ width: `${Math.min(row.pct, 100)}%` }} aria-hidden="true" />
              <span className="an-q__opt">{row.label}</span>
            </th>
            <td>{row.count}</td>
            <td>{row.pct}%</td>
          </tr>
          {row.items?.map((item) => (
            <tr key={item.label} className="an-q__sub">
              <th scope="row">
                <span className="an-q__opt">{item.label}</span>
              </th>
              <td>{item.count}</td>
              <td>{item.pct}%</td>
            </tr>
          ))}
        </tbody>
      ))}
    </>
  );
}

function QuestionCard({ result }: { result: QuestionResult }) {
  const { type, asked, answered, notShown, notApplicable, mean, written, rows } = result;
  const multi = type === 'multi' || type === 'nested_multi';
  const meta = [
    `${answered} of ${asked} asked answered`,
    notShown ? `${notShown} not shown it` : '',
    notApplicable ? `${notApplicable} not applicable (left out of percentages)` : '',
    multi ? 'more than one choice allowed' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <article className="dash-insight an-card an-q an-span-6" aria-label={`${result.code}: ${result.text}`}>
      <header className="an-q__head">
        <p className="an-q__code">
          {result.code} · {result.versions.join(', ')}
        </p>
        <h3 className="an-q__title">{result.text}</h3>
        {result.alsoWorded.length ? <p className="an-q__meta">Also worded: {result.alsoWorded.join(' / ')}</p> : null}
        <p className="an-q__meta">{meta}</p>
      </header>
      {answered === 0 ? (
        <p className="an-q__meta">No answers in this view.</p>
      ) : (
        <>
          {mean != null ? (
            <p className="an-q__mean">
              <strong>{mean.toFixed(1)}</strong> {type === 'likert' ? 'average out of 5' : 'average'}
            </p>
          ) : null}
          {written ? (
            <p className="an-q__meta">
              {written} written {written === 1 ? 'answer' : 'answers'}. Written text is not charted; read it in Responses.
            </p>
          ) : null}
          {rows.length ? (
            <table className="an-q__table">
              <thead>
                <tr>
                  <th scope="col">Answer</th>
                  <th scope="col">Count</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <Rows rows={rows} />
            </table>
          ) : null}
        </>
      )}
    </article>
  );
}

/** Every question residents were asked, one section at a time so a few hundred cards are never drawn at once. */
export function QuestionsPanel({ records }: { records: SampleRecord[] }) {
  const versions = useMemo(
    () => Array.from(new Set(records.map(recordVersion))).sort((a, b) => versionNumber(b) - versionNumber(a)),
    [records],
  );
  const loaded = useInstruments(versions);
  const [version, setVersion] = useState('all');
  const [section, setSection] = useState('');
  const [query, setQuery] = useState('');

  const results = useMemo(
    () =>
      loaded
        ? buildQuestionResults(
            version === 'all' ? records : records.filter((r) => recordVersion(r) === version),
            loaded.map,
          )
        : [],
    [records, loaded, version],
  );
  const sections = useMemo(() => Array.from(new Set(results.map((r) => r.section))), [results]);
  const current = sections.includes(section) ? section : (sections[0] ?? '');
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? results.filter((r) => `${r.code} ${r.text} ${r.alsoWorded.join(' ')}`.toLowerCase().includes(needle))
    : results.filter((r) => r.section === current);
  const index = sections.indexOf(current);
  const next = needle ? undefined : sections[index + 1];

  return (
    <div className="an-span-12 an-questions">
      <DelayedLoading loading={!loaded} label="Loading survey questions">
        <div className="adm-bar">
          <div className="an-questions__bar adm-onerow">
            <SearchField
              ariaLabel="Search questions"
              placeholder="Search all questions…"
              value={query}
              onChange={setQuery}
            />
            <Select
              label="Section"
              hideLabel
              icon={Layers}
              placeholder={null}
              options={sections}
              value={current}
              disabled={Boolean(needle)}
              onChange={(e) => setSection(e.target.value)}
            />
            {versions.length > 1 ? (
              <Select
                label="Survey version"
                hideLabel
                icon={History}
                placeholder={null}
                options={[{ value: 'all', label: 'All versions' }, ...versions.map((v) => ({ value: v, label: v }))]}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
              />
            ) : null}
          </div>
        </div>
        {loaded?.approximate.length ? (
          <p className="na-error" role="status">
            The wording for {loaded.approximate.join(', ')} could not be read, so the closest bundled survey is shown.
          </p>
        ) : null}
        <h2 className="an-questions__title">
          {needle ? `${shown.length} ${shown.length === 1 ? 'question matches' : 'questions match'} “${query.trim()}”` : current}
        </h2>
        {shown.length ? (
          <div className="an-grid">
            {shown.map((r) => (
              <QuestionCard key={r.key} result={r} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No question matches “${query.trim()}”`}
            reason="Try a question code or a word from its wording."
            action={
              <Button variant="secondary" onClick={() => setQuery('')}>
                Clear search
              </Button>
            }
          />
        )}
        {next ? (
          <Button
            variant="secondary"
            onClick={() => {
              setSection(next);
              document.querySelector('.an-questions')?.scrollIntoView();
            }}
          >
            Show next section: {next}
          </Button>
        ) : null}
      </DelayedLoading>
    </div>
  );
}
