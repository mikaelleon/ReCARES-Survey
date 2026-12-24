import { useId } from 'react';
import '@/styles/goal-icon.css';

/**
 * A study goal's mark: the logo's four leaves in green, with this goal's own leaf in yellow
 * (goal 1 top left, 2 top right, 3 bottom right) and its icon in the clear centre.
 * The fourth leaf, bottom left, is the survey's thank-you screen: your part is in.
 * Colours come from goal-icon.css, so it follows the theme. Decorative: the text beside it says the same.
 */

/* One leaf, drawn top left: sharp at the centre (240,240), round outward. */
const LEAF = 'M240 240H72C30 235 0 200 0 157C0 115 32 80 74 73C80 30 115 0 157 0C202 0 238 35 240 78Z';
/* The four positions, clockwise from top left, as mirror scales. */
const LEAVES = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

const GLYPHS = [
  /* At home: the house arch from the shield logo. */
  <path key="home" d="M266 112L414 204V410H340V246L266 200L192 246V410H118V204Z" />,
  /* Track: two steps done, one still open. */
  <g key="track">
    <path d="M174 160H190V372H174Z" />
    <circle cx="182" cy="160" r="36" />
    <circle cx="182" cy="266" r="36" />
    <path fillRule="evenodd" d="M182 336A36 36 0 1 1 182 408A36 36 0 1 1 182 336ZM182 356A16 16 0 1 0 182 388A16 16 0 1 0 182 356Z" />
    <path d="M248 142H404V178H248ZM248 248H376V284H248ZM248 354H340V390H248Z" />
  </g>,
  /* Clear notices: a sheet with a folded corner. */
  <path key="clear" fillRule="evenodd" d="M154 112H320L378 170V420H154ZM190 214H342V246H190ZM190 280H342V312H190ZM190 346H290V378H190Z" />,
  /* Thank you: a check. */
  <path key="done" d="M120 280L174 226L232 284L358 158L412 212L232 392Z" />,
];

export function GoalIcon({ goal }: { goal: number }) {
  const id = `goal${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg className="goal__icon" viewBox="-24 -24 528 528" aria-hidden="true">
      <defs>
        {(['on', 'leaf'] as const).map((tone) => (
          <linearGradient key={tone} id={`${id}${tone}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: `var(--goal-${tone}-from)` }} />
            <stop offset="1" style={{ stopColor: `var(--goal-${tone}-to)` }} />
          </linearGradient>
        ))}
        {/* The same film grain as the page's drawing, only on what is painted. */}
        <filter id={`${id}grain`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.14" numOctaves="2" seed="5" />
          <feColorMatrix type="saturate" values="0" />
          <feComposite in2="SourceAlpha" operator="in" result="noise" />
          <feBlend in="noise" in2="SourceGraphic" mode="soft-light" />
        </filter>
      </defs>
      <g filter={`url(#${id}grain)`}>
        {LEAVES.map(([sx, sy], i) => (
          <path
            key={i}
            d={LEAF}
            fill={`url(#${id}${i === goal ? 'on' : 'leaf'})`}
            transform={`translate(${240 - sx * 9} ${240 - sy * 9}) scale(${sx} ${sy}) translate(-240 -240)`}
          />
        ))}
        <circle cx="240" cy="240" r="122" style={{ fill: 'var(--paper)' }} />
        <g style={{ fill: 'var(--goal-ink)' }} transform={`translate(240 240) scale(${250 / 532}) translate(-266 -266)`}>
          {GLYPHS[goal]}
        </g>
      </g>
    </svg>
  );
}
