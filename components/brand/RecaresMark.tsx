import Image from 'next/image';
import type { CSSProperties } from 'react';

/** The mark for light surfaces: the colour letters. */
export const RECARES_ICON = '/images/ReCARES-LOGO_SVG/recares-icon.svg';
/** The mark for dark and emerald surfaces: white linework. */
export const RECARES_ICON_DARK = '/images/ReCARES-LOGO_SVG/recares-icon-darkmode.svg';

/**
 * The ReCARES mark. `on` says what it sits on:
 *   - `dark`: always a dark or emerald surface (the navbar, the sidebar): the dark-mode file.
 *   - `auto`: light in light theme, dark in dark theme: both files, and the theme shows one.
 *   - `light`: always a light surface: the colour file.
 */
export function RecaresMark({
  size = 40,
  on = 'light',
  alt = '',
  priority = false,
  className = '',
}: {
  size?: number;
  on?: 'dark' | 'auto' | 'light';
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const img = (src: string, cls: string, label: string) => (
    <Image
      src={src}
      alt={label}
      width={size}
      height={size}
      priority={priority}
      unoptimized
      className={cls}
    />
  );
  return (
    <span
      className={`recares-mark recares-mark--${on} ${className}`.trim()}
      style={{ '--mark': `${size}px` } as CSSProperties}
    >
      {on === 'dark' ? (
        img(RECARES_ICON_DARK, '', alt)
      ) : on === 'light' ? (
        img(RECARES_ICON, '', alt)
      ) : (
        <>
          {img(RECARES_ICON, 'recares-mark__light', alt)}
          {img(RECARES_ICON_DARK, 'recares-mark__dark', '')}
        </>
      )}
    </span>
  );
}
