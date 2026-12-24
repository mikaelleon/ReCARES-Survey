'use client';

import { Archivo, JetBrains_Mono } from 'next/font/google';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { fadeNight, flashDusk, onSkyShift, swapOrbs } from '@/lib/ui/skyShift';
import type { StageSection } from '@/lib/ui/stage';

/**
 * The drawn neighbourhood behind the notices (stage.css) and its stop numerals, 01 to 04.
 * Each numeral goes in the biggest clear spot of its section's screen: never on a notice and
 * never cut by the edge of a neighbouring stop. All four share one size, the largest that fits the
 * most crowded screen. Phones hide the whole scene.
 *
 * Layers, back to front: sky, dusk, suns or moons (also light/dark switches), houses and route,
 * numerals. On a theme switch the discs on screen set and rise (lib/ui/skyShift.ts).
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
  [3800, 500, 128],
  [5284, 452, 118],
];
const FRONTS = ['/images/landing/horizon-front-light.svg', '/images/landing/horizon-front-dark.svg'];
const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;
const ROOFS_Y = 540; // numerals stay above the houses when there is room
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

  const spotFor = (section: StageSection, item: HTMLElement | null, compact: boolean, max: number): Spot | null => {
    item?.toggleAttribute('data-compact', compact);
    const digits = item?.querySelector('b');
    if (!item || !digits) return null;
    const inset = compact ? 20 : 40;
    const perPx = digits.offsetWidth / parseFloat(getComputedStyle(digits).fontSize);
    const label = item.querySelector<HTMLElement>('span');

    const find = (obstacles: Box[], floor: number): Spot | null => {
      for (let size = max; size >= MIN_SIZE; size -= 4) {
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
  const fit = (max: number) =>
    SECTIONS.map((section, n) => spotFor(section, items[n], false, max) ?? spotFor(section, items[n], true, max));

  /* One size for all four, so walking the fence never makes the number grow or shrink. */
  const roomiest = fit(MAX_SIZE);
  const common = Math.min(...roomiest.flatMap((spot) => (spot ? [spot.size] : [])));
  const spots = Number.isFinite(common) ? fit(common) : roomiest;
  spots.forEach((spot, n) => items[n]?.toggleAttribute('data-compact', spot?.compact ?? false));
  return spots;
}

export function StageScene() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [spots, setSpots] = useState<(Spot | null)[]>([]);
  const artRef = useRef<HTMLDivElement>(null);
  const { toggleTheme, themeLabel } = useTheme();
  const press = useRef<{ x: number; y: number; mouse: boolean } | null>(null);

  /* The stage captures a mouse drag, which takes the click away from whatever was pressed. So a
     disc is not a <button> (the drag would skip it): a mouse press that does not travel toggles
     on release, while touch and pen use the ordinary click. */
  const onPointerDown = (e: PointerEvent) => {
    const mouse = e.pointerType === 'mouse';
    press.current = { x: e.clientX, y: e.clientY, mouse };
    if (!mouse || e.button !== 0) return;
    window.addEventListener(
      'pointerup',
      (up) => {
        if (Math.hypot(up.clientX - e.clientX, up.clientY - e.clientY) <= 4) toggleTheme();
      },
      { once: true },
    );
  };

  useEffect(() => {
    const scene = sceneRef.current;
    const art = artRef.current;
    const track = scene?.parentElement?.parentElement;
    if (!scene || !art || !track) return;
    const orbs = Array.from(art.querySelectorAll<HTMLElement>('.stage__orb'));

    /* Only a disc fully in view can be tabbed to, and only discs in view are animated. */
    const seen = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
          if (isIntersecting) seen.add(target);
          else seen.delete(target);
          const whole = intersectionRatio > 0.9;
          target.setAttribute('tabindex', whole ? '0' : '-1');
          target.setAttribute('aria-hidden', String(!whole));
        });
      },
      { root: track, threshold: [0, 0.91] },
    );
    orbs.forEach((orb) => observer.observe(orb));

    /* Fetch the other theme's drawing once the page is quiet, so the first switch has it. */
    const warm = () => {
      if (!window.matchMedia('(min-width: 700px)').matches) return;
      FRONTS.forEach((src) => (new Image().src = src));
      scene.setAttribute('data-warm', '');
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(warm)
      : window.setTimeout(warm, 2500);

    const stop = onSkyShift((toDark) => {
      scene.setAttribute('data-warm', '');
      const height = art.offsetHeight;
      orbs.forEach((orb, i) => {
        const [sun, moon] = Array.from(orb.children);
        if (!seen.has(orb) || !sun || !moon) return;
        const [, y, r] = DISCS[i];
        const drop = Math.round((height * (ART_H - y + r * 1.5)) / ART_H);
        if (toDark) swapOrbs(sun, moon, drop);
        else swapOrbs(moon, sun, drop);
      });
      scene.querySelectorAll('.stage__night').forEach((layer) => fadeNight(layer, toDark));
      const dusk = scene.querySelector('.stage__dusk');
      if (dusk) flashDusk(dusk);
    });

    return () => {
      stop();
      observer.disconnect();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const wrap = scene?.parentElement;
    const track = wrap?.parentElement;
    if (!scene || !wrap || !track) return;

    let frame = 0;
    let placed = false;
    /* A swinging notice covers a tilted, wider box: keep the last placement until it lands. */
    const swinging = () =>
      wrap
        .getAnimations({ subtree: true })
        .some((a) => a instanceof CSSAnimation && a.animationName === 'noticeGust' && a.playState === 'running');
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (placed && swinging()) return; // animationend measures again
        const next = place(scene, itemRefs.current);
        placed = next.some(Boolean);
        setSpots((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      });
    };

    /* The track covers window resizes, the wrap a change of layout, the notices their own height. */
    const observer = new ResizeObserver(update);
    [track, wrap, ...Array.from(wrap.querySelectorAll('.notice'))].forEach((el) => observer.observe(el));
    document.fonts.addEventListener('loadingdone', update);
    /* A notice still arriving or swinging is measured again once it has landed. */
    wrap.addEventListener('animationend', update);
    wrap.addEventListener('animationcancel', update);
    wrap.addEventListener('transitionend', update);
    document.fonts.load(`900 100px ${grot.style.fontFamily}`).then(update, update);
    update();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', update);
      wrap.removeEventListener('animationend', update);
      wrap.removeEventListener('animationcancel', update);
      wrap.removeEventListener('transitionend', update);
    };
  }, []);

  return (
    <div ref={sceneRef} className="stage__scene">
      <div ref={artRef} className="stage__art">
        <div className="stage__sky stage__sky--day" />
        <div className="stage__sky stage__night" />
        <div className="stage__dusk" />
        {DISCS.map(([x, y, r], phase) => (
          <div
            key={x}
            className="stage__orb"
            role="button"
            tabIndex={-1}
            aria-label={themeLabel}
            title={themeLabel}
            style={{
                left: pct(x - r, ART_W),
                top: pct(y - r, ART_H),
                width: pct(2 * r, ART_W),
            }}
            onPointerDown={onPointerDown}
            onClick={(e) => {
              if (!press.current?.mouse || e.detail === 0) toggleTheme();
              press.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              if (!e.repeat) toggleTheme();
            }}
          >
            <span className="stage__sun" data-phase={phase + 1} />
            <span className="stage__moon" data-phase={phase + 1} />
          </div>
        ))}
        <div className="stage__front stage__front--day" />
        <div className="stage__front stage__night" />
      </div>
      {SECTIONS.map((section, i) => {
        const spot = spots[i];
        return (
          <div
            key={section}
            aria-hidden="true"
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
