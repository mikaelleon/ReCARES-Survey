/** Homepage FAQ. Survey instrument copy lives in the v2 screen components. */

export const ADVISER = 'Russel G. Reyes';

/** Contact details show in the FAQ only when filled in. */
export const PROPONENTS: { name: string; email?: string; phone?: string }[] = [
  { name: 'Kimberly Claire A. Aliwate' },
  { name: 'Brent Justine V. Castillo' },
  { name: 'Nib Hoxan S. Lat' },
];

export interface FaqItem {
  question: string;
  answer: string;
  /** Printed under the answer as bullets. */
  bullets?: string[];
  /** Printed after the bullets. */
  note?: string;
}

export const FAQ: FaqItem[] = [
  {
    question: 'Who is running this survey?',
    answer:
      "This survey is part of a capstone research project by fourth-year Information Technology students at the University of Batangas, Lipa Campus. We're exploring a possible collaboration with the Camella Homes Tibig Homeowners Association, and this survey is one of the ways we're finding out whether residents here would actually benefit from a system like this.",
    bullets: [
      ...PROPONENTS.map((p) => `${p.name}, proponent`),
      `${ADVISER}, capstone adviser`,
    ],
  },
  {
    question: 'Do I have to answer every question?',
    answer:
      'Taking part is voluntary. Questions marked with a red asterisk need an answer before you can continue, and some offer “Prefer not to say”. You can stop at any time before you submit, and no response is sent until you submit.',
  },
  {
    question: "Why did I see a question that my neighbor didn't?",
    answer:
      'Some later questions depend on your answers. Resident type decides a homeowner or tenant section. A few other questions appear only when an earlier answer says they apply.',
  },
  {
    question: 'Will my answers be kept private?',
    answer:
      'Yes. We never ask for your name, and responses are reported together rather than individually. Nothing you write is shown to the HOA with a household attached to it.',
  },
  {
    question: 'How long will this take?',
    answer:
      'About 15 to 20 minutes. You can leave and come back on the same device to resume where you stopped.',
  },
  {
    question: 'What happens after I submit the survey?',
    answer:
      "Your answers are combined with everyone else's and compiled into a report for our academic adviser. If the results show this kind of system would genuinely help the community, we plan to bring that report to the Homeowners Association as part of proposing it formally.",
  },
  {
    question: 'Will answering honestly affect my standing with the HOA in any way?',
    answer:
      'No. The HOA does not receive individual responses. Only combined results appear in our report, and honest answers are the only thing that makes that report worth reading.',
  },
  {
    question: "Is this the actual reporting system I'll use later?",
    answer:
      'No. This is only the needs assessment survey. Nothing you submit here reaches the HOA office as a report.',
  },
  {
    question: 'Who can I contact if I have questions or concerns about the survey?',
    answer:
      'You can reach any of the proponents:',
    bullets: PROPONENTS.map((p) => [p.name, p.email, p.phone].filter(Boolean).join(' · ')),
    note: 'We highly suggest using the inquiry form on this page, so that we see your question or concern right away.',
  },
];
