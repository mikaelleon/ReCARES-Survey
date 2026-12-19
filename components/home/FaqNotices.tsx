'use client';

import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Notice } from '@/components/ui/Notice';
import { skipLandingMotion } from '@/lib/ui/useTear';
import { useSurveyTear } from '@/lib/ui/useSurveyTear';
import { FAQ, type FaqItem } from '@/survey/content';

const isPhone = () => window.matchMedia('(max-width: 699px)').matches;

/**
 * The FAQ notice. Wide: the questions on the left, the answer beside them, so nothing
 * changes height and nothing needs scrolling. Narrow: the list, then one answer at a time
 * with a plain "All questions" way back.
 */
export function FaqNotice() {
  const [open, setOpen] = useState<number | null>(null);
  const shown = open ?? 0;
  const questionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const backRef = useRef<HTMLButtonElement>(null);
  const lastOpen = useRef<number | null>(null);

  /* On a narrow screen the list and the answer swap: move focus with them. */
  useEffect(() => {
    if (open !== null) {
      lastOpen.current = open;
      const back = backRef.current;
      if (back && back.offsetParent !== null) {
        back.focus({ preventScroll: true });
        /* On a phone the page scrolls: keep the top of the notice in view, so the answer
           is not left above or below the screen when the list shrinks to one answer. */
        const notice = back.closest<HTMLElement>('.stage__cell');
        const top = notice?.getBoundingClientRect().top ?? 0;
        if (top < 56 || top > window.innerHeight * 0.5) {
          window.scrollBy({ top: top - 56, behavior: skipLandingMotion() ? 'auto' : 'smooth' });
        }
      }
    } else if (lastOpen.current !== null) {
      questionRefs.current[lastOpen.current]?.focus();
    }
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target: Record<string, number> = {
      ArrowDown: Math.min(FAQ.length - 1, index + 1),
      ArrowUp: Math.max(0, index - 1),
      Home: 0,
      End: FAQ.length - 1,
    };
    if (e.key in target) {
      e.preventDefault();
      questionRefs.current[target[e.key]]?.focus();
    }
  };

  return (
    <Notice>
      <h2 id="faq-heading" className="notice__title">
        Frequently asked questions
      </h2>
      <div className="faq" data-view={open === null ? 'list' : 'detail'}>
        <ul className="faq__list">
          {FAQ.map((item, index) => (
            <li key={item.question}>
              <button
                ref={(el) => {
                  questionRefs.current[index] = el;
                }}
                type="button"
                className="faq__q"
                aria-current={shown === index}
                aria-controls="faq-detail"
                aria-expanded={open === index}
                onClick={() => setOpen(open === index && isPhone() ? null : index)}
                onKeyDown={(e) => onKeyDown(e, index)}
              >
                <span>{item.question}</span>
                <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
              </button>
              {open === index ? (
                <div className="faq__inline">
                  <Answer item={item} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>

        <div id="faq-detail" className="faq__detail" aria-live="polite">
          <button ref={backRef} type="button" className="faq__back" onClick={() => setOpen(null)}>
            <ChevronLeft size={18} strokeWidth={2.4} aria-hidden="true" />
            All questions
          </button>
          <div key={shown}>
            <h3>{FAQ[shown].question}</h3>
            <Answer item={FAQ[shown]} />
          </div>
        </div>
      </div>
    </Notice>
  );
}

function Answer({ item }: { item: FaqItem }) {
  return (
    <>
      <p>{item.answer}</p>
      {item.bullets ? (
        <ul className="faq__bullets">
          {item.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      ) : null}
      {item.note ? <p>{item.note}</p> : null}
    </>
  );
}

/** The survey facts, and a second way in: the same stub, the same tear. */
export function FactsNotice() {
  const { survey, label, tear, onStubClick, tearMs } = useSurveyTear();

  return (
    <Notice
      tear={tear}
      style={{ '--tear-ms': `${tearMs}ms` } as CSSProperties}
      stub={
        <Link href="/survey" className="notice__stub" data-survey={survey} onClick={onStubClick}>
          <span>{label}</span>
          {survey === 'open' ? <ArrowRight size={22} strokeWidth={2.4} aria-hidden="true" /> : null}
        </Link>
      }
    >
      <Fact title="Estimated time" body="The survey takes about 15 to 20 minutes to complete." />
      <Fact
        title="Voluntary"
        body="Taking part is voluntary. Questions marked with a red asterisk need an answer to continue, some offer “Prefer not to say”, and you may stop at any time before submitting. Some sections only appear if they apply to you."
      />
      <Fact title="Confidential" body="Your answers are never shared with your name attached." />
    </Notice>
  );
}

function Fact({ title, body }: { title: string; body: string }) {
  return (
    <div className="fact">
      <p className="fact__title">{title}</p>
      <p className="fact__body">{body}</p>
    </div>
  );
}
