'use client';

import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

export const SIDEBAR_WIDTH = { rail: 76, min: 200, max: 360, fallback: 272 };

/** Dragging narrower than this drops to the icon rail; dragging the rail past it opens the sidebar. */
const SNAP_AT = 140;
const KEY_STEP = 16;
const STORAGE_KEY = 'recares-admin-sidebar-width';

export function clampSidebarWidth(width: number): number {
  return Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, width)));
}

export function readSidebarWidth(): number {
  try {
    const saved = Number.parseInt(localStorage.getItem(STORAGE_KEY) ?? '', 10);
    return Number.isFinite(saved) ? clampSidebarWidth(saved) : SIDEBAR_WIDTH.fallback;
  } catch {
    return SIDEBAR_WIDTH.fallback;
  }
}

export function saveSidebarWidth(width: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(width));
  } catch {
    /* ignore */
  }
}

/** The sidebar's draggable right edge (desktop only; hidden on the phone drawer). */
export function SidebarResizer({
  width,
  collapsed,
  onWidthChange,
  onCollapsedChange,
}: {
  width: number;
  collapsed: boolean;
  onWidthChange: (width: number) => void;
  onCollapsedChange: (collapsed: boolean) => void;
}) {
  const drag = useRef<{ startX: number; width: number; collapsed: boolean; moved: boolean } | null>(
    null,
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.closest('.admin-app')?.setAttribute('data-sidebar-resizing', '');
    drag.current = { startX: event.clientX, width, collapsed, moved: false };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    if (!state.moved && Math.abs(event.clientX - state.startX) < 3) return;
    state.moved = true;

    const nextCollapsed = event.clientX < SNAP_AT;
    if (nextCollapsed !== state.collapsed) {
      state.collapsed = nextCollapsed;
      onCollapsedChange(nextCollapsed);
    }
    if (nextCollapsed) return;

    // Written straight to the DOM while dragging, so the page is not re-rendered on every move.
    state.width = clampSidebarWidth(event.clientX);
    const app = event.currentTarget.closest<HTMLElement>('.admin-app');
    app?.style.setProperty('--admin-sidebar-user-width', `${state.width}px`);
    event.currentTarget.setAttribute('aria-valuenow', String(state.width));
  };

  const onDragEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    drag.current = null;
    const app = event.currentTarget.closest<HTMLElement>('.admin-app');
    app?.removeAttribute('data-sidebar-resizing');
    if (!state.moved) return;
    if (state.collapsed) {
      // Snapping to the rail keeps the width from before the drag for the next expand.
      app?.style.setProperty('--admin-sidebar-user-width', `${width}px`);
    } else {
      onWidthChange(state.width);
    }
  };

  const expandTo = (next: number) => {
    onWidthChange(clampSidebarWidth(next));
    if (collapsed) onCollapsedChange(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      if (collapsed) return event.preventDefault();
      if (width <= SIDEBAR_WIDTH.min) onCollapsedChange(true);
      else expandTo(width - KEY_STEP);
    } else if (event.key === 'ArrowRight') {
      expandTo(collapsed ? SIDEBAR_WIDTH.min : width + KEY_STEP);
    } else if (event.key === 'Home') {
      expandTo(SIDEBAR_WIDTH.min);
    } else if (event.key === 'End') {
      expandTo(SIDEBAR_WIDTH.max);
    } else if (event.key === 'Enter') {
      onCollapsedChange(!collapsed);
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <div
      className="admin-sidebar__resizer"
      role="separator"
      tabIndex={0}
      aria-label="Resize sidebar"
      aria-orientation="vertical"
      aria-controls="admin-sidebar-panel"
      aria-valuenow={collapsed ? SIDEBAR_WIDTH.rail : width}
      aria-valuemin={collapsed ? SIDEBAR_WIDTH.rail : SIDEBAR_WIDTH.min}
      aria-valuemax={SIDEBAR_WIDTH.max}
      aria-valuetext={collapsed ? 'Collapsed' : undefined}
      title="Drag to resize. Double-click to reset."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onDragEnd}
      onPointerCancel={onDragEnd}
      onLostPointerCapture={onDragEnd}
      onDoubleClick={() => expandTo(SIDEBAR_WIDTH.fallback)}
      onKeyDown={onKeyDown}
    />
  );
}
