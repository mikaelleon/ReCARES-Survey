'use client';

import { useEffect } from 'react';

/**
 * Desktop, tablet and mobile: after a single-choice answer (mouse or touch) (radio, Likert, yes/no), glide to
 * the next question card, including a follow-up that the answer just revealed.
 * Multi-select, text and number inputs never trigger it, and reduced motion
 * gets an instant jump. `enabled` lets the caller pause it on non-question
 * screens.
 */
const SETTLE_MS = 220; // lets React render revealed follow-ups and the pick animation finish

function cardHasAnswer(card: HTMLElement): boolean {
  if (card.querySelector('input[type="radio"]')) {
    return !!card.querySelector('input[type="radio"]:checked');
  }
  if (card.querySelector('input[type="checkbox"]')) {
    return !!card.querySelector('input[type="checkbox"]:checked');
  }
  const field = card.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select');
  return !!field && field.value.trim() !== '';
}

export function useAutoAdvance(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;

    // Keyboard users arrow through radios (each arrow fires `change`) and must
    // not be pulled away, so only pointer picks advance. Any wheel or key press
    // cancels a pending glide so it never fights the user's own scrolling.
    let viaPointer = false;
    const onPointer = () => { viaPointer = true; };
    const cancel = (event: Event) => {
      if (event.type === 'keydown') viaPointer = false;
      window.clearTimeout(timer);
    };

    const onChange = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!viaPointer ||!(target instanceof HTMLInputElement) || target.type !== 'radio') return;
      const current = target.closest<HTMLElement>('.survey-card');
      if (!current) return;

      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!current.isConnected) return;
        const cards = Array.from(document.querySelectorAll<HTMLElement>('.survey-card'));
        const after = cards.slice(cards.indexOf(current) + 1);
        // Prefer the next unanswered card; fall back to the next card of any kind.
        const next = after.find((card) => !cardHasAnswer(card)) ?? after[0];
        if (!next) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        next.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }, SETTLE_MS);
    };

    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', cancel, true);
    document.addEventListener('wheel', cancel, { capture: true, passive: true });
    document.addEventListener('change', onChange);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', cancel, true);
      document.removeEventListener('wheel', cancel, true);
      document.removeEventListener('change', onChange);
      window.clearTimeout(timer);
    };
  }, [enabled]);
}
