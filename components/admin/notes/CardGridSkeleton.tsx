import { SkelLine } from '@/components/ui/Skeleton';

/** Placeholder shaped like the note cards, shown only when loading is slow. */
export function CardGridSkeleton() {
  return (
    <ul className="finding-notes-grid" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <li key={i}>
          <div className="finding-note-card">
            <SkelLine size="sm" style={{ width: 120 }} />
            <SkelLine size="md" style={{ width: '70%' }} />
            <SkelLine size="sm" />
            <SkelLine size="sm" style={{ width: '85%' }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
