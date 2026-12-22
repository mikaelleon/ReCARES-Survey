/** Homepage FAQ. Survey instrument copy lives in the v2 screen components. */

export const ADVISER = 'Russel G. Reyes';

/** Contact details show in the FAQ only when filled in. */
export const PROPONENTS: { name: string; email?: string; phone?: string }[] = [
  { name: 'Kimberly Claire A. Aliwate' },
  { name: 'Brent Justine V. Castillo' },
  { name: 'Nib Hoxan S. Lat' },
];

export interface FaqItem {
  /** Heading the question sits under. Items with the same group are listed together. */
  group: string;
  question: string;
  answer: string;
  /** Printed under the answer as bullets. */
  bullets?: string[];
}

/*
 * Plain language, two to three sentences per answer, answer first. Questions follow the
 * order a resident meets them. The full privacy notice is shown before the survey starts,
 * so the privacy answers stay short.
 */
export const FAQ: FaqItem[] = [
  {
    group: 'The study',
    question: 'What is this survey for?',
    answer:
      'It asks residents what help they need from the Homeowners Association (HOA). Your answers help us decide which features to build first. This is only a survey, so it does not send a report to the HOA office.',
  },
  {
    group: 'The study',
    question: 'Who is running it?',
    answer:
      'Fourth-year Information Technology students at the University of Batangas, Lipa Campus, run this survey for their capstone project. We hope to work with the Camella Homes Tibig HOA, but there is no official partnership yet.',
    bullets: [
      ...PROPONENTS.map((p) => `${p.name}, proponent`),
      `${ADVISER}, capstone adviser`,
    ],
  },
  {
    group: 'Taking part',
    question: 'Who can answer?',
    answer:
      'You can answer if you are at least 18 years old and live in Camella Homes Tibig. Homeowners and renters are both welcome.',
  },
  {
    group: 'Taking part',
    question: 'Do I have to answer everything?',
    answer:
      'No, taking part is your choice, and you can stop any time before you submit. To move forward, you need to answer questions marked with a red asterisk (*). Some of them let you choose “Prefer not to say”.',
  },
  {
    group: 'Taking part',
    question: 'Why are my questions different from my neighbor’s?',
    answer:
      'Some questions depend on your earlier answers. For example, homeowners and renters see different parts. This way, you only answer what applies to you.',
  },
  {
    group: 'Your privacy',
    question: 'Are my answers private?',
    answer:
      'The survey does not ask for your name, and we report only combined results. You can read the full privacy notice before you start.',
  },
  {
    group: 'Your privacy',
    question: 'Will my answers affect how the HOA treats me?',
    answer:
      'No. The HOA will not see your individual answers, so please answer honestly.',
  },
  {
    group: 'After you submit',
    question: 'What happens to my answers?',
    answer:
      'We combine them with other residents’ answers in a report for our adviser. If the results show that the system would help, we plan to present the report to the HOA.',
  },
  {
    group: 'After you submit',
    question: 'Who can I ask for help?',
    answer:
      'Send us a message using the form in the Contact section. A member of our team will reply to the email you give.',
  },
];
