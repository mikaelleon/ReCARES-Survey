import { THEME_SHIFT } from '@/lib/theme/ThemeProvider';

/**
 * Sunset and sunrise, shared by the sign-in scene and the landing page. When the theme is switched,
 * the sun or moon in the sky sets while the other rises, and the night layers fade.
 *
 * Only transform and opacity are animated, so the browser can do it all on the compositor. It uses
 * the Web Animations API because the theme switch turns CSS transitions off.
 */

export const SKY_SHIFT_MS = 1400;

/** Calls `run` on every theme switch, unless the visitor asks for less motion. */
export function onSkyShift(run: (toDark: boolean) => void): () => void {
  const listener = (event: Event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    run((event as CustomEvent<'light' | 'dark'>).detail === 'dark');
  };
  window.addEventListener(THEME_SHIFT, listener);
  return () => window.removeEventListener(THEME_SHIFT, listener);
}

/**
 * `leaving` sets down and to the right; `arriving` rises from the left into its own place.
 * `drop` is how far below its resting spot (in px) it has to go to be hidden.
 */
export function swapOrbs(leaving: Element, arriving: Element, drop: number): void {
  const timing: KeyframeAnimationOptions = {
    duration: SKY_SHIFT_MS,
    easing: 'cubic-bezier(0.55, 0, 0.3, 1)',
  };
  leaving.animate(
    [
      { transform: 'translate(0, 0)', opacity: 1 },
      { transform: `translate(70px, ${drop * 0.4}px)`, opacity: 1, offset: 0.45 },
      { transform: `translate(120px, ${drop}px)`, opacity: 1 },
    ],
    timing,
  );
  arriving.animate(
    [
      { transform: `translate(-120px, ${drop}px)`, opacity: 1 },
      { transform: `translate(-70px, ${drop * 0.4}px)`, opacity: 1, offset: 0.55 },
      { transform: 'translate(0, 0)', opacity: 1 },
    ],
    timing,
  );
}

/** Fade a night layer in (to dark) or out (to light). Its resting opacity comes from CSS. */
export function fadeNight(layer: Element, toDark: boolean): void {
  layer.animate([{ opacity: toDark ? 0 : 1 }, { opacity: toDark ? 1 : 0 }], {
    duration: SKY_SHIFT_MS,
    easing: 'ease-in-out',
  });
}

/** The golden moment in between: a layer that rests at opacity 0 and peaks mid-switch. */
export function flashDusk(layer: Element): void {
  layer.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.5 }, { opacity: 0 }], {
    duration: SKY_SHIFT_MS,
    easing: 'ease-in-out',
  });
}
