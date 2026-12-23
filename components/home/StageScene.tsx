'use client';

import { Archivo, JetBrains_Mono } from 'next/font/google';
import { useEffect, useRef, useState } from 'react';
import type { StageSection } from '@/lib/ui/stage';

/**
 * The drawn neighbourhood behind the notices (stage.css) and its stop numerals, 01 to 04.
 * Each numeral goes in the biggest clear spot of its section's screen: never on a notice and
 * never cut by the edge of a neighbouring stop. Phones hide the whole scene.
 */

const grot = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', preload: false });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: '600', display: 'swap', preload: false });

const SECTIONS: StageSection[] = ['survey', 'about', 'faq', 'contact'];

/* The drawing is 5414 x 844, anchored bottom left and scaled to cover. These are its yellow
   discs as [x, y, r]: keep them the same as SUNS in graphics/backgrounds/v6-neoswiss/gen.mjs. */
const ART_W = 5414;
const ART_H = 844;
const DISCS = [
  [390, 440, 188],
  [2590, 410, 92],
  [3800, 700, 128],
  [5284, 452, 118],
];
const ROOFS_Y = 615; // numerals stay above the houses when there is room
const LOW_Y = 700; // and may stand in front of them when there is not
const MAX_SIZE = 216;
const MIN_SIZE = 64;

type Box = [left: number, top: number, right: number, bottom: number];
type Spot = { x: number; y: number; size: number; compact: boolean };

/** Where `el` shows inside `root`. Screen rects, because large screens zoom the notices. */
function boxIn(el: HTMLElement, root: HTMLElement, margin: number): Box {
  const r = el.getBoundingClientRect();
  const o = root.getBoundingClientRect();
  return [r.left - o.left - margin, r.top - o.top - margin, r.right - o.left + margin, r.bottom - o.top + margin];
}

const overlaps = (a: Box, list: Box[]) =>
  list.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);

function place(scene: HTMLElement, items: (HTMLElement | null)[]): (Spot | null)[] {
  const wrap = scene.parentElement;
  const track = wrap?.parentElement;
  const width = scene.offsetWidth;
  const height = scene.offsetHeight;
  if (!wrap || !track || !width || !height) return SECTIONS.map(() => null);

  const view = track.clientWidth;
  const max = Math.max(0, track.scrollWidth - view);
  const stops = Array.from(wrap.querySelectorAll<HTMLElement>('[data-stop]'))
    .filter((el) => {
      const style = getComputedStyle(el);
      return style.display !== 'contents' && !style.scrollSnapAlign.startsWith('none');
    })
    .map((el) => ({ section: el.dataset.section, left: Math.min(el.offsetLeft, max) }));

  const scale = Math.max(width / ART_W, height / ART_H);
  const artY = (y: number) => height - (ART_H - y) * scale;
  const cards = Array.from(wrap.querySelectorAll<HTMLElement>('.notice, .stage__post')).map((el) =>
    boxIn(el, wrap, 24),
  );
  const discs = DISCS.map(([x, y, r]): Box => {
    const reach = r * scale + 12;
    return [x * scale - reach, artY(y) - reach, x * scale + reach, artY(y) + reach];
  });

  const spotFor = (section: StageSection, item: HTMLElement | null, compact: boolean): Spot | null => {
    item?.toggleAttribute('data-compact', compact);
    const digits = item?.querySelector('b');
    if (!item || !digits) return null;
    const inset = compact ? 20 : 40;
    const perPx = digits.offsetWidth / parseFloat(getComputedStyle(digits).fontSize);
    const label = item.querySelector<HTMLElement>('span');

    const find = (obstacles: Box[], floor: number): Spot | null => {
      for (let size = MAX_SIZE; size >= MIN_SIZE; size -= 4) {
        const w = Math.ceil(Math.max(perPx * size, label?.offsetWidth ?? 0));
        const h = Math.ceil(0.74 * size + (label ? label.offsetHeight + 22 : 0));
        for (let i = 0; i < stops.length; i++) {
          if (stops[i].section !== section) continue;
          const { left } = stops[i];
          for (let y = 48; y + h <= floor; y += 8) {
            for (let x = left + inset; x + w <= left + view - 32; x += 8) {
              const cut = stops.some(
                (s, j) =>
                  j !== i && x < s.left + view && x + w > s.left && !(x >= s.left && x + w <= s.left + view),
              );
              if (!cut && !overlaps([x, y, x + w, y + h], obstacles)) return { x, y, size, compact };
            }
          }
        }
      }
      return null;
    };

    const roofs = artY(ROOFS_Y);
    return (
      find([...cards, ...discs], roofs) ?? find(cards, roofs) ?? find(cards, artY(LOW_Y))
    );
  };

  /* A narrow margin gets the label on short lines rather than no numeral at all. */
  return SECTIONS.map((section, n) => {
    const spot = spotFor(section, items[n], false) ?? spotFor(section, items[n], true);
    items[n]?.toggleAttribute('data-compact', spot?.compact ?? false);
    return spot;
  });
}

export function StageScene() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [spots, setSpots] = useState<(Spot | null)[]>([]);

  useEffect(() => {
    const scene = sceneRef.current;
    const wrap = scene?.parentElement;
    const track = wrap?.parentElement;
    if (!scene || !wrap || !track) return;

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = place(scene, itemRefs.current);
        setSpots((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      });
    };

    /* The track covers window resizes, the wrap a change of layout, the notices their own height. */
    const observer = new ResizeObserver(update);
    [track, wrap, ...Array.from(wrap.querySelectorAll('.notice'))].forEach((el) => observer.observe(el));
    document.fonts.addEventListener('loadingdone', update);
    /* A notice still arriving or swinging is measured again once it has landed. */
    wrap.addEventListener('animationend', update);
    wrap.addEventListener('transitionend', update);
    document.fonts.load(`900 100px ${grot.style.fontFamily}`).then(update, update);
    update();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', update);
      wrap.removeEventListener('animationend', update);
      wrap.removeEventListener('transitionend', update);
    };
  }, []);

  return (
    <div ref={sceneRef} className="stage__scene" aria-hidden="true">
      {SECTIONS.map((section, i) => {
        const spot = spots[i];
        return (
          <div
            key={section}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            className="stage__num"
            data-placed={spot ? '' : undefined}
            data-compact={spot?.compact ? '' : undefined}
            style={spot ? { left: spot.x, top: spot.y, fontSize: spot.size } : undefined}
          >
            <b className={grot.className}>{`0${i + 1}`}</b>
            {i === 0 && (
              <span className={mono.className}>
                Camella Homes <i />
                Lipa
                <br />
                Lipa City, <i />
                Batangas
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
