'use client';

import { useEffect, useRef } from 'react';
import { seeded, streetMarkup } from '@/lib/scene/street';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { fadeNight, flashDusk, onSkyShift, swapOrbs } from '@/lib/ui/skyShift';

/**
 * The drawn neighbourhood behind the sign-in screens: three rows of houses and trees, and a sun or
 * moon that is also a light/dark switch. On a switch the one in the sky sets behind the houses
 * while the other rises, and the night sky fades in or out. Styled by styles/auth-scene.css.
 *
 * The drawing is defined once and painted twice (day and night), so the whole street can
 * crossfade. Motion uses the Web Animations API because the theme switch turns CSS transitions off.
 */

const W = 1600;
const H = 380;
const BASE = 340;

const STREET = streetMarkup(-20, W + 20, BASE);

const STARS = (() => {
  const rand = seeded(83);
  return Array.from({ length: 70 }, (_, i) => ({
    left: `${(rand() * 100).toFixed(2)}%`,
    top: `${(rand() * 62).toFixed(2)}%`,
    size: rand() > 0.82 ? 4 : 2,
    delay: `${(i % 9) * 0.45}s`,
  }));
})();

export function AuthScene() {
  const { toggleTheme, themeLabel } = useTheme();
  const root = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLSpanElement>(null);
  const moon = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      onSkyShift((toDark) => {
        const el = root.current;
        if (!el || !sun.current || !moon.current) return;
        const drop = Math.round(el.clientHeight * 0.82);
        if (toDark) swapOrbs(sun.current, moon.current, drop);
        else swapOrbs(moon.current, sun.current, drop);
        el.querySelectorAll('.auth-sky__night').forEach((layer) => fadeNight(layer, toDark));
        const dusk = el.querySelector('.auth-sky__dusk');
        if (dusk) flashDusk(dusk);
      }),
    [],
  );

  return (
    <div className="auth-sky" ref={root}>
      <div className="auth-sky__day" aria-hidden="true" />
      <div className="auth-sky__night" aria-hidden="true">
        {STARS.map((star, i) => (
          <i
            key={i}
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: star.delay,
            }}
          />
        ))}
      </div>

      <div className="auth-sky__dusk" aria-hidden="true" />

      <button type="button" className="auth-sky__orb" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
        <span className="auth-sky__sun" ref={sun} />
        <span className="auth-sky__moon" ref={moon} />
      </button>

      <svg
        className="auth-sky__street"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <g id="auth-street">
            <g dangerouslySetInnerHTML={{ __html: STREET }} />
            <rect className="s-ground" x="0" y={BASE} width={W} height={H - BASE} />
            <rect className="s-kerb" x="0" y={BASE} width={W} height="4" />
          </g>
        </defs>
        <use href="#auth-street" className="auth-sky__day-paint" />
        <use href="#auth-street" className="auth-sky__night auth-sky__night-paint" />
      </svg>
      <div className="auth-sky__grain" aria-hidden="true" />
    </div>
  );
}
