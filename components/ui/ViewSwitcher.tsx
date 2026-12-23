'use client';

import type { ReactNode } from 'react';
import { SegmentedControl } from '@/components/admin/ui/SegmentedControl';

export interface ViewOption<T extends string> {
  /** The option's identity. `value` is accepted as an alias so existing callers keep working. */
  id?: T;
  value?: T;
  label: string;
  icon: ReactNode;
}

/** How the same data is shown: a SegmentedControl that drops to icons on phones. */
export function ViewSwitcher<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ViewOption<T>[];
  onChange: (next: T) => void;
}) {
  return (
    <SegmentedControl
      label={label}
      value={value}
      options={options.map((o) => ({ value: (o.id ?? o.value) as T, label: o.label, icon: o.icon }))}
      onChange={onChange}
      iconOnlyNarrow
    />
  );
}
