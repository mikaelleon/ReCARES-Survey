'use client';

import { useState } from 'react';
import { Activity, BarChart3, Gauge, PieChart, X } from 'lucide-react';
import { AdminOverlayPortal } from '@/components/admin/AdminOverlayPortal';
import { Button, IconButton } from '@/components/admin/ui';
import { useDrawerFocus } from '@/components/admin/useDrawerFocus';
import {
  SUMMARY_WIDGET_CATALOG,
  type SummaryWidgetMeta,
  type WidgetKind,
} from '@/lib/admin/summaryWidgets';

function iconFor(kind: WidgetKind) {
  if (kind === 'pie') return PieChart;
  if (kind === 'gauge') return Gauge;
  if (kind === 'stat' || kind === 'composite') return Activity;
  return BarChart3;
}

/**
 * Modal to pin/unpin Summary charts for the current admin only.
 */
export function AddWidgetModal({
  open,
  selectedIds,
  onClose,
  onToggle,
}: {
  open: boolean;
  selectedIds: string[];
  onClose: () => void;
  onToggle: (id: string) => void;
}) {
  // Focus moves in and stays in, Escape closes, focus returns to the opener.
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  useDrawerFocus(open, panel, onClose);

  if (!open) return null;

  const selected = new Set(selectedIds);

  return (
    <AdminOverlayPortal>
      <div className="widget-modal-root" role="presentation">
        <div className="widget-modal__backdrop" aria-hidden="true" onClick={onClose} />
        <div
          ref={setPanel}
          className="widget-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="widget-modal-title"
        >
          <header className="widget-modal__head">
            <div>
              <h2 id="widget-modal-title" className="widget-modal__title">
                Add widgets
              </h2>
              <p className="widget-modal__lead">
                Pin charts to your Summary view. Choices save to your admin profile only.
              </p>
            </div>
            <IconButton
              label="Close"
              icon={<X size={20} strokeWidth={2.2} aria-hidden="true" />}
              onClick={onClose}
            />
          </header>
          <ul className="widget-modal__grid">
            {SUMMARY_WIDGET_CATALOG.map((item) => (
              <WidgetPickCard
                key={item.id}
                item={item}
                selected={selected.has(item.id)}
                onToggle={() => onToggle(item.id)}
              />
            ))}
          </ul>
        </div>
      </div>
    </AdminOverlayPortal>
  );
}

function WidgetPickCard({
  item,
  selected,
  onToggle,
}: {
  item: SummaryWidgetMeta;
  selected: boolean;
  onToggle: () => void;
}) {
  const Icon = iconFor(item.kind);
  return (
    <li className={`widget-pick${selected ? ' is-selected' : ''}`}>
      <div className="widget-pick__icon" aria-hidden="true">
        <Icon size={22} strokeWidth={2.1} />
      </div>
      <div className="widget-pick__body">
        <h3 className="widget-pick__title">{item.title}</h3>
        <p className="widget-pick__desc">{item.description}</p>
        <span className="widget-pick__tag">{item.tag}</span>
      </div>
      <Button
        variant={selected ? 'secondary' : 'primary'}
        size="sm"
        onClick={onToggle}
        aria-label={`${selected ? 'Remove' : 'Add'} ${item.title}`}
      >
        {selected ? 'Remove' : 'Add'}
      </Button>
    </li>
  );
}
