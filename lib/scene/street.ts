/**
 * The one drawn neighbourhood: three rows of houses and trees. The sign-in screens, the phone
 * landing page and the wide landing page (through graphics/backgrounds/v6-neoswiss/gen.mjs, which
 * Node runs on this file directly) all draw from here, so they cannot drift apart.
 *
 * Returns SVG markup. It carries class names only; each caller sets the colours:
 * .s-row--far|mid|near with .s-body and .s-tree, then .s-glass and .s-lit for doors and windows.
 */

interface Row {
  id: 'far' | 'mid' | 'near';
  seed: number;
  width: [number, number];
  height: [number, number];
  gap: [number, number];
  lift: number;
}

const ROWS: Row[] = [
  { id: 'far', seed: 11, width: [34, 70], height: [78, 150], gap: [-8, 10], lift: 26 },
  { id: 'mid', seed: 29, width: [46, 100], height: [58, 128], gap: [2, 34], lift: 10 },
  { id: 'near', seed: 47, width: [42, 128], height: [40, 112], gap: [10, 56], lift: 0 },
];

/** Same numbers on the server, in the browser and in the generator. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const n = (value: number) => Math.round(value * 10) / 10;

const rect = (x: number, y: number, w: number, h: number, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${extra}/>`;

function drawRow({ id, seed, width, height, gap, lift }: Row, from: number, to: number, ground: number) {
  const rand = seeded(seed);
  const between = ([min, max]: [number, number]) => Math.round(min + rand() * (max - min));
  const base = ground - lift;
  let out = '';
  let x = from;

  while (x < to) {
    const w = between(width);
    const h = between(height);
    const top = base - h;
    const cx = x + w / 2;
    const kind = Math.floor(rand() * 4);
    const rise = Math.round(w * (kind === 1 ? 0.5 : 0.32));

    if (kind === 2) {
      // Flat roof with a parapet and a water tank.
      out +=
        '<g class="s-body">' +
        rect(x, top + 10, w, h - 10) +
        rect(x - 3, top + 6, w + 6, 7) +
        rect(x + w * 0.62, top - 8, w * 0.2, 15) +
        '</g>';
    } else {
      out +=
        `<g class="s-body"><path d="M${n(x)} ${n(base)}V${n(top + rise)}L${n(cx)} ${n(top)}L${n(x + w)} ${n(top + rise)}V${n(base)}Z"/>` +
        (kind === 3 ? rect(x + w * 0.72, top + 2, w * 0.12, rise) : '') +
        '</g>';
    }

    if (id !== 'far') {
      const lit = rand() > 0.55;
      const dw = Math.max(10, Math.round(w * 0.2));
      const dh = Math.max(16, Math.round(h * 0.34));
      out += `<path class="${lit ? 's-lit' : 's-glass'}" d="M${n(cx - dw / 2)} ${n(base)}V${n(base - dh + dw / 2)}L${n(cx)} ${n(base - dh)}L${n(cx + dw / 2)} ${n(base - dh + dw / 2)}V${n(base)}Z"/>`;
      const windowY = top + (kind === 2 ? 22 : rise + 6);
      if (w > 58 && base - dh - windowY > 16) {
        const size = Math.round(w * 0.13);
        for (const at of [0.2, 0.67]) {
          out += rect(x + w * at, windowY, size, size, ` class="${rand() > 0.6 ? 's-lit' : 's-glass'}"`);
        }
      }
    }

    x += w + between(gap);

    // Trees fill some of the wider gaps: leaf from the logo, round crown or poplar.
    if (rand() > 0.55) {
      const th = between([30, 74]);
      const tw = Math.round(th * 0.62);
      const tree = Math.floor(rand() * 3);
      const ty = base - th;
      const r = tw / 2;
      out +=
        '<g class="s-tree">' +
        rect(x + r - 2, base - th * 0.4, 4, th * 0.4) +
        (tree === 0
          ? `<path d="M${n(x)} ${n(ty)}h${r}a${r} ${r} 0 0 1 ${r} ${r}v${r}h${-r}a${r} ${r} 0 0 1 ${-r} ${-r}Z"/>`
          : tree === 1
            ? `<circle cx="${n(x + r)}" cy="${n(ty + r)}" r="${r}"/>`
            : rect(x + tw * 0.22, ty, tw * 0.56, th * 0.78, ` rx="${n(tw * 0.28)}"`)) +
        '</g>';
      x += tw + 4;
    }
  }

  return `<g class="s-row s-row--${id}">${out}</g>`;
}

/** Houses standing on `ground`, filling `from` to `to` (both in the caller's drawing units). */
export function streetMarkup(from: number, to: number, ground: number): string {
  return ROWS.map((row) => drawRow(row, from, to, ground)).join('');
}
