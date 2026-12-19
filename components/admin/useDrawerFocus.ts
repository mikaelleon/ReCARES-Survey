import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Focus management for a side drawer: focus moves into the panel when it opens, Tab and
 * Shift+Tab stay inside it, and focus returns to whatever opened it when it closes.
 * Pass `onClose` to also get Escape-to-close and a body scroll lock (drawers that already
 * do both themselves omit it). Escape is ignored while a confirm modal sits on top.
 */
export function useDrawerFocus(
  active: boolean,
  panel: HTMLElement | null,
  onClose?: () => void,
): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const managesClose = Boolean(onClose);

  useEffect(() => {
    if (!active || !panel) return;
    const opener = document.activeElement as HTMLElement | null;
    const items = () => Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    // The close button is first in the header; on a phone it is the safest landing spot.
    items()[0]?.focus({ preventScroll: true });

    const previousOverflow = document.body.style.overflow;
    if (managesClose) document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (managesClose && !event.defaultPrevented && !document.querySelector('.ui-modal__panel')) {
          closeRef.current?.();
        }
        return;
      }
      if (event.key !== 'Tab') return;
      const list = items();
      if (list.length === 0) return;
      const first = list[0]!;
      const last = list[list.length - 1]!;
      const current = document.activeElement;
      if (document.querySelector('.ui-modal__panel')) return;
      if (event.shiftKey && (current === first || !panel.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !panel.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (managesClose) document.body.style.overflow = previousOverflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [active, panel, managesClose]);
}
