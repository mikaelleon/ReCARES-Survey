'use client';

import { useEffect } from 'react';

/** Last-resort screen for the resident survey: saved answers stay on the device, so trying again is safe. */
export default function SurveyError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: '48px 20px', textAlign: 'center' }}>
      <h1 style={{ fontSize: '1.5rem', marginBottom: 12 }}>Something went wrong</h1>
      <p style={{ marginBottom: 24 }}>
        Your answers so far are saved on this device. Tap Try again to pick up where you stopped.
      </p>
      <button
        type="button"
        onClick={reset}
        style={{ padding: '12px 24px', fontSize: '1rem', borderRadius: 8, border: '1px solid currentColor', cursor: 'pointer' }}
      >
        Try again
      </button>
    </main>
  );
}
