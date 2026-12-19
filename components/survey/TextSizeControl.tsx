'use client';

export type TextSize = 'normal' | 'large' | 'largest';

export const SIZE_KEY = 'recares.survey.size';
export const SIZE_SCALE: Record<TextSize, number> = { normal: 1, large: 1.15, largest: 1.3 };

export const SIZE_LABELS: Record<TextSize, { en: string; fil: string }> = {
  normal: { en: 'Normal', fil: 'Karaniwan' },
  large: { en: 'Large', fil: 'Malaki' },
  largest: { en: 'Largest', fil: 'Pinakamalaki' },
};

const SIZES: Array<{ id: TextSize; label: string; px: number }> = [
  { id: 'normal', label: 'Normal text size', px: 15 },
  { id: 'large', label: 'Large text size', px: 19 },
  { id: 'largest', label: 'Largest text size', px: 24 },
];

/** Saved choice, else Large on touch screens and phones, else Normal. Browser only. */
export function readStoredSize(): TextSize {
  try {
    const raw = window.localStorage.getItem(SIZE_KEY);
    if (raw === 'normal' || raw === 'large' || raw === 'largest') return raw;
  } catch {
    /* storage blocked */
  }
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const phone = window.matchMedia?.('(max-width: 767px)').matches;
  return coarse || phone ? 'large' : 'normal';
}

export function writeSize(size: TextSize): void {
  try {
    window.localStorage.setItem(SIZE_KEY, size);
  } catch {
    /* still works for this visit */
  }
}

/** Three 44px buttons, "A A A", each one size bigger. */
export function TextSizeControl({ size, onChange }: { size: TextSize; onChange: (size: TextSize) => void }) {
  return (
    <div className="sx-size" role="group" aria-label="Text size">
      {SIZES.map((item) => (
        <button
          key={item.id}
          type="button"
          className="sx-size__btn"
          aria-pressed={size === item.id}
          aria-label={item.label}
          title={item.label}
          onClick={() => onChange(item.id)}
        >
          <span aria-hidden="true" style={{ fontSize: item.px }}>
            A
          </span>
        </button>
      ))}
    </div>
  );
}
