'use client';

import { Archivo, JetBrains_Mono } from 'next/font/google';
import { memo, useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { streetMarkup } from '@/lib/scene/street';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { fadeNight, flashDusk, onSkyShift, swapOrbs } from '@/lib/ui/skyShift';

/**
 * The phone's version of the drawn neighbourhood (StageScene): a tall first screen with 01,
 * and a short band with its own numeral above each later section. Shown below 700px only.
 *
 * On a theme switch the sun sets behind the houses while the moon rises (and back), as on the
 * sign-in screens. The street is defined once and painted twice (day and night), and each layer is
 * its own element so only opacity and transform move. Styled by styles/phone-sky.css.
 */

const grot = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', preload: false });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: '600', display: 'swap', preload: false });

interface SceneProps {
  width: number;
  height: number;
  /** Where the houses stand. */
  base: number;
  disc: [x: number, y: number, r: number];
  /** Which stop, 1 to 4: picks the sun's shade and the moon's phase (sky-phases.css). */
  phase: number;
  /** Houses start here. */
  from: number;
  /** Size of houses and trees. */
  scale: number;
  align: 'xMidYMax' | 'xMaxYMax';
}

/** The layers, back to front: skies, sun and moon, day street, night street. */
const Scene = memo(function Scene({ width, height, base, disc, from, phase, scale: k, align }: SceneProps) {
  const id = `ps${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [cx, cy, r] = disc;
  /* The drawing is anchored to the bottom, and to the middle or the right; so is the disc. */
  const place = {
    '--x': align === 'xMidYMax' ? cx - width / 2 : width - cx,
    '--y': height - cy,
    '--r': r,
  } as CSSProperties;

  /* The shared street, drawn at k times its own size. */
  const street = streetMarkup(from / k - 10, width / k + 20, base / k);

  const frame = { viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: `${align} slice`, 'aria-hidden': true, focusable: false } as const;

  return (
    <>
      <div className="ps__sky ps__sky--day" aria-hidden="true" />
      <div className="ps__sky ps__sky--night ps__night" aria-hidden="true" />
      <div className="ps__dusk" aria-hidden="true" />
      <span className="ps__disc ps__sun" data-phase={phase} style={place} aria-hidden="true" />
      <span className="ps__disc ps__moon" data-phase={phase} style={place} aria-hidden="true" />
      <svg {...frame}>
        <defs>
          <g id={id}>
            <g transform={`scale(${k})`} dangerouslySetInnerHTML={{ __html: street }} />
            <rect className="ps-ground" y={base} width={width} height={height - base} />
            <rect className="ps-kerb" y={base} width={width} height="3" />
          </g>
        </defs>
        <use href={`#${id}`} className="ps__paint-day" />
      </svg>
      <svg {...frame} className="ps__night">
        <use href={`#${id}`} className="ps__paint-night" />
      </svg>
    </>
  );
});

/** A drawing that plays the sunset or sunrise, if it is on screen when the theme is switched. */
function Sky({ className, children }: { className: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      onSkyShift((toDark) => {
        const el = root.current;
        if (!el) return;
        const box = el.getBoundingClientRect();
        if (!box.width || box.bottom <= 0 || box.top >= window.innerHeight) return;
        const sun = el.querySelector<HTMLElement>('.ps__sun');
        const moon = el.querySelector<HTMLElement>('.ps__moon');
        const dusk = el.querySelector('.ps__dusk');
        if (!sun || !moon || !dusk) return;
        /* Far enough for the disc and its halo to leave the bottom of the drawing. */
        const drop = Math.round(box.height - sun.offsetTop + sun.offsetHeight * 0.55);
        if (toDark) swapOrbs(sun, moon, drop);
        else swapOrbs(moon, sun, drop);
        el.querySelectorAll('.ps__night').forEach((layer) => fadeNight(layer, toDark));
        flashDusk(dusk);
      }),
    [],
  );

  return (
    <div className={`ps ${className}`} ref={root}>
      {children}
    </div>
  );
}

/** An unseen button over the hero's sun or moon, above the houses so its focus ring shows whole. */
function OrbSwitch() {
  const { toggleTheme, themeLabel } = useTheme();
  return <button type="button" className="ps__orb" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel} />;
}

/** The numeral is set twice, dark and cream, so it can fade with the sky behind it. */
function Numeral({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="ps__num" aria-hidden="true">
        {children}
      </div>
      <div className="ps__num ps__num--night ps__night" aria-hidden="true">
        {children}
      </div>
    </>
  );
}

export function PhoneHeroArt() {
  return (
    <Sky className="ps--hero">
      <Scene width={390} height={420} base={394} disc={HERO_DISC} from={4} phase={1} scale={0.72} align="xMidYMax" />
      <Numeral>
        <b className={grot.className}>01</b>
        <span className={mono.className}>
          Camella Homes Lipa
          <br />
          Lipa City, Batangas
        </span>
      </Numeral>
      <OrbSwitch />
    </Sky>
  );
}

const HERO_DISC: SceneProps['disc'] = [289, 280, 78];

/* Where each band's disc hangs, measured from the right edge: [from right, y, r]. */
const BAND_DISCS = [
  [78, 60, 50],
  [108, 66, 56],
  [66, 52, 44],
];
const BAND_W = 700;

export function PhoneBand({ stop }: { stop: 2 | 3 | 4 }) {
  const [right, y, r] = BAND_DISCS[stop - 2];
  return (
    <Sky className="ps--band">
      <Scene width={BAND_W} height={176} base={150} disc={[BAND_W - right, y, r]} from={BAND_W - 194} phase={stop} scale={0.62} align="xMaxYMax" />
      <Numeral>
        <b className={grot.className}>{`0${stop}`}</b>
      </Numeral>
    </Sky>
  );
}
