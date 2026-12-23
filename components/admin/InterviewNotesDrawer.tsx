'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AdminOverlayPortal } from '@/components/admin/AdminOverlayPortal';
import { useDrawerFocus } from '@/components/admin/useDrawerFocus';
import { Button, IconButton, Textarea } from '@/components/admin/ui';
import { X } from 'lucide-react';
import type { InterviewInviteRow } from '@/lib/firebase/interviewManage';

function formatWhen(iso: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/**
 * Contact history for one interview opt-in — never joined to survey answers.
 */
export function InterviewNotesDrawer({
  row,
  busy,
  error,
  status,
  canEdit,
  onClose,
  onAddNote,
}: {
  row: InterviewInviteRow | null;
  busy: boolean;
  /** Shown inside the drawer, since the page's own messages sit behind the backdrop. */
  error: string | null;
  status: string | null;
  canEdit: boolean;
  onClose: () => void;
  /** Resolves false when nothing was written, so the draft is kept. */
  onAddNote: (text: string) => Promise<boolean>;
}) {
  const [text, setText] = useState('');
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  // Also handles Escape and the page scroll lock.
  useDrawerFocus(Boolean(row), panel, onClose);

  useEffect(() => {
    setText('');
  }, [row?.id]);

  if (!row) return null;

  const notes = [...(row.notes ?? [])].sort((a, b) => b.at.localeCompare(a.at));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim() || busy) return;
    const sent = text;
    void onAddNote(sent.trim()).then((ok) => {
      if (ok) setText((current) => (current === sent ? '' : current));
    });
  };

  return (
    <AdminOverlayPortal>
      <div className="admin-drawer-root" role="presentation">
        <button type="button" className="admin-drawer__backdrop" aria-label="Close notes" onClick={onClose} />
        <aside ref={setPanel} className="admin-drawer" role="dialog" aria-modal="true" aria-labelledby="interview-notes-title">
          <header className="admin-drawer__head">
            <div>
              <h2 id="interview-notes-title" className="admin-drawer__title">
                Contact notes
              </h2>
              <p className="admin-drawer__sub">{row.email}</p>
              {row.preferredName ? <p className="admin-drawer__sub">Name: {row.preferredName}</p> : null}
              {row.addressAs ? <p className="admin-drawer__sub">Address as: {row.addressAs}</p> : null}
            </div>
            <IconButton label="Close notes" icon={<X size={18} />} onClick={onClose} />
          </header>
          <div className="admin-drawer__body">
            <p className="admin-drawer__hint">
              These notes are for the research team only. They are not linked to the anonymous survey
              answers.
            </p>
            {canEdit ? (
              <form className="inquiry-note-form" onSubmit={handleSubmit}>
                <Textarea
                  id={`interview-note-${row.id}`}
                  name="note"
                  label="Add a note"
                  value={text}
                  rows={4}
                  onChange={(e) => setText(e.target.value)}
                />
                <Button type="submit" loading={busy} disabled={!text.trim()}>
                  Save note
                </Button>
              </form>
            ) : null}
            {error ? (
              <p className="na-error" role="alert">
                {error}
              </p>
            ) : null}
            {status ? (
              <p className="admin-drawer__hint" role="status">
                {status}
              </p>
            ) : null}
            {notes.length === 0 ? (
              <p className="admin-drawer__hint">No notes yet.</p>
            ) : (
              <ol className="interview-notes-list">
                {notes.map((n) => (
                  <li key={n.id}>
                    <p className="interview-notes-list__meta">
                      {n.byName} · {formatWhen(n.at)}
                    </p>
                    <p className="interview-notes-list__text">{n.text}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </AdminOverlayPortal>
  );
}
