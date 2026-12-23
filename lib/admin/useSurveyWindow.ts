'use client';

import { useEffect, useState } from 'react';
import { getSurveyConfig, subscribeSurveyConfig } from '@/lib/firebase/surveyConfig';
import {
  DEFAULT_SURVEY_CONFIG,
  effectiveSurveyStatus,
  residentSurveyMessage,
  surveyAcceptsResponses,
  type SurveyConfig,
} from '@/survey/instrument';

/** `config.status` is the effective status (schedule applied). Live on admin screens. */
export function useSurveyWindow() {
  const [config, setConfig] = useState<SurveyConfig>(DEFAULT_SURVEY_CONFIG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (/^\/admin(\/|$)/.test(window.location.pathname)) {
      let saved: SurveyConfig | null = null;
      const publish = () => {
        if (saved) setConfig({ ...saved, status: effectiveSurveyStatus(saved) });
      };
      const unsubscribe = subscribeSurveyConfig(
        (live) => {
          saved = live.config;
          publish();
          setReady(true);
        },
        () => setReady(true),
      );
      // A scheduled opening or closing changes the status without any write.
      const timer = window.setInterval(publish, 15_000);
      return () => {
        unsubscribe();
        window.clearInterval(timer);
      };
    }

    void getSurveyConfig()
      .then((next) => {
        if (!cancelled) setConfig(next);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    config,
    ready,
    acceptsResponses: surveyAcceptsResponses(config.status),
    message: residentSurveyMessage(config),
  };
}
