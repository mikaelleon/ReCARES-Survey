'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { IconButton } from '@/components/admin/ui';
import { HorizontalBars } from '@/components/admin/charts/HorizontalBars';
import { PieChart } from '@/components/admin/charts/PieChart';
import type { CountBucket } from '@/lib/admin/analytics';
import { chartTextForCopy, type ChartKind } from '@/lib/admin/responseQuestions';

function useInViewOnce<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return { ref, seen };
}

/**
 * Forms-style question card: title, chart, copy action.
 */
export function QuestionChartCard({
  title,
  responseCount,
  kind,
  buckets,
  compact = false,
  onRemove,
}: {
  title: string;
  responseCount: number;
  kind: ChartKind;
  buckets: CountBucket[];
  compact?: boolean;
  onRemove?: () => void;
}) {
  const { ref, seen } = useInViewOnce<HTMLElement>();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        chartTextForCopy(title, responseCount, buckets),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article ref={ref} className={`gf-card${compact ? ' gf-card--compact' : ''}`}>
      <header className="gf-card__head">
        <div className="gf-card__titles">
          <h3 className="gf-card__title">{title}</h3>
        </div>
        <div className="gf-card__head-actions">
          <IconButton
            className="gf-card__copy"
            label={copied ? 'Chart copied' : `Copy chart for ${title}`}
            title={copied ? 'Copied' : 'Copy chart'}
            icon={copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            onClick={() => void handleCopy()}
          />
          {onRemove ? (
            <IconButton
              className="gf-card__remove"
              label={`Remove ${title} from Summary`}
              icon={<X size={16} aria-hidden="true" />}
              onClick={onRemove}
            />
          ) : null}
        </div>
      </header>
      <div className="gf-card__body">
        {kind === 'pie' ? (
          <PieChart buckets={buckets} animate={seen} />
        ) : (
          <HorizontalBars buckets={buckets} animate={seen} wrapLabels />
        )}
      </div>
    </article>
  );
}
