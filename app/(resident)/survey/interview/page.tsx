'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { SurveyLanguageProvider, SurveyLanguageToggle } from '@/components/survey/SurveyLanguage';
import { InterviewInvitationForm } from '@/components/survey/InterviewInvitationForm';

/** Standalone fallback. Primary path is embedded on Open problem discovery when IV1 = Yes. */
export default function InterviewPage() {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="survey-flow iv-page-wrap sx-flow"
    >
      <SurveyLanguageProvider>
        <div className="iv-page-bar">
          <h1 className="survey-title iv-page-title" ref={headingRef} tabIndex={-1}>
            Interview invitation
          </h1>
          <SurveyLanguageToggle />
        </div>
        <InterviewInvitationForm
          onSent={() => router.push('/survey/thank-you?interview=sent')}
          onSkip={() => router.push('/survey/thank-you')}
        />
      </SurveyLanguageProvider>
    </div>
  );
}
