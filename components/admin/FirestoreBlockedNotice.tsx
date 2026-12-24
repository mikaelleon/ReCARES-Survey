'use client';

export function FirestoreBlockedNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      style={{
        margin: '0 0 16px',
        padding: '12px 16px',
        borderRadius: 12,
        background: 'color-mix(in srgb, var(--pal-amber) 18%, transparent)',
        border: '1px solid color-mix(in srgb, var(--pal-amber) 55%, transparent)',
        color: 'var(--text-body)',
        fontSize: 14,
        lineHeight: 1.5,
      }}
    >
      <strong style={{ display: 'block', marginBottom: 6 }}>Firestore blocked by the browser</strong>
      <span>{message}</span>
      <span style={{ display: 'block', marginTop: 8 }}>
        In Brave: click the lion Shields icon → set Shields to Down for this site,
        then refresh. Other blockers: allow <code>firestore.googleapis.com</code>.
      </span>
    </div>
  );
}
