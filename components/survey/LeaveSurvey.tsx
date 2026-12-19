'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, X } from 'lucide-react';
import { useT } from '@/components/survey/SurveyLanguage';
import { clearDraft } from '@/survey/draft';

/**
 * "Leave the survey" control (icon-only X in the top bar).
 * - No progress to lose (welcome, consent, thank-you screens): goes straight home.
 * - Mid-survey: asks first, explains that progress is kept on this device, and
 *   offers to erase it for shared devices.
 * The dialog is a native modal: focus is trapped inside and Escape closes it.
 */
export function LeaveSurvey({ hasProgress }: { hasProgress: boolean }) {
  const t = useT();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [open, setOpen] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) setConfirmErase(false);
  }, [open]);

  const leave = (erase: boolean) => {
    if (erase) clearDraft();
    setOpen(false);
    router.push('/');
  };

  return (
    <div className="sx-leave-slot">
      <button
        type="button"
        className="sx-iconbtn sx-leave"
        aria-label={t('Leave the survey')}
        title={t('Leave the survey')}
        aria-haspopup={hasProgress ? 'dialog' : undefined}
        onClick={() => (hasProgress ? setOpen(true) : router.push('/'))}
      >
        <X size={22} strokeWidth={2.2} aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        className="survey-dialog sx-dialog"
        aria-labelledby="leave-title"
        aria-describedby="leave-desc"
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div className="survey-dialog__body">
          <button
            type="button"
            className="sx-iconbtn survey-dialog__close"
            aria-label={t('Close')}
            onClick={() => setOpen(false)}
          >
            <X size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <h2 id="leave-title" className="survey-dialog__title">
            {confirmErase ? t('Erase your answers?') : t('Leave the survey?')}
          </h2>
          <p id="leave-desc" className="survey-dialog__text">
            {confirmErase
              ? t('This deletes everything you have answered on this device. It cannot be undone.')
              : t('Your answers so far are saved on this device. You can come back later and resume where you stopped. Nothing is sent until you submit.')}
          </p>
          {confirmErase ? (
            <div className="survey-dialog__actions">
              <button type="button" className="sx-btn sx-btn--primary" autoFocus onClick={() => setConfirmErase(false)}>
                {t('Go back')}
              </button>
              <button type="button" className="sx-btn sx-btn--danger" onClick={() => leave(true)}>
                <Trash2 size={16} strokeWidth={2.2} aria-hidden="true" />
                {t('Erase and leave')}
              </button>
            </div>
          ) : (
            <div className="survey-dialog__actions">
              <button type="button" className="sx-btn sx-btn--primary" autoFocus onClick={() => setOpen(false)}>
                {t('Stay and keep answering')}
              </button>
              <button type="button" className="sx-btn sx-btn--secondary" onClick={() => leave(false)}>
                {t('Leave and keep my progress')}
              </button>
              <div className="survey-dialog__divider" role="separator" />
              <button type="button" className="sx-btn sx-btn--quiet-danger" onClick={() => setConfirmErase(true)}>
                <Trash2 size={16} strokeWidth={2.2} aria-hidden="true" />
                {t('Leave and erase my answers from this device')}
              </button>
              <p className="survey-dialog__note">{t('Use this on a shared or public device.')}</p>
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
