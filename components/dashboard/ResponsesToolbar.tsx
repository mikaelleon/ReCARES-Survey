'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Button, SearchField, Select } from '@/components/admin/ui';
import { PHASE_OPTIONS } from '@/lib/admin/sampleResponses';

export type BranchFilter = 'all' | 'tenant' | 'homeowner';
export type SortKey = 'submitted' | 'phase';
export type SortDir = 'asc' | 'desc';

export interface ResponsesToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  phase: string;
  onPhaseChange: (value: string) => void;
  branch: BranchFilter;
  onBranchChange: (value: BranchFilter) => void;
  sortKey: SortKey;
  sortDir: SortDir;
  onSortKeyChange: (value: SortKey) => void;
  onToggleSortDir: () => void;
  showing: number;
  total: number;
  onResetFilters: () => void;
  /** Rendered at the right of the bar (the date range). */
  trailing?: ReactNode;
}

/**
 * The shared admin filter bar: search, filters, sort and the date range inline, with Clear and
 * the result count at the end. Same bar as every other list screen (`.inq-toolbar`).
 */
export function ResponsesToolbar({
  query,
  onQueryChange,
  phase,
  onPhaseChange,
  branch,
  onBranchChange,
  sortKey,
  sortDir,
  onSortKeyChange,
  onToggleSortDir,
  showing,
  total,
  onResetFilters,
  trailing,
}: ResponsesToolbarProps) {
  const SortIcon = sortDir === 'asc' ? ArrowUp : ArrowDown;

  const active: string[] = [];
  if (query.trim()) active.push(`“${query.trim()}”`);
  if (phase) active.push(phase);
  if (branch !== 'all') active.push(branch === 'tenant' ? 'Tenant / lessee' : 'Homeowner');
  const direction =
    sortKey === 'phase'
      ? sortDir === 'asc'
        ? 'Phase 1 first'
        : 'Phase 6 first'
      : sortDir === 'asc'
        ? 'Oldest first'
        : 'Newest first';

  return (
    <div className="inq-toolbar responses-toolbar" role="search">
      <SearchField
        value={query}
        onChange={onQueryChange}
        placeholder="Search…"
        ariaLabel="Search responses by ID, phase or resident type"
      />
      <div className="inq-toolbar__sort">
        <Select
          label="Phase"
          placeholder={null}
          options={[{ value: '', label: 'All phases' }, ...PHASE_OPTIONS]}
          value={phase}
          onChange={(e) => onPhaseChange(e.target.value)}
        />
      </div>
      <div className="inq-toolbar__sort">
        <Select
          label="Resident type"
          placeholder={null}
          options={[
            { value: 'all', label: 'All residents' },
            { value: 'tenant', label: 'Tenant / lessee' },
            { value: 'homeowner', label: 'Homeowner' },
          ]}
          value={branch}
          onChange={(e) => onBranchChange(e.target.value as BranchFilter)}
        />
      </div>
      <div className="inq-toolbar__sort">
        <Select
          label="Sort by"
          placeholder={null}
          options={[
            { value: 'submitted', label: 'Date submitted' },
            { value: 'phase', label: 'Phase' },
          ]}
          value={sortKey}
          onChange={(e) => onSortKeyChange(e.target.value as SortKey)}
        />
      </div>
      <Button
        variant="secondary"
        onClick={onToggleSortDir}
        title="Reverse the sort order"
        icon={<SortIcon size={16} strokeWidth={2} aria-hidden="true" />}
      >
        {direction}
      </Button>
      {trailing}
      <div className="inq-toolbar__end">
        {active.length > 0 ? (
          <Button variant="quiet" size="sm" onClick={onResetFilters}>
            Clear filters
          </Button>
        ) : null}
        <p className="inq-toolbar__count" aria-live="polite">
          Showing {showing} of {total}
        </p>
      </div>
    </div>
  );
}
