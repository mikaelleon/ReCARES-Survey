'use client';

import { ArrowUpDown, CircleDot, CircleHelp, Tag, type LucideIcon } from 'lucide-react';
import { SearchField, Select, Switch, type SelectOption } from '@/components/admin/ui';
import {
  FINDING_STATUS_LABELS,
  FINDING_STATUSES,
  FINDING_TAG_LABELS,
  FINDING_TAGS,
} from '@/lib/firebase/findingNotes';

export const FINDING_SORT_OPTIONS = [
  'Updated (newest)',
  'Updated (oldest)',
  'Created (newest)',
  'Created (oldest)',
  'Title (A–Z)',
  'Status',
] as const;

export type FindingSortOption = (typeof FINDING_SORT_OPTIONS)[number];

const TAG_FILTER: SelectOption[] = [
  { value: 'all', label: 'All tags' },
  ...FINDING_TAGS.map((t) => ({ value: t, label: FINDING_TAG_LABELS[t] })),
];
const STATUS_FILTER: SelectOption[] = [
  { value: 'all', label: 'All statuses' },
  ...FINDING_STATUSES.map((s) => ({ value: s, label: FINDING_STATUS_LABELS[s] })),
];

/**
 * Search, filter, and sort controls.
 */
export function FindingNotesToolbar({
  search,
  onSearchChange,
  tagFilter,
  onTagFilterChange,
  statusFilter,
  onStatusFilterChange,
  questionOptions,
  questionFilter,
  onQuestionFilterChange,
  sortBy,
  onSortByChange,
  mineOnly,
  onMineOnlyChange,
  resultCount,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  tagFilter: string;
  onTagFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  questionOptions: SelectOption[];
  questionFilter: string;
  onQuestionFilterChange: (value: string) => void;
  sortBy: FindingSortOption;
  onSortByChange: (value: FindingSortOption) => void;
  mineOnly: boolean;
  onMineOnlyChange: (value: boolean) => void;
  resultCount?: number;
}) {
  const select = (
    label: string,
    options: SelectOption[],
    value: string,
    onChange: (value: string) => void,
    icon: LucideIcon,
  ) => (
    <div className="inq-toolbar__sort">
      <Select
        label={label}
        hideLabel
        icon={icon}
        placeholder={null}
        options={options}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
  return (
    <div className="adm-bar adm-bar--findings">
      <div className="inq-toolbar adm-onerow" role="search">
        <SearchField
          id="finding-search"
          value={search}
          onChange={onSearchChange}
          placeholder="Search notes…"
          ariaLabel="Search title or body"
        />
        {select('Tag', TAG_FILTER, tagFilter, onTagFilterChange, Tag)}
        {select('Status', STATUS_FILTER, statusFilter, onStatusFilterChange, CircleDot)}
        {select('Question', questionOptions, questionFilter, onQuestionFilterChange, CircleHelp)}
        {select('Sort', [...FINDING_SORT_OPTIONS], sortBy, (v) =>
          onSortByChange(v as FindingSortOption),
        ArrowUpDown)}
        <Switch label="My notes" checked={mineOnly} onChange={onMineOnlyChange} />
        <p className="visually-hidden" aria-live="polite">
          {typeof resultCount === 'number' ? `${resultCount} note${resultCount === 1 ? '' : 's'}` : ''}
        </p>
      </div>
    </div>
  );
}
