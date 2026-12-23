/**
 * The move from one stop to the next on the landing page, when a pointer asks for it
 * (keyboard moves and reduced motion jump). The drawn background rides along, which is
 * what shows residents where they came from and how far they are along the fence.
 */

/** One stop to another. 0 turns the glide off. */
export const GLIDE_MS: number = 360;
/** Ease-in-out: something on screen moving from one place to another. */
const EASE_MOVE = [0.77, 0, 0.175, 1] as const;
/** Ease-out: a new target while already moving, so it does not stall before turning. */
const EASE_REDIRECT = [0.32, 0.72, 0, 1] as const;

function bezier([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  return (x: number) => {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 24; i += 1) {
      const mid = (low + high) / 2;
      if (at(x1, x2, mid) < x) low = mid;
      else high = mid;
    }
    return at(y1, y2, (low + high) / 2);
  };
}

const move = bezier(EASE_MOVE);
const redirect = bezier(EASE_REDIRECT);

/**
 * Scroll `el` sideways to `to`. Scroll snapping is off on the way and comes back on
 * arrival. Returns a function that stops the glide where it is.
 */
export function glide(el: HTMLElement, to: number, redirected: boolean, done: () => void) {
  const from = el.scrollLeft;
  const ease = redirected ? redirect : move;
  let start = 0;
  let frame = 0;
  const finish = () => {
    el.style.scrollSnapType = '';
    done();
  };
  const tick = (now: number) => {
    start ||= now;
    const p = Math.min(1, (now - start) / GLIDE_MS);
    el.scrollLeft = p < 1 ? from + (to - from) * ease(p) : to;
    if (p < 1) frame = requestAnimationFrame(tick);
    else finish();
  };
  el.style.scrollSnapType = 'none';
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    finish();
  };
}
