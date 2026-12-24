'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import '@/styles/notice.css';
import { Notice, NoticeRule } from '@/components/ui/Notice';
import { RichText } from '@/components/survey/RichText';
import { GoalIcon } from '@/components/home/GoalIcon';
import {
  SurveyLanguageProvider,
  SurveyLanguageToggle,
  useT,
} from '@/components/survey/SurveyLanguage';
import { COPY } from '@/survey/copy';
import { useQueryParam } from '@/lib/navigation/useQueryParam';

const NEXT_LINES = [COPY.next1Title, COPY.next2Title] as const;

export default function ThankYouPage() {
  return (
    <SurveyLanguageProvider>
      <ThankYou />
    </SurveyLanguageProvider>
  );
}

function ThankYou() {
  const t = useT();
  const interview = useQueryParam('interview');
  const interviewSent = interview === 'sent';
  const [copied, setCopied] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [surveyUrl, setSurveyUrl] = useState('');

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    setSurveyUrl(`${window.location.origin}/survey/`);
  }, []);

  const linkRef = useRef<HTMLInputElement>(null);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(surveyUrl);
    } catch {
      // Clipboard can be blocked: select the visible link and copy that.
      linkRef.current?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="survey-flow ty-page sx-flow">
      <div className="survey-toolbar ty-toolbar">
        <span />
        <SurveyLanguageToggle />
      </div>

      <div className="survey-body">
        <Notice tied={false} className="ty-sheet" aria-labelledby="ty-title">
          <NoticeRule />
          <div className="ty-head">
            <div className="ty-head__text">
              <h1 id="ty-title" className="ty-title" ref={titleRef} tabIndex={-1}>
                {t(COPY.thanksTitle)}
              </h1>
              <p className="ty-lead">
                <RichText text={t(COPY.thanksLead)} />
              </p>
            </div>
            <div className="ty-mark">
              <GoalIcon goal={3} />
            </div>
          </div>
          {interviewSent ? (
            <p className="ty-notice" role="status">
              <Check size={18} strokeWidth={2.6} aria-hidden="true" />
              <span>
                <RichText text={t(COPY.thanksInterview)} />
              </span>
            </p>
          ) : null}

          <section className="ty-section" aria-labelledby="ty-next">
            <h2 id="ty-next" className="ty-heading">
              {t(COPY.nextTitle)}
            </h2>
            <ul className="ty-next">
              {NEXT_LINES.map((line) => (
                <li key={line}>
                  <Check size={18} strokeWidth={2.6} aria-hidden="true" />
                  <span>{t(line)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="ty-section" aria-labelledby="ty-good">
            <h2 id="ty-good" className="ty-heading">
              {t(COPY.goodTitle)}
            </h2>
            <ul className="ty-list">
              <li>
                <RichText text={t(COPY.good2)} />
              </li>
              <li>
                {t('Questions about the study? Use the')} <Link href="/#contact">{t('inquiry form')}</Link>.
              </li>
            </ul>
          </section>

          <section className="ty-section" aria-labelledby="ty-share">
            <h2 id="ty-share" className="ty-heading">
              {t(COPY.shareTitle)}
            </h2>
            <p className="ty-body">
              <RichText text={t(COPY.shareBody)} />
            </p>
            <label className="ty-link__label" htmlFor="ty-link">
              {t(COPY.linkLabel)}
            </label>
            <div className="ty-link">
              <input
                id="ty-link"
                ref={linkRef}
                className="ty-link__box"
                type="text"
                readOnly
                value={surveyUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
              <button type="button" className="ty-copy" data-copied={copied || undefined} onClick={copyLink}>
                {copied ? <Check size={16} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={16} strokeWidth={2.2} aria-hidden="true" />}
                <span role="status" aria-live="polite">{copied ? t(COPY.linkCopied) : t(COPY.copyLink)}</span>
              </button>
            </div>
          </section>

          <div className="ty-actions">
            <Link href="/" className="sf-btn sf-btn--primary">
              {t(COPY.backHome)}
            </Link>
          </div>
        </Notice>
      </div>
    </div>
  );
}
