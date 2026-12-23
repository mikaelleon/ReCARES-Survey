import { Archivo, JetBrains_Mono } from 'next/font/google';
import { useId } from 'react';

/**
 * The phone's version of the drawn neighbourhood (StageScene): a tall first screen with 01,
 * and a short band with its own numeral above each later section. Shown below 700px only.
 * Colours come from stage.css, so it follows the theme.
 */

const grot = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', preload: false });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: '600', display: 'swap', preload: false });

const LOBE_A = 'M0 0H266C413 0 532 119 532 266V532H266C119 532 0 413 0 266Z';
const LOBE_B = 'M532 0V266C532 413 413 532 266 532H0V266C0 119 119 0 266 0Z';

/* Far row: gables and capsules, alternating. Near row: houses [width, height, lit] and lobe trees
   [size, trunk], repeated until the drawing is full. */
const FAR_H = [74, 108, 66, 92, 58];
const NEAR = [
  { house: [58, 54], lit: false },
  { tree: [40, 22], lobe: LOBE_A },
  { house: [76, 72], lit: true },
  { tree: [46, 26], lobe: LOBE_B },
  { house: [62, 58], lit: false },
  { tree: [36, 20], lobe: LOBE_A },
  { house: [70, 64], lit: true },
];

const gable = (x: number, base: number, w: number, h: number) =>
  `M${x} ${base}V${base - h + w * 0.31}L${x + w / 2} ${base - h}L${x + w} ${base - h + w * 0.31}V${base}Z`;

function House({ x, base, w, h, lit }: { x: number; base: number; w: number; h: number; lit: boolean }) {
  const top = base - h;
  const cx = x + w / 2;
  const rise = w * 0.31;
  const leg = w * 0.25;
  const inTop = top + leg * 1.15;
  const inEave = inTop + (cx - x - leg) * 0.62;
  return (
    <>
      <path className={lit ? 'ps-lit' : 'ps-door'} d={`M${x + leg} ${base}V${inEave}L${cx} ${inTop}L${x + w - leg} ${inEave}V${base}Z`} />
      <path className="ps-near" d={`M${x} ${base}V${top + rise}L${cx} ${top}L${x + w} ${top + rise}V${base}H${x + w - leg}V${inEave}L${cx} ${inTop}L${x + leg} ${inEave}V${base}Z`} />
    </>
  );
}

interface SceneProps {
  width: number;
  height: number;
  /** Where the houses stand. */
  base: number;
  disc: [x: number, y: number, r: number];
  /** Houses start here. */
  from: number;
  /** Size of houses and trees. */
  scale: number;
  align: 'xMidYMax' | 'xMaxYMax';
}

function Scene({ width, height, base, disc, from, scale: k, align }: SceneProps) {
  const id = `ps${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [cx, cy, r] = disc;

  const far = [];
  for (let x = from - 10, i = 0; x < width; x += 64 * k, i++) {
    const h = FAR_H[i % FAR_H.length] * k;
    far.push(
      i % 2 ? (
        <rect key={i} x={x + 8} y={base - h} width={38 * k} height={h + 20} rx={19 * k} />
      ) : (
        <path key={i} d={gable(x, base, 68 * k, h)} />
      ),
    );
  }

  const near = [];
  for (let x = from, i = 0; x < width; i++) {
    const item = NEAR[i % NEAR.length];
    const [a, b] = (item.house ?? item.tree).map((n) => n * k);
    near.push(
      item.house ? (
        <House key={i} x={x} base={base} w={a} h={b} lit={item.lit} />
      ) : (
        <g key={i}>
          <path className="ps-near" d={`M${x + a / 2 - 3} ${base - b - a / 2}h6V${base}h-6Z`} />
          <path className="ps-tree" transform={`translate(${x} ${base - b - a}) scale(${a / 532})`} d={item.lobe} />
        </g>
      ),
    );
    x += a + 10 * k;
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio={`${align} slice`}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2={base} gradientUnits="userSpaceOnUse">
          {[0, 0.34, 0.66, 1].map((offset, i) => (
            <stop key={offset} offset={offset} className={`ps-sky${i}`} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}disc`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ps-sun0" />
          <stop offset="0.48" className="ps-sun1" />
          <stop offset="0.8" className="ps-sun2" />
          <stop offset="1" className="ps-sun2" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" className="ps-glow" />
          <stop offset="1" className="ps-glow" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={width} height={height} fill={`url(#${id}sky)`} />
      <circle cx={cx} cy={cy} r={r * 2.1} fill={`url(#${id}glow)`} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}disc)`} />
      <g className="ps-far">{far}</g>
      {near}
      <rect className="ps-ground" y={base} width={width} height={height - base} />
      <rect className="ps-kerb" y={base} width={width} height="3" />
    </svg>
  );
}

export function PhoneHeroArt() {
  return (
    <div className="ps ps--hero" aria-hidden="true">
      <Scene width={390} height={420} base={394} disc={[289, 306, 78]} from={4} scale={1} align="xMidYMax" />
      <div className="ps__num">
        <b className={grot.className}>01</b>
        <span className={mono.className}>
          Camella Homes Lipa
          <br />
          Lipa City, Batangas
        </span>
      </div>
    </div>
  );
}

/* Where each band's disc hangs, measured from the right edge: [from right, y, r]. */
const BAND_DISCS = [
  [78, 92, 50],
  [108, 118, 58],
  [66, 70, 44],
];
const BAND_W = 700;

export function PhoneBand({ stop }: { stop: 2 | 3 | 4 }) {
  const [right, y, r] = BAND_DISCS[stop - 2];
  return (
    <div className="ps ps--band" aria-hidden="true">
      <Scene width={BAND_W} height={176} base={150} disc={[BAND_W - right, y, r]} from={BAND_W - 194} scale={0.72} align="xMaxYMax" />
      <div className="ps__num">
        <b className={grot.className}>{`0${stop}`}</b>
      </div>
    </div>
  );
}
