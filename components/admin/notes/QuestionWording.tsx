'use client';

import { linkedQuestion } from '@/lib/firebase/findingNotes';

/** The wording behind a linked question, per survey version. */
export function QuestionWording({ questionId }: { questionId: string }) {
  const question = linkedQuestion(questionId);
  if (!question || (question.wording.length === 0 && question.notAsked.length === 0)) return null;
  return (
    <ul className="finding-wording">
      {question.wording.map((w) => (
        <li key={`${w.code}-${w.text}`}>
          <span className="finding-wording__ref">
            {w.versions.join(', ')} · {w.code}
          </span>{' '}
          {w.text}
        </li>
      ))}
      {question.notAsked.length > 0 ? (
        <li className="finding-wording__ref">Not asked in {question.notAsked.join(', ')}</li>
      ) : null}
    </ul>
  );
}
