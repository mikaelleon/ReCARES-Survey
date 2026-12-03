'use client';

import { RecaresMark } from '@/components/brand/RecaresMark';

export type LogoSurface = 'dark' | 'light' | 'favicon';

export interface RecaresLogoProps {
  /** Where the logo sits: `dark` (emerald or black) uses the dark-mode file. */
  surface: LogoSurface;
  size?: number;
  className?: string;
  priority?: boolean;
}

/**
 * ReCARES logo. One mark (see RecaresMark); `surface` picks the colour or the dark-mode file.
 */
export function RecaresLogo({ surface, size = 40, className, priority = false }: RecaresLogoProps) {
  return (
    <RecaresMark
      size={size}
      on={surface === 'dark' ? 'dark' : 'light'}
      alt="ReCARES Survey"
      className={className}
      priority={priority}
    />
  );
}

/** On the page itself: colour file in light theme, dark-mode file in dark theme. */
export function RecaresLogoForPage({
  size = 72,
  className,
  priority = false,
}: Omit<RecaresLogoProps, 'surface'> & { lightSurface?: 'light' | 'favicon' }) {
  return (
    <RecaresMark size={size} on="auto" alt="ReCARES Survey" className={className} priority={priority} />
  );
}
