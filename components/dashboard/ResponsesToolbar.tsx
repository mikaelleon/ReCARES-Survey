'use client';

import type { ReactNode } from 'react';
import { ArrowUpDown, MapPin, Users, X } from 'lucide-react';
import { IconButton, SearchField, Select } from '@/components/admin/ui';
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
  onResetFilters,
  trailing,
}: ResponsesToolbarProps) {
  const active: string[] = [];
  if (query.trim()) active.push(`“${query.trim()}”`);
  if (phase) active.push(phase);
  if (branch !== 'all') active.push(branch === 'tenant' ? 'Tenant / lessee' : 'Homeowner');
  // One control for what to sort by and which way: "key:direction".
  const onSortChange = (next: string) => {
    const [key, dir] = next.split(':') as [SortKey, SortDir];
    if (key !== sortKey) onSortKeyChange(key);
    if (dir !== sortDir) onToggleSortDir();
  };

  return (
    <div className="adm-bar adm-bar--responses">
      <div className="inq-toolbar adm-toolbar adm-onerow responses-toolbar" role="search">
        <SearchField
          value={query}
          onChange={onQueryChange}
          placeholder="Search…"
          ariaLabel="Search responses by ID, phase or resident type"
        />
        <Select
          label="Phase"
          hideLabel
          icon={MapPin}
          placeholder={null}
          options={[{ value: '', label: 'All phases' }, ...PHASE_OPTIONS]}
          value={phase}
          onChange={(e) => onPhaseChange(e.target.value)}
        />
        <Select
          label="Resident type"
          hideLabel
          icon={Users}
          placeholder={null}
          options={[
            { value: 'all', label: 'All residents' },
            { value: 'tenant', label: 'Tenant / lessee' },
            { value: 'homeowner', label: 'Homeowner' },
          ]}
          value={branch}
          onChange={(e) => onBranchChange(e.target.value as BranchFilter)}
        />
        <Select
          label="Sort by"
          hideLabel
          icon={ArrowUpDown}
          placeholder={null}
          options={[
            { value: 'submitted:desc', label: 'Newest first' },
            { value: 'submitted:asc', label: 'Oldest first' },
            { value: 'phase:asc', label: 'Phase 1 first' },
            { value: 'phase:desc', label: 'Phase 6 first' },
          ]}
          value={`${sortKey}:${sortDir}`}
          onChange={(e) => onSortChange(e.target.value)}
        />
        {trailing}
        {active.length > 0 ? (
          <IconButton label="Clear filters" onClick={onResetFilters} icon={<X size={16} strokeWidth={2} />} />
        ) : null}
      </div>
    </div>
  );
}
