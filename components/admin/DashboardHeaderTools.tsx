'use client';

import { SegmentedControl } from '@/components/admin/ui';
import { DateRangePicker } from '@/components/dashboard/DateRangePicker';
import type { DateRangeValue } from '@/lib/admin/dateRange';
import type { DashboardViewMode } from '@/lib/admin/dashboardView';

const VIEWS: { value: DashboardViewMode; label: string }[] = [
  { value: 'detailed', label: 'Detailed' },
  { value: 'simple', label: 'Simple' },
];

/**
 * Dashboard header: view tabs and the date range.
 */
export function DashboardHeaderTools({
  dateRange,
  onDateRangeChange,
  viewMode,
  onViewModeChange,
}: {
  dateRange: DateRangeValue;
  onDateRangeChange: (next: DateRangeValue) => void;
  viewMode: DashboardViewMode;
  onViewModeChange: (mode: DashboardViewMode) => void;
}) {
  return (
    <div className="dash-page__tools">
      <SegmentedControl<DashboardViewMode>
        label="Dashboard view"
        mode="tabs"
        idBase="dash-view"
        options={VIEWS}
        value={viewMode}
        onChange={onViewModeChange}
      />
      <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
    </div>
  );
}
