import { ACCESS_NEED, DEFAULT_INSTRUMENT } from '@/survey/defaultInstrument';
import { QUESTION_OBJECTIVES } from '@/survey/objectives';
import { REWORDS_V2 } from '@/survey/rewordsV2';
import { gateByTransaction, TRANSACTION_GATED_STEPS } from '@/survey/gating';
import { O1_V2_EXTRA_CATEGORIES } from '@/survey/o1';
import {
  conditionRefs,
  sortQuestionsByStep,
  type Condition,
  type Instrument,
  type OptionDef,
  type QuestionDef,
  type StepDef,
} from '@/survey/model';

/**
 * Working draft of instrument v2. It is built from the bundled v1, so every v1 question,
 * code and wording is carried over unchanged unless noted below. The Survey builder lists
 * it as a draft; saving it there writes surveyInstruments/v2. It is never published from here.
 *
 * English only. Tagalog strings are added after the wording is approved.
 *
 * New section prefixes (the older plan codes collided with live ones):
 *   CC community concerns, HR house rules awareness, TO tenant orientation,
 *   OM owner mirror (owners who rent out), CH HOA communication channels.
 *
 * Every question that can be hidden carries skipCode "not_shown". Questions carried over from
 * v1 that had no skip code (AC1, AC1_other, P5, H1 to H4, T1 to T4) gain one in v2, and H3 loses
 * its skipCodeWhen, so tenants who never see H3 are stored as "not_shown" like every other skip.
 */

// ---- conditions ------------------------------------------------------------------------

const HOMEOWNER: Condition = { op: 'in', q: 'A1', value: [1, 2, 3, 4] };
const TENANT: Condition = { op: 'in', q: 'A1', value: [5, 6] };
const HAS_DEVICE: Condition = { op: 'notIncludes', q: 'B1', value: 'none' };
const HAS_P1: Condition = { op: 'notIncludes', q: 'P1', value: 'none_of_these' };
/** Owner (homeowner types 1 to 3) whose unit is currently rented out. Gate for the owner-mirror items. */
const RENTS_OUT: Condition = {
  op: 'and',
  args: [
    { op: 'in', q: 'A1', value: [1, 2, 3] },
    { op: 'eq', q: 'A13', value: 'yes' },
  ],
};
const CONCERN_PICKED: Condition = { op: 'answered', q: 'CC2b' };
const CONCERN_REPORTED: Condition = { op: 'and', args: [CONCERN_PICKED, { op: 'eq', q: 'CC4', value: 'yes' }] };
const CONCERN_NOT_REPORTED: Condition = { op: 'and', args: [CONCERN_PICKED, { op: 'eq', q: 'CC4', value: 'no' }] };
/** Household had construction, renovation, or repair work done (A5). Gate for the construction chain (CN). */
const A5_YES: Condition = { op: 'eq', q: 'A5', value: 'yes' };
/** Household used or requested at least one amenity (AM1). Gate for the amenity follow-ups. */
const AM_USED: Condition = {
  op: 'and',
  args: [
    { op: 'notIncludes', q: 'AM1', value: 'none' },
    { op: 'notIncludes', q: 'AM1', value: 'did_not_know' },
  ],
};
const CL_EXPOSED: Condition = { op: 'in', q: 'CL2', value: ['often', 'sometimes'] };
const USED_FORMS: Condition = { op: 'neq', q: 'DF1', value: 'not_used' };
const AV_OPEN: Condition = { op: 'in', q: 'AV1', value: [3, 4, 5] };
const DA_ANY: Condition = { op: 'notIncludes', q: 'DA1', value: 'no_one' };
/** Likely or Very likely on a likelihood item, or Agree or Strongly agree on an agreement item. */
const LIKELY = (code: string): Condition => ({ op: 'in', q: code, value: [4, 5] });

// ---- helpers ---------------------------------------------------------------------------

const NS = 'not_shown' as const;

const opts = (...pairs: Array<[string, string]>): OptionDef[] =>
  pairs.map(([id, label]) => ({ id, label }));

type Extra = Partial<QuestionDef>;

const likert = (
  code: string,
  stepId: string,
  text: string,
  extra: Extra = {},
  scale: 'agreement' | 'likelihood' = 'agreement',
): QuestionDef => ({
  code,
  stepId,
  type: 'likert',
  text,
  scale,
  ...(extra.showWhen && extra.skipCode === undefined ? { skipCode: NS } : {}),
  ...extra,
});

const single = (code: string, stepId: string, text: string, options: OptionDef[], extra: Extra = {}): QuestionDef => ({
  code,
  stepId,
  type: 'single',
  text,
  options,
  ...(extra.showWhen && extra.skipCode === undefined ? { skipCode: NS } : {}),
  ...extra,
});

const multi = (code: string, stepId: string, text: string, options: OptionDef[], extra: Extra = {}): QuestionDef => ({
  code,
  stepId,
  type: 'multi',
  text,
  options,
  ...(extra.showWhen && extra.skipCode === undefined ? { skipCode: NS } : {}),
  ...extra,
});

const FREE_TEXT_HINT = [{ text: 'Please do not write names or addresses.' }];

// ---- ranges reused by the length-of-stay and tenancy questions -------------------------------

const STAY_RANGES = (): OptionDef[] =>
  opts(
    ['under_1', 'Under 1 year'],
    ['1_to_under_3', '1 to under 3 years'],
    ['3_to_under_5', '3 to under 5 years'],
    ['5_to_under_10', '5 to under 10 years'],
    ['10_to_under_15', '10 to under 15 years'],
    ['15_plus', '15 years or more'],
    ['prefer_not_to_say', 'Prefer not to say'],
  );

// ---- identical wording for owners who rent out (OM) and tenants (TO) ---------------------------

export const MIRROR_STATEMENTS: readonly string[] = [
  'The owner and the tenant of a unit can reach each other quickly when something needs to be fixed or signed.',
  'Tenants are told the subdivision rules before or when they move in.',
  'Getting HOA forms, permits, or passes for a rented unit takes a reasonable number of steps.',
  "The owner's signature or documents for HOA forms can be obtained without long delays.",
  'The right person, owner or tenant, is the one who receives the notice when a rule is broken in a rented unit.',
  'Tenants are treated the same as owners by neighbors.',
  'Tenants are treated the same as owners by the HOA.',
  'A standard HOA orientation sheet would make it easier for owners to orient their tenants.',
];

// ---- steps -----------------------------------------------------------------------------------

const ANON_NOTE =
  'Your answers are anonymous and reported in numbers only. Describe what happens, not who does it. Do not name people or addresses.';

const newSteps: Record<string, StepDef> = {
  s26: {
    id: 's26',
    title: 'Other problems you face',
    subtitle: 'Tell us about problems in the community, including ones we did not ask about.',
    notes: [{ kind: 'intro', text: 'This part helps us find problems we may have missed. Please do not write names. ' + 'Describe the situation only.' }],
    review: { code: 'O', title: 'Open problem discovery' },
  },
  s14: {
    id: 's14',
    title: 'Community concerns',
    subtitle: 'Tell us about everyday concerns in your neighborhood and what happened when they came up.',
    notes: [{ kind: 'intro', text: ANON_NOTE }],
    review: { code: 'CC', title: 'Community concerns' },
  },
  s15: {
    id: 's15',
    title: 'House rules awareness',
    subtitle: 'How well you know the subdivision rules, and where you learned them.',
    notes: [
      {
        kind: 'intro',
        text: 'These questions are not a test. They help us see where residents need clearer information.',
      },
    ],
    review: { code: 'HR', title: 'House rules awareness' },
  },
  s16: {
    id: 's16',
    title: 'Moving in as a tenant',
    subtitle: 'How you learned about the subdivision rules when you moved in, and how owners and tenants work together.',
    notes: [{ kind: 'intro', text: ANON_NOTE }],
    review: { code: 'TO', title: 'Tenant orientation' },
  },
  s17: {
    id: 's17',
    title: 'Renting out your unit',
    subtitle: 'How you prepare your tenant for life in the subdivision, and how owners and tenants work together.',
    notes: [{ kind: 'intro', text: ANON_NOTE }],
    review: { code: 'OM', title: 'Owner mirror' },
  },
  s18: {
    id: 's18',
    title: 'HOA announcements and channels',
    subtitle: 'How you get news from the HOA, and how well it reaches you.',
    notes: [
      {
        kind: 'intro',
        text: "These questions are about the HOA's Facebook account, its website, and other ways you hear from the HOA.",
      },
    ],
    review: { code: 'CH', title: 'HOA communication channels' },
  },
  s19: {
    id: 's19',
    title: 'Construction permits, worker IDs, and work permits',
    subtitle: 'About the HOA paperwork for the construction, renovation, or repair work at your home.',
    notes: [{ kind: 'intro', text: 'These questions are about the permits, IDs, and inspections for the work done at your home.' }],
    review: { code: 'CN', title: 'Construction permits and worker IDs' },
  },
  s20: {
    id: 's20',
    title: 'Street and event closures',
    subtitle: 'About events and work that block or close a street, and how neighbors are told.',
    notes: [{ kind: 'intro', text: 'Some of these questions are about closures that affect your street, even if you did not ask for them.' }],
    review: { code: 'CL', title: 'Street and event closures' },
  },
  s21: {
    id: 's21',
    title: 'Amenity reservations',
    subtitle: 'About reserving the court, clubhouse, pool, or rental items.',
    review: { code: 'AM', title: 'Amenity reservations' },
  },
  s22: {
    id: 's22',
    title: 'Announcements, events, and notices',
    subtitle: 'How you hear about HOA announcements, events, and assemblies, and what you would want.',
    notes: [{ kind: 'intro', text: 'These questions are about how news and notices reach you.' }],
    review: { code: 'AN', title: 'Announcements, events, and notices' },
  },
  s23: {
    id: 's23',
    title: 'Forms, printing, and signatures',
    subtitle: 'How you get, print, and sign HOA forms today.',
    review: { code: 'DF', title: 'Forms, printing, and signatures' },
  },
  s24: {
    id: 's24',
    title: 'Automatic form check',
    subtitle: 'How you feel about a check that finds missing items before a person reviews your form.',
    notes: [
      {
        kind: 'intro',
        text: 'The check only points out missing or unreadable items. A person at the HOA always makes the final decision.',
      },
    ],
    review: { code: 'AV', title: 'Automatic form check' },
  },
  s25: {
    id: 's25',
    title: 'Updates, representatives, and appointments',
    subtitle: 'How you would want to hear about your requests, who could act for you, and when you could visit the office.',
    review: { code: 'NT', title: 'Status updates' },
  },
};

/** Plain-language feature cards, shown above the feature interest questions (F and FN). */
export const FEATURE_CARDS: ReadonlyArray<[name: string, text: string]> = [
  ['Registering visitors and workers online before they arrive', 'Register visitors and workers online before they arrive and get a temporary pass the guard can check.'],
  ['Tenant and owner forms', "Fill in and submit tenant and owner forms online, with the owner's approval where needed."],
  ['Online registration with a photo of your ID', 'Upload a photo of your valid ID. A person on the HOA Board checks it.'],
  ['Requests with status tracking', 'Send a request and see where it is, from received to done.'],
  ['Complaint with progress', 'File a complaint, get a reference number, and see what action was taken.'],
  ['Permits online', 'Apply for a clearance, renovation permit, or vehicle sticker online.'],
  ['Construction documents and worker permits', 'Upload the required construction documents against a checklist, and apply for worker IDs and work or overtime permits.'],
  ['Amenity reservation', 'See which dates are open for the court, clubhouse, or pool, and send a booking request. The HOA staff confirm it after you pay at the office.'],
  ['Booking and payment confirmation slip', 'After the office records your payment, download or print a slip that confirms the booking. It is not an official receipt.'],
  ['Street closure permits and notices', 'Ask permission for an event that closes the street. Neighbors in the same phase get a notice with a suggested route.'],
  ['Printable copy of your form', 'Download a filled-in PDF of any form you submit. Print it if you need to sign it.'],
  ['A computer check of your form or ID photo before an HOA person reviews it', 'The website checks your form and ID photo for missing items and tells you right away. A person at the HOA still makes the decision.'],
  ['Updates', 'Get text or email updates when your request changes.'],
  ['Letting a representative use the website for you', 'Allow a family member or another person you trust to submit and track requests for you.'],
  ['Booking a time online for steps done at the office', 'Pick a time online for steps you must do at the office.'],
  ['A version of the website that is easier to see and use', 'A version made to be easier to see, read, and use, for example if you have poor eyesight or use a small screen.'],
  ['Announcement board', 'One official place for HOA announcements, sorted by topic, with a "Posted by HOA office" label on every post.'],
  ['Community calendar', 'One calendar for general assemblies, clubhouse events, and approved street closures. You can add an event to your phone calendar.'],
  ['Assembly notice', 'See the date, time, venue, and agenda of a general assembly. Say if you will attend, or name an authorized representative.'],
  ['Amenity availability', 'See which dates are open or taken for each amenity. A taken date shows a reason such as "Reserved" or "HOA event", never a household name.'],
  ['Detour map', 'When a street is closed, see the closed street and a suggested detour on a simple map of the subdivision, with the same directions written out.'],
  ['Notice choices', 'Choose which topics you hear about and whether they reach you by text, email, or the website.'],
  ['Document library', 'Search HOA circulars, rules, and resolutions in one place.'],
];

// ---- new and changed questions ---------------------------------------------------------------

const CONCERNS: Array<[string, string]> = [
  ['noise', 'Noise'],
  ['parking', 'Parking or blocked driveways'],
  ['garbage', 'Garbage or sanitation'],
  ['pets', 'Pets'],
  ['speeding', 'Speeding or traffic'],
  ['construction', 'Construction or renovation'],
  ['home_business', 'Home business activity'],
  ['visitors', 'Visitors or loitering'],
  ['upkeep', 'Property upkeep'],
];

const concernOptionsFrom = (source: string): OptionDef[] => [
  ...CONCERNS.map(([id, label]) => ({ id, label, showWhen: { op: 'includes', q: source, value: id } as Condition })),
  { id: 'other', label: 'Other', showWhen: { op: 'includes', q: source, value: 'other' } as Condition },
];

const AREAS: Array<[string, string]> = [
  ['noise', 'noise'],
  ['parking', 'parking'],
  ['construction', 'construction and renovation'],
  ['visitors_gate', 'visitors and gate entry'],
  ['pets', 'pets'],
];

const LEARN_SOURCES = (): OptionDef[] =>
  opts(
    ['hoa_orientation', 'HOA orientation'],
    ['documents', 'Printed or online documents'],
    ['hoa_website', 'HOA website'],
    ['facebook', 'Facebook'],
    ['neighbors', 'Neighbors'],
    ['guards', 'Guards'],
    ['owner_or_tenant', 'The owner or tenant of my unit'],
    ['never_learned', 'I have not learned them'],
  );

const CHANNELS = (): OptionDef[] =>
  opts(
    ['facebook', 'Facebook'],
    ['website', 'HOA website'],
    ['group_chat', 'Group chat'],
    ['guards', 'Guards'],
    ['neighbors', 'Neighbors'],
    ['hoa_office', 'HOA office'],
    ['none', 'None of these'],
  );

const HEARD_BEFORE_MOVE = { op: 'in', q: 'TO1', value: ['yes_fully', 'yes_partly'] } as Condition;
const NOT_FULLY_ORIENTED = { op: 'in', q: 'TO1', value: ['yes_partly', 'no', 'not_sure'] } as Condition;

const IMPORTANCE_OPTIONS = (): OptionDef[] =>
  opts(
    ['not_important', 'Not important at all'],
    ['slightly', 'Slightly important'],
    ['moderately', 'Moderately important'],
    ['very', 'Very important'],
    ['essential', 'Essential'],
    ['not_understood', 'I do not understand this feature'],
  );

/** The 13 feature groups rated in FN1 to FN13 and offered in FN14. Order matches FN1 to FN13. */
const FEATURE_GROUPS: Array<[string, string]> = [
  ['pre_registration', 'Visitor and worker pre-registration'],
  ['forms', 'Online owner and tenant forms'],
  ['registration', 'Online registration with ID check'],
  ['requests', 'Requests and complaints with status tracking'],
  ['construction', 'Construction permits, worker IDs, and work permits'],
  ['amenities', 'Amenity reservations and availability calendar'],
  ['closures', 'Street closure permits, notices, and detour'],
  ['announcements', 'Announcement board, community calendar, and assembly notices'],
  ['printable', 'Printable copies of forms'],
  ['auto_check', 'Automatic check before a person reviews'],
  ['representative', 'Representative access'],
  ['appointments', 'Appointment slots for office steps'],
  ['accessible', 'Accessible version of the website'],
];

/** Follows A5. Sizes small jobs against major jobs, because the permit chain differs by size. */
const A5B: QuestionDef = multi(
  'A5b',
  's1',
  'What kind of work was it? Select all that apply.',
  opts(
    ['small_repair', 'Small repair'],
    ['renovation', 'Renovation or addition'],
    ['new_construction', 'New construction'],
    ['installation', 'Installation (aircon, electrical, plumbing)'],
    ['other', 'Other'],
  ),
  { showWhen: A5_YES },
);

/**
 * General resident: someone with no HOA transaction experience to report. Either the resident
 * says they have not done any HOA transaction (A11), or a household member (A1 = 4 or 6) says
 * someone else in the household deals with the HOA (A14). General residents skip the
 * experience questions and still answer awareness, interest, and preference questions.
 */
const A14_OTHER_HANDLES: Condition = { op: 'neq', q: 'A14', value: 'someone_else' };
const HANDLES_HOA: Condition = {
  op: 'and',
  args: [{ op: 'neq', q: 'A11', value: 'no_transaction_yet' }, A14_OTHER_HANDLES],
};
/** Past-experience items outside the three transaction-gated steps. Hidden from general residents. */
const EXPERIENCE_ITEMS: readonly string[] = [
  'P4', 'P6', 'P7',
  'CL1',
  'AM2', 'AM3', 'AM4', 'AM5', 'AM6', 'AM7', 'AM8', 'AM9', 'AM10', 'AM11', 'AM12', 'AM13', 'AM14',
  'AN2', 'AN10',
  'DF2', 'DF3', 'DF4',
  'CC12', 'CC13',
  'CH7', 'CH11', 'CH13',
];

function gateGeneralResident(q: QuestionDef): QuestionDef {
  // Steps s7, s10 and s11 already hide on A11. A member who leaves HOA matters to someone else skips them too.
  const gatedStep = TRANSACTION_GATED_STEPS.includes(q.stepId);
  if (!gatedStep && !EXPERIENCE_ITEMS.includes(q.code)) return q;
  const extra = gatedStep ? A14_OTHER_HANDLES : HANDLES_HOA;
  return {
    ...q,
    showWhen: q.showWhen ? { op: 'and', args: [q.showWhen, extra] } : extra,
    skipCode: q.skipCode ?? NS,
  };
}

const additions: Record<string, QuestionDef[]> = {
  // ---- step 2: who deals with the HOA ------------------------------------------------------
  s2: [
    single(
      'A14',
      's2',
      'Do you personally deal with the HOA for your household, such as forms, permits, payments, or requests?',
      opts(
        ['myself', 'Yes, I handle these myself'],
        ['shared', 'I share this with someone else in the household'],
        ['someone_else', 'No, someone else in the household does'],
      ),
      { showWhen: { op: 'in', q: 'A1', value: [4, 6] } },
    ),
  ],

  // ---- step 1: screening --------------------------------------------------------------------
  s1: [
    single('A9', 's1', 'About how long have you been living in the subdivision?', STAY_RANGES(), { columns: 2 }),
    single('A12', 's1', 'How long have you been renting or leasing your current unit?', STAY_RANGES(), {
      showWhen: TENANT,
      columns: 2,
    }),
    single(
      'A13',
      's1',
      'Is your unit currently rented out to a tenant or lessee?',
      opts(['yes', 'Yes'], ['no', 'No'], ['prefer_not_to_say', 'Prefer not to say']),
      { showWhen: { op: 'in', q: 'A1', value: [1, 2, 3] }, layout: ['bento-pair'] },
    ),
  ],

  // ---- step 4: more digital access ----------------------------------------------------------
  s4: [
    likert('B10', 's4', 'I am comfortable filling out a form on my phone.', { showWhen: HAS_DEVICE }),
    likert('B11', 's4', 'I can read text on my phone screen without difficulty.', { showWhen: HAS_DEVICE }),
    likert('B13', 's4', 'I know how to upload a file or photo to a website.', { showWhen: HAS_DEVICE }),
    likert('B14', 's4', 'I can use a website without asking someone for help.'),
    likert('B15', 's4', 'I can afford enough mobile data or Wi-Fi to use online services.'),
    likert('B16', 's4', 'I feel safe doing transactions online.'),
    likert('B18', 's4', 'I check my phone or email often enough to see important notices.', { allowNA: true }),
    likert('B19', 's4', 'I can open and save a PDF file on my phone.'),
    single(
      'B20',
      's4',
      'Who usually prints documents for your household?',
      opts(
        ['i_do', 'I do'],
        ['household', 'Someone in the household'],
        ['print_shop', 'A print shop'],
        ['hoa_office', 'The HOA office'],
        ['nobody', 'Nobody'],
      ),
    ),
  ],

  // ---- step 5: more feature interest --------------------------------------------------------
  s5: [
    likert('F12', 's5', 'How likely are you to use a website to read HOA announcements and notices?', {}, 'likelihood'),
    likert('F13', 's5', 'How likely are you to use phone reminders about HOA rules and notices?', {}, 'likelihood'),
    likert(
      'F14',
      's5',
      'How likely are you to use a website to apply for a clearance, renovation permit, or vehicle sticker?',
      {},
      'likelihood',
    ),
    likert(
      'F15',
      's5',
      "How likely are you to use a website to reserve an amenity and see which dates are open?",
      {},
      'likelihood',
    ),
    likert(
      'F16',
      's5',
      "How likely are you to download or print a booking and payment confirmation slip from the website?",
      { showWhen: LIKELY('F15') },
      'likelihood',
    ),
    likert(
      'F17',
      's5',
      "How likely are you to use a website to submit your construction permit documents with a checklist?",
      { showWhen: A5_YES },
      'likelihood',
    ),
    likert(
      'F18',
      's5',
      "How likely are you to use a website to apply for worker IDs and work or overtime permits?",
      { showWhen: A5_YES },
      'likelihood',
    ),
    likert(
      'F19',
      's5',
      "How likely are you to use a website or text message to receive notices of street closures with a suggested route?",
      {},
      'likelihood',
    ),
    likert(
      'F20',
      's5',
      "How likely are you to download and print a copy of any of your submitted forms?",
      {},
      'likelihood',
    ),
    likert(
      'F21',
      's5',
      "How likely are you to use text or email updates on the status of your requests?",
      {},
      'likelihood',
    ),
    likert(
      'F22',
      's5',
      "How likely are you to book an appointment time online for steps that must be done at the office?",
      { showWhen: { op: 'or', args: ['F1', 'F3', 'F4', 'F5'].map(LIKELY) } },
      'likelihood',
    ),
    likert(
      'F23',
      's5',
      "How likely are you to use a website to file a complaint and follow its progress?",
      {},
      'likelihood',
    ),
    likert(
      'F24',
      's5',
      "How likely are you to read HOA announcements on one official board on the website, sorted by topic?",
      {},
      'likelihood',
    ),
    likert(
      'F25',
      's5',
      "How likely are you to use a community calendar that shows assemblies, clubhouse events, and approved street closures?",
      {},
      'likelihood',
    ),
    likert(
      'F26',
      's5',
      "How likely are you to use an assembly notice that shows the agenda and lets you say if you will attend or name a representative?",
      { showWhen: HOMEOWNER },
      'likelihood',
    ),
    likert(
      'F27',
      's5',
      "How likely are you to check on the website whether an amenity is open or taken on a date, without making a booking?",
      {},
      'likelihood',
    ),
    likert(
      'F28',
      's5',
      "How likely are you to choose which topics and which channels (text, email, website) HOA notices come through?",
      {},
      'likelihood',
    ),
    likert(
      'F29',
      's5',
      "How likely are you to use a map that shows the detour when your street is closed?",
      {},
      'likelihood',
    ),
    likert(
      'F30',
      's5',
      "How likely are you to search the website for HOA circulars, rules, and resolutions?",
      {},
      'likelihood',
    ),
    likert(
      'F31',
      's5',
      "How likely are you to add HOA events to your phone calendar from the website?",
      { showWhen: LIKELY('F25') },
      'likelihood',
    ),
  ],

  // ---- step 6: feature need (FN) ------------------------------------------------------------
  s6: [
    single('FN1', 's6', 'How important is this feature to you or your household? Feature: Visitor and worker pre-registration.', IMPORTANCE_OPTIONS()),
    single('FN2', 's6', 'How important is this feature to you or your household? Feature: Online owner and tenant forms.', IMPORTANCE_OPTIONS()),
    single('FN3', 's6', 'How important is this feature to you or your household? Feature: Online registration with ID check.', IMPORTANCE_OPTIONS()),
    single('FN4', 's6', 'How important is this feature to you or your household? Feature: Requests and complaints with status tracking.', IMPORTANCE_OPTIONS()),
    single('FN5', 's6', 'How important is this feature to you or your household? Feature: Construction permits, worker IDs, and work permits.', IMPORTANCE_OPTIONS()),
    single('FN6', 's6', 'How important is this feature to you or your household? Feature: Amenity reservations and availability calendar.', IMPORTANCE_OPTIONS()),
    single('FN7', 's6', 'How important is this feature to you or your household? Feature: Street closure permits, notices, and detour.', IMPORTANCE_OPTIONS()),
    single('FN8', 's6', 'How important is this feature to you or your household? Feature: Announcement board, community calendar, and assembly notices.', IMPORTANCE_OPTIONS()),
    single('FN9', 's6', 'How important is this feature to you or your household? Feature: Printable copies of forms.', IMPORTANCE_OPTIONS()),
    single('FN10', 's6', 'How important is this feature to you or your household? Feature: Automatic check before a person reviews.', IMPORTANCE_OPTIONS()),
    single('FN11', 's6', 'How important is this feature to you or your household? Feature: Representative access.', IMPORTANCE_OPTIONS()),
    single('FN12', 's6', 'How important is this feature to you or your household? Feature: Appointment slots for office steps.', IMPORTANCE_OPTIONS()),
    single('FN13', 's6', 'How important is this feature to you or your household? Feature: Accessible version of the website.', IMPORTANCE_OPTIONS()),
    multi(
      'FN14',
      's6',
      'Which of these would you not use, or would you prefer not to have? Select up to 3.',
      [...FEATURE_GROUPS.map(([id, label]) => ({ id, label })), { id: 'none', label: 'None, I would use them all' }],
      { maxSelect: 3, exclusiveId: 'none' },
    ),
    { code: 'FN15', stepId: 's6', type: 'text', text: 'Which feature, if any, worries you most? Why? (optional, short answer)', maxLength: 300, hints: FREE_TEXT_HINT },
    { code: 'FN16', stepId: 's6', type: 'text', text: 'Is there an HOA service problem that none of these features would solve? (optional, short answer)', maxLength: 300, hints: FREE_TEXT_HINT },
  ],

  // ---- step 7: more service access ----------------------------------------------------------
  s7: [
    likert('S4', 's7', 'I know which HOA office or officer to contact for each type of concern.', { allowNA: true }),
    likert('S5', 's7', 'The HOA office is easy to reach by phone or message.', { allowNA: true }),
    likert('S6', 's7', 'HOA staff and officers are courteous when I deal with them.', { allowNA: true }),
    likert('S7', 's7', 'I get clear instructions on the documents and steps I need.', { allowNA: true }),
    likert('S8', 's7', 'I can find out what happened to a request I made.', { allowNA: true }),
    likert('S9', 's7', 'Reaching the HOA does not cost me much time or money.', { allowNA: true }),
    likert('S10', 's7', 'I am satisfied with how the HOA handles my transactions today.', { allowNA: true }),
    likert('S11', 's7', 'HOA documents are released and signed only on set days, and those days fit my schedule.'),
  ],

  // ---- step 8: more permits ----------------------------------------------------------------
  s8: [
    likert('P6', 's8', 'The steps for letting visitors into the subdivision are clear to me.', {
      allowNA: true,
      showWhen: HAS_P1,
    }),
    likert('P7', 's8', 'My visitors can enter without being turned away because of missing paperwork.', {
      allowNA: true,
      showWhen: HAS_P1,
    }),
    likert('P8', 's8', 'Deliveries and ride-hailing drivers can enter without trouble.', {
      allowNA: true,
      showWhen: {
        op: 'or',
        args: [
          { op: 'includes', q: 'P1', value: 'deliveries' },
          { op: 'includes', q: 'P1', value: 'drivers' },
        ],
      },
    }),
    likert('P9', 's8', 'I would rather register my visitors before they arrive.', { showWhen: HAS_P1 }),
    likert('P10', 's8', 'Gate guards check visitors consistently.', { allowNA: true }),
    likert('P11', 's8', 'I feel secure about who enters the subdivision.', { allowNA: true }),
    likert('P12', 's8', 'The documents required for worker permits are reasonable.', {
      allowNA: true,
      showWhen: { op: 'eq', q: 'A5', value: 'yes' },
    }),
  ],

  // ---- step 10: more registration and privacy -----------------------------------------------
  s10: [
    likert('R4', 's10', 'I understand why the HOA needs to verify my ID.'),
    likert('R5', 's10', 'I am comfortable giving my name and contact details to register online.'),
    likert('R6', 's10', 'I am confident my personal data would be handled safely.'),
    likert('R7', 's10', 'I would feel safer if the HOA explained how my data is protected.'),
    likert('R8', 's10', 'I am willing to wait for the HOA Board to verify my registration.'),
    likert('R9', 's10', 'I prefer showing my ID in person instead of uploading it.'),
    likert('R12', 's10', 'I understand what happens to my ID photo after it is checked.'),
    likert('R13', 's10', 'I am comfortable receiving the result of my verification by text message or email.'),
    likert('R14', 's10', "I am comfortable giving my workers' names, photos, and ID copies through a secure website.", {
      showWhen: A5_YES,
    }),
    single(
      'R15',
      's10',
      "How long should my workers' documents be kept?",
      opts(
        ['deleted_once_issued', 'Deleted once the ID is issued'],
        ['while_work_lasts', 'Kept only while the work lasts'],
        ['while_resident', 'Kept for as long as I live in the subdivision'],
        ['no_preference', 'No preference'],
        ['not_sure', 'Not sure'],
      ),
      { showWhen: A5_YES },
    ),
    likert('R16', 's10', "I know who at the HOA can see my workers' documents.", { showWhen: A5_YES }),
  ],

  // ---- step 11: homeowner and tenant sets ---------------------------------------------------
  s11: [
    likert('H6', 's11', 'Getting a clearance or certificate from the HOA is easy.', {
      allowNA: true,
      showWhen: HOMEOWNER,
      review: { code: 'H', title: 'Homeowner' },
    }),
    likert('H7', 's11', 'Renovation permits are processed in a reasonable time.', {
      allowNA: true,
      showWhen: HOMEOWNER,
      review: { code: 'H', title: 'Homeowner' },
    }),
    likert('H8', 's11', 'The requirements for a renovation permit are clear.', {
      allowNA: true,
      showWhen: HOMEOWNER,
      review: { code: 'H', title: 'Homeowner' },
    }),
    likert('H9', 's11', 'Applying for a vehicle sticker is simple.', {
      allowNA: true,
      showWhen: HOMEOWNER,
      review: { code: 'H', title: 'Homeowner' },
    }),
    likert('H13', 's11', 'I know how long a clearance or permit will take before I apply.', {
      allowNA: true,
      showWhen: HOMEOWNER,
      review: { code: 'H', title: 'Homeowner' },
    }),
    likert('T6', 's11', 'Registering as a tenant with the HOA is easy.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T10', 's11', 'Vehicle stickers and visitor passes are easy to get as a tenant.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T11', 's11', 'I know who to contact at the HOA about tenant concerns.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T12', 's11', 'Move-in clearance is processed in a reasonable time.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T13', 's11', 'I can find the list of HOA requirements for tenants without asking someone.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T14', 's11', 'I can finish my tenant registration without many trips to the HOA office.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T15', 's11', "I understand which HOA requirements are mine as a tenant and which are the owner's.", {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
    likert('T16', 's11', 'The documents the HOA asks tenants to provide are reasonable.', {
      allowNA: true,
      showWhen: TENANT,
      review: { code: 'T', title: 'Tenant and lessee' },
    }),
  ],

  // ---- step 12: more accessibility (shown to everyone, as in v1) ----------------------------
  s12: [
    likert('AC5', 's12', 'HOA forms are easy to read and understand.', { allowNA: true }),
    likert('AC6', 's12', 'People in my household who need help can use a website on their own.', { allowNA: true }),
    likert('AC7', 's12', 'A text size option would help me or someone in my household use an online form.', {
      allowNA: true,
    }),
    likert('AC8', 's12', 'A high-contrast option would help me or someone in my household use an online form.', {
      allowNA: true,
    }),
    likert('AC9', 's12', 'A screen reader option would help me or someone in my household use an online form.', {
      allowNA: true,
    }),
    likert('AC10', 's12', 'The HOA office and common areas are easy to enter and move around in.', { allowNA: true }),
    likert('AC11', 's12', 'I would trust a family member or representative to submit forms for me online.', {
      allowNA: true,
    }),
    likert(
      'AC13',
      's12',
      'Instructions in simple words and short steps would help me or someone in my household use an online service.',
      { allowNA: true },
    ),
    likert('AC14', 's12', 'A printed copy with larger text would help me or someone in my household.', {
      showWhen: { op: 'eq', q: 'A4', value: 'yes' },
    }),
    likert('AC15', 's12', 'A map is easy for me to read and use.'),
  ],

  // ---- step 14: community concerns (CC) -----------------------------------------------------
  s14: [
    multi(
      'CC1',
      's14',
      'In the past 12 months, which of these concerns have you experienced in your neighborhood? Select all that apply.',
      [...opts(...CONCERNS), { id: 'other', label: 'Other' }, { id: 'none', label: 'None of these' }],
      { exclusiveId: 'none' },
    ),
    multi(
      'CC2',
      's14',
      'Which of these are the most serious for you? Select up to 3.',
      concernOptionsFrom('CC1'),
      { maxSelect: 3, showWhen: { op: 'notIncludes', q: 'CC1', value: 'none' } },
    ),
    single('CC2b', 's14', 'Which one is the most serious? The next questions are about this one.', concernOptionsFrom('CC2'), {
      showWhen: { op: 'answered', q: 'CC2' },
    }),
    single(
      'CC3',
      's14',
      'How often has this concern happened in the past 12 months?',
      opts(['once', 'Once'], ['several_times', 'Several times'], ['ongoing', 'It is ongoing'], ['prefer_not_to_say', 'Prefer not to say']),
      { showWhen: CONCERN_PICKED },
    ),
    single(
      'CC4',
      's14',
      'Did you report this concern to anyone?',
      opts(['yes', 'Yes'], ['no', 'No'], ['prefer_not_to_say', 'Prefer not to say']),
      { showWhen: CONCERN_PICKED },
    ),
    multi(
      'CC5',
      's14',
      'Who did you report it to? Select all that apply.',
      opts(
        ['hoa_office', 'HOA office'],
        ['guard', 'Guard'],
        ['facebook', 'Facebook page or message'],
        ['neighbor_directly', 'The neighbor directly'],
        ['other', 'Other'],
      ),
      { showWhen: CONCERN_REPORTED },
    ),
    multi(
      'CC6',
      's14',
      'Why did you not report it? Select all that apply.',
      opts(
        ['did_not_know_where', 'I did not know where to report'],
        ['expected_no_result', 'I expected nothing would happen'],
        ['feared_conflict', 'I did not want conflict with a neighbor'],
        ['no_time', 'I did not have time'],
        ['other', 'Other'],
        ['prefer_not_to_say', 'Prefer not to say'],
      ),
      { showWhen: CONCERN_NOT_REPORTED, exclusiveId: 'prefer_not_to_say' },
    ),
    single(
      'CC7',
      's14',
      'How long did it take to get a response?',
      opts(
        ['same_day', 'The same day'],
        ['1_2_days', '1 to 2 days'],
        ['3_7_days', '3 to 7 days'],
        ['over_a_week', 'More than a week'],
        ['no_response', 'I have not had a response'],
      ),
      { showWhen: CONCERN_REPORTED },
    ),
    single(
      'CC8',
      's14',
      'Was the concern resolved?',
      opts(['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No'], ['too_early', 'It is too early to say']),
      { showWhen: CONCERN_REPORTED },
    ),
    likert('CC9', 's14', 'I am satisfied with how my report was handled.', { showWhen: CONCERN_REPORTED }),
    likert('CC10', 's14', 'An advance notice or reminder would have prevented this concern.', { showWhen: CONCERN_PICKED }),
    {
      code: 'CC11',
      stepId: 's14',
      type: 'text',
      text: 'Is there any other concern about the HOA or the neighborhood that was not on the list?',
      maxLength: 300,
      hints: FREE_TEXT_HINT,
    },
    likert('CC12', 's14', 'I feel comfortable reporting a concern to the HOA.', { allowNA: true }),
    likert('CC13', 's14', 'Concerns reported to the HOA are taken seriously.', { allowNA: true }),
    likert('CC14', 's14', 'Noise in my neighborhood is kept at a reasonable level.'),
    likert('CC15', 's14', 'Parking in my neighborhood is orderly.'),
    likert('CC16', 's14', 'Garbage and sanitation in my neighborhood are well managed.'),
    likert('CC17', 's14', 'Pets in my neighborhood are kept under control.'),
    likert('CC18', 's14', 'Construction and repair work near my home is done at reasonable hours.'),
    likert('CC19', 's14', 'Visitors to my neighborhood behave respectfully.'),
    single(
      'CC20',
      's14',
      'How did you send your last complaint to the HOA?',
      opts(
        ['paper_form', 'Paper complaint form'],
        ['facebook', 'Facebook message'],
        ['email', 'Email'],
        ['phone', 'Phone'],
        ['told_office', 'Told someone at the office'],
        ['through_officer_neighbor', 'Through an officer or neighbor'],
        ['never_filed', 'I never filed one'],
      ),
      { showWhen: { op: 'eq', q: 'CC4', value: 'yes' } },
    ),
    likert('CC21', 's14', 'I was told what action was taken on my complaint.', {
      showWhen: { op: 'eq', q: 'CC4', value: 'yes' },
    }),
    likert('CC22', 's14', 'I knew who was handling my complaint.', { showWhen: { op: 'eq', q: 'CC4', value: 'yes' } }),
    likert('CC23', 's14', 'Having to name the other person and give their address made me hesitate to file.', {
      showWhen: { op: 'or', args: [{ op: 'eq', q: 'CC4', value: 'yes' }, { op: 'answered', q: 'CC6' }] },
    }),
    likert('CC24', 's14', 'I would want to follow the progress of my complaint online.'),
  ],

  // ---- step 15: house rules awareness (HR) --------------------------------------------------
  s15: [
    likert('HR1', 's15', "I am familiar with the subdivision's house rules."),
    ...AREAS.map(([id, label], i) =>
      likert(`HR2${String.fromCharCode(97 + i)}`, 's15', `I know what is expected of residents about ${label}.`),
    ),
    likert('HR3a', 's15', 'I know what counts as a violation of the house rules.'),
    likert('HR3b', 's15', 'I know how to report a violation.'),
    likert('HR3c', 's15', 'I know what happens after a violation is reported.'),
    multi('HR4', 's15', 'Where did you learn the house rules? Select all that apply.', LEARN_SOURCES(), {
      exclusiveId: 'never_learned',
    }),
    likert('HR6', 's15', 'I can find the house rules easily when I need them.'),
  ],

  // ---- step 16: tenant orientation (TO), tenants only ---------------------------------------
  s16: [
    single(
      'TO1',
      's16',
      "Before you moved in, did the owner of your unit orient you on the subdivision's rules?",
      opts(
        ['yes_fully', 'Yes, fully'],
        ['yes_partly', 'Yes, partly'],
        ['no', 'No'],
        ['not_sure', 'Not sure'],
      ),
      { showWhen: TENANT },
    ),
    multi(
      'TO2',
      's16',
      'How was it done? Select all that apply.',
      opts(
        ['verbal', 'Told to me in person or by phone'],
        ['written_copy', 'Given a written copy'],
        ['lease_clause', 'Included in the lease'],
        ['hoa_documents', 'Shown HOA documents'],
      ),
      { showWhen: { op: 'and', args: [TENANT, HEARD_BEFORE_MOVE] } },
    ),
    multi(
      'TO3',
      's16',
      'Which areas were covered? Select all that apply.',
      opts(...AREAS.map(([id, label]) => [id, label.charAt(0).toUpperCase() + label.slice(1)] as [string, string])),
      { showWhen: { op: 'and', args: [TENANT, HEARD_BEFORE_MOVE] } },
    ),
    likert('TO4', 's16', 'The orientation I received was clear.', {
      showWhen: { op: 'and', args: [TENANT, HEARD_BEFORE_MOVE] },
    }),
    multi(
      'TO5',
      's16',
      'Did anyone else orient you? Select all that apply.',
      opts(['hoa', 'The HOA'], ['guard', 'A guard'], ['neighbor', 'A neighbor'], ['nobody', 'Nobody']),
      { showWhen: { op: 'and', args: [TENANT, NOT_FULLY_ORIENTED] }, exclusiveId: 'nobody' },
    ),
    multi('TO6', 's16', 'How did you learn the rules? Select all that apply.', LEARN_SOURCES(), {
      showWhen: { op: 'and', args: [TENANT, NOT_FULLY_ORIENTED] },
      exclusiveId: 'never_learned',
    }),
    single(
      'TO7',
      's16',
      'Did you learn a rule only after a warning, notice, or complaint?',
      opts(['yes', 'Yes'], ['no', 'No'], ['prefer_not_to_say', 'Prefer not to say']),
      { showWhen: { op: 'and', args: [TENANT, NOT_FULLY_ORIENTED] } },
    ),
    single(
      'TO8',
      's16',
      'Did you ever break a rule without knowing it?',
      opts(['yes', 'Yes'], ['no', 'No'], ['not_sure', 'Not sure'], ['prefer_not_to_say', 'Prefer not to say']),
      { showWhen: { op: 'and', args: [TENANT, NOT_FULLY_ORIENTED] } },
    ),
    multi(
      'TO9',
      's16',
      'What would have helped? Select all that apply.',
      opts(
        ['online_guide', 'A short online guide at move-in'],
        ['printed_sheet', 'A printed sheet'],
        ['hoa_meeting', 'A meeting with the HOA'],
        ['owner_orientation', 'Orientation from the owner'],
      ),
      { showWhen: { op: 'and', args: [TENANT, NOT_FULLY_ORIENTED] } },
    ),
    single(
      'TO10',
      's16',
      'Has the HOA ever given you the rules directly or asked you to acknowledge them?',
      opts(['yes', 'Yes'], ['no', 'No'], ['not_sure', 'Not sure']),
      { showWhen: TENANT },
    ),
    single(
      'TO11',
      's16',
      'Whose job should it be to inform tenants of the rules?',
      opts(['owner', 'The owner'], ['hoa', 'The HOA'], ['both', 'Both']),
      { showWhen: TENANT },
    ),
    likert('TO12', 's16', 'I feel prepared to follow the subdivision rules.', { showWhen: TENANT }),
    ...MIRROR_STATEMENTS.map((text, i) => likert(`TO${13 + i}`, 's16', text, { allowNA: true, showWhen: TENANT })),
  ],

  // ---- step 17: owner mirror (OM), owners who rent out ---------------------------------------
  s17: [
    single(
      'OM1',
      's17',
      "Do you orient your tenants on the subdivision's rules?",
      opts(['always', 'Always'], ['sometimes', 'Sometimes'], ['never', 'Never']),
      { showWhen: RENTS_OUT },
    ),
    multi(
      'OM2',
      's17',
      'How do you orient them? Select all that apply.',
      opts(
        ['verbal', 'Tell them in person or by phone'],
        ['written_copy', 'Give a written copy'],
        ['lease_clause', 'Include it in the lease'],
        ['hoa_documents', 'Show HOA documents'],
      ),
      { showWhen: { op: 'and', args: [RENTS_OUT, { op: 'in', q: 'OM1', value: ['always', 'sometimes'] }] } },
    ),
    ...MIRROR_STATEMENTS.map((text, i) => likert(`OM${3 + i}`, 's17', text, { allowNA: true, showWhen: RENTS_OUT })),
    likert('OM11', 's17', 'I understand my responsibilities as the owner of a rented unit.', {
      allowNA: true,
      showWhen: RENTS_OUT,
    }),
    likert('OM12', 's17', 'I am confident my tenant knows the subdivision rules.', {
      allowNA: true,
      showWhen: RENTS_OUT,
    }),
  ],

  // ---- step 18: HOA communication channels (CH) --------------------------------------------
  s18: [
    single(
      'CH1',
      's18',
      "Are you aware that the HOA has a Facebook account?",
      opts(
        ['yes_follow', 'Yes, and I follow it'],
        ['yes_not_follow', 'Yes, but I do not follow it'],
        ['no', 'No'],
        ['not_sure', 'Not sure'],
      ),
    ),
    single(
      'CH2',
      's18',
      'Are you aware that the HOA has a website?',
      opts(
        ['yes_visited', 'Yes, and I have visited it'],
        ['yes_never_visited', 'Yes, but I have never visited it'],
        ['no', 'No'],
        ['not_sure', 'Not sure'],
      ),
    ),
    multi('CH3', 's18', 'Which do you use to get HOA information? Select all that apply.', CHANNELS(), {
      exclusiveId: 'none',
    }),
    single('CH4', 's18', 'Which one do you rely on most?', CHANNELS()),
    single(
      'CH5',
      's18',
      'How often do you check HOA announcements?',
      opts(
        ['daily', 'Daily'],
        ['weekly', 'Weekly'],
        ['monthly', 'Monthly'],
        ['rarely', 'Rarely'],
        ['never', 'Never'],
      ),
    ),
    likert('CH6', 's18', 'I feel up to date with HOA announcements.'),
    single(
      'CH7',
      's18',
      'In the past 12 months, did you miss an announcement you later wished you had seen?',
      opts(['never', 'Never'], ['once', 'Once'], ['several_times', 'Several times']),
    ),
    multi(
      'CH8',
      's18',
      'What did you miss? Select all that apply.',
      opts(
        ['schedule_or_closure', 'A schedule or closure notice'],
        ['rule_change', 'A rule change'],
        ['meeting', 'A meeting'],
        ['event', 'An event'],
        ['other', 'Other'],
      ),
      { showWhen: { op: 'in', q: 'CH7', value: ['once', 'several_times'] } },
    ),
    single(
      'CH9',
      's18',
      'How did you find out you had missed it?',
      opts(
        ['neighbor', 'A neighbor told me'],
        ['guard', 'A guard told me'],
        ['hoa_notice_late', 'A later notice from the HOA'],
        ['other', 'Other'],
        ['prefer_not_to_say', 'Prefer not to say'],
      ),
      { showWhen: { op: 'in', q: 'CH7', value: ['once', 'several_times'] } },
    ),
    likert('CH10', 's18', 'I am confident I can tell whether a message that claims to be from the HOA is real.'),
    single(
      'CH11',
      's18',
      'Have you ever been unsure whether an announcement was official?',
      opts(['never', 'Never'], ['once', 'Once'], ['several_times', 'Several times']),
    ),
    single(
      'CH12',
      's18',
      'How would you check?',
      opts(
        ['ask_neighbor', 'Ask a neighbor'],
        ['ask_guard', 'Ask a guard'],
        ['visit_office', 'Visit the office'],
        ['check_website', 'Look at the website'],
        ['would_not_check', 'I would not check'],
      ),
      { showWhen: { op: 'in', q: 'CH11', value: ['once', 'several_times'] } },
    ),
    single(
      'CH13',
      's18',
      'Have you sent a message to the HOA and gotten no reply?',
      opts(
        ['yes', 'Yes'],
        ['no', 'No'],
        ['never_sent', 'I have never sent one'],
      ),
    ),
    single(
      'CH13b',
      's18',
      'How long did you wait?',
      opts(
        ['up_to_3_days', 'Up to 3 days'],
        ['4_7_days', '4 to 7 days'],
        ['8_14_days', '8 to 14 days'],
        ['over_14_days', 'More than 14 days'],
      ),
      { showWhen: { op: 'eq', q: 'CH13', value: 'yes' } },
    ),
    single(
      'CH14',
      's18',
      'Were you told how to get HOA announcements when you moved in?',
      opts(['yes', 'Yes'], ['no', 'No'], ['not_sure', 'Not sure']),
      { showWhen: TENANT },
    ),
    single(
      'CH15',
      's18',
      'Do you receive HOA announcements directly or through someone else?',
      opts(
        ['directly', 'Directly'],
        ['through_owner', 'Through the owner'],
        ['through_neighbors', 'Through neighbors'],
        ['not_at_all', 'Not at all'],
      ),
      { showWhen: TENANT },
    ),
    likert('CH16', 's18', 'HOA announcements are easy to find.'),
    likert('CH17', 's18', 'HOA announcements are posted early enough for me to act on them.'),
    likert('CH18', 's18', 'HOA announcements are written in a way that is easy to understand.'),
    likert('CH19', 's18', "The HOA's Facebook account is easy to use for getting information.", {
      allowNA: true,
      showWhen: { op: 'in', q: 'CH1', value: ['yes_follow', 'yes_not_follow'] },
    }),
    likert('CH20', 's18', 'The HOA website is easy to use for finding information.', {
      allowNA: true,
      showWhen: { op: 'eq', q: 'CH2', value: 'yes_visited' },
    }),
    likert('CH21', 's18', 'HOA announcements reach tenants as well as owners.', { allowNA: true }),
    likert('CH22', 's18', 'I can ask a question about an announcement and get an answer.', { allowNA: true }),
    likert('CH23', 's18', 'The information on one HOA channel matches the information on the others.', {
      allowNA: true,
    }),
  ],

  // ---- step 19: construction permits, worker IDs, work permits (CN), households with work done ----
  s19: [
    multi("CN1", "s19", "Which of these steps did your household or contractor go through for the work? Select all that apply.", opts(["permit", "Construction or renovation permit application"], ["documents", "Submitting the required documents"], ["worker_id", "Worker or contractor ID applications"], ["work_permit", "Work permit or overtime permit"], ["inspection", "Inspection before or after the work"], ["gate_pass", "Gate pass for taking materials out"], ["bond_refund", "Construction bond refund"], ["none", "None of these"]), { showWhen: A5_YES, exclusiveId: 'none' }),
    single("CN2", "s19", "Who handled the HOA paperwork for the work?", opts(["i_did", "I did"], ["family_member", "A family member"], ["contractor", "The contractor or foreman"], ["representative", "A representative with a written authorization"], ["other", "Other"]), { showWhen: A5_YES }),
    single("CN3", "s19", "In total, how many trips to the HOA office did the whole process need (permit, worker IDs, inspection, gate pass, and refund)?", opts(["none", "None"], ["1_2", "1 to 2"], ["3_5", "3 to 5"], ["6_plus", "6 or more"], ["not_sure", "Not sure"]), { showWhen: A5_YES }),
    single("CN4", "s19", "From the time you gave complete documents, how long did the permit approval take?", opts(["under_1_week", "Under 1 week"], ["about_1_week", "About 1 week"], ["2_3_weeks", "2 to 3 weeks"], ["over_3_weeks", "More than 3 weeks"], ["not_sure", "Not sure"]), { showWhen: { op: 'includes', q: 'CN1', value: 'permit' } }),
    likert("CN5", "s19", "I knew all the required documents before I started.", { showWhen: A5_YES }),
    likert("CN6", "s19", "The days and hours for submitting, releasing, or signing documents fit my schedule.", { showWhen: A5_YES }),
    likert("CN7", "s19", "I had to write the same information on several forms.", { showWhen: A5_YES }),
    likert("CN8", "s19", "It was easy to get my workers' IDs approved on time.", { showWhen: { op: 'includes', q: 'CN1', value: 'worker_id' } }),
    likert("CN9", "s19", "Overtime permits were easy to get when I needed them.", { allowNA: true, showWhen: { op: 'includes', q: 'CN1', value: 'work_permit' } }),
    likert("CN10", "s19", "I could find out the status of my permit or inspection without visiting the office.", { showWhen: A5_YES }),
    likert("CN11", "s19", "The steps to get the construction bond refunded are clear.", { allowNA: true, showWhen: { op: 'includes', q: 'CN1', value: 'bond_refund' } }),
    likert("CN12", "s19", "Waiting for HOA paperwork delayed the work.", { showWhen: A5_YES }),
    likert("CN13", "s19", "A checklist that tells me which document is missing before I submit would help me.", { showWhen: A5_YES }),
  ],

  // ---- step 20: street and event closures (CL) ----------------------------------------------
  s20: [
    single("CL1", "s20", "In the past 12 months, did you ask the HOA for permission to hold an event that blocked or closed the street?", opts(["yes", "Yes"], ["no", "No"]), { layout: ['bento-pair'] }),
    single("CL2", "s20", "In the past 12 months, was your street blocked or closed by someone else's event or work?", opts(["often", "Often"], ["sometimes", "Sometimes"], ["no", "No"], ["not_sure", "Not sure"])),
    multi("CL3", "s20", "How did you find out about the closure? Select all that apply.", opts(["notice_board", "Notice board"], ["facebook", "Facebook"], ["chat_group", "Text or chat group"], ["guard", "Security guard"], ["neighbor", "Neighbor"], ["not_told", "I was not told"], ["other", "Other"]), { showWhen: CL_EXPOSED, exclusiveId: 'not_told' }),
    likert("CL4", "s20", "I get enough notice before a street closure that affects me.", { showWhen: CL_EXPOSED }),
    likert("CL5", "s20", "I know which route to take when my street is closed.", { showWhen: CL_EXPOSED }),
    likert("CL6", "s20", "The steps to get permission for a street event were clear.", { showWhen: { op: 'eq', q: 'CL1', value: 'yes' } }),
    likert("CL7", "s20", "The allowed hours for events were clear to me.", { showWhen: { op: 'eq', q: 'CL1', value: 'yes' } }),
    single("CL8", "s20", "How soon before a closure would you want to be told?", opts(["same_day", "On the same day"], ["1_day", "1 day before"], ["2_3_days", "2 to 3 days before"], ["1_week", "1 week before"], ["no_preference", "No preference"])),
    multi("CL9", "s20", "How would you want to be told? Select all that apply.", opts(["text_message", "Text message"], ["website", "Website notice"], ["email", "Email"], ["facebook", "Facebook post"], ["notice_board", "Notice board"], ["chat_group", "Chat group"])),
    single("CL10", "s20", "When a street is closed, which would help you more?", opts(["map", "A map that shows the detour"], ["text", "Written step-by-step directions"], ["both", "Both"], ["neither", "Neither, I already know the area"], ["not_sure", "Not sure"])),
  ],

  // ---- step 21: amenity reservations (AM) ---------------------------------------------------
  s21: [
    multi("AM1", "s21", "In the past 12 months, which HOA amenities or rentals did your household use or request? Select all that apply.", opts(["basketball_court", "Basketball court"], ["clubhouse", "Clubhouse"], ["pool", "Swimming pool"], ["chairs_tables", "Chairs or tables for rent"], ["other_rentals", "Other rented items (ladder, speaker)"], ["none", "None of these"], ["did_not_know", "I did not know I could reserve them"]), { exclusiveId: 'none' }),
    single("AM2", "s21", "How did you usually make the reservation?", opts(["walk_in", "Walk in at the HOA office"], ["phone", "Phone call"], ["facebook", "Facebook page or message"], ["website", "HOA website booking"], ["neighbor_or_officer", "Through a neighbor or HOA officer"], ["other", "Other"]), { showWhen: AM_USED }),
    single("AM3", "s21", "How many trips to the HOA office did your last reservation need, from request to confirmation?", opts(["none", "None"], ["1", "1"], ["2", "2"], ["3_plus", "3 or more"], ["not_sure", "Not sure"]), { showWhen: AM_USED }),
    likert("AM4", "s21", "I could easily find out which dates and times were open for the facility.", { showWhen: AM_USED }),
    likert("AM5", "s21", "The booking rules (how far ahead, who may use it, time limits) were clear to me before I applied.", { showWhen: AM_USED }),
    likert("AM6", "s21", "I knew the total cost and what had to be settled before my booking counted as confirmed.", { showWhen: AM_USED }),
    multi("AM7", "s21", "Which of these problems happened with an amenity booking? Select all that apply.", opts(["double_booking", "Double booking or date conflict"], ["not_confirmed", "Booking not confirmed in time"], ["refund_unclear", "Cancellation or refund was unclear"], ["rules_unclear", "Rules were unclear or applied differently"], ["paperwork_lost", "Paperwork was lost or missing"], ["other", "Other"], ["none", "None of these"]), { showWhen: AM_USED, exclusiveId: 'none' }),
    likert("AM8", "s21", "I received proof of my booking and of what I paid.", { showWhen: AM_USED }),
    likert("AM9", "s21", "I am confident that amenity payments to the HOA are recorded properly.", { showWhen: AM_USED }),
    likert("AM10", "s21", "I know how the amenity fees collected by the HOA are used.", { showWhen: AM_USED }),
    likert("AM11", "s21", "As a tenant, I know whether I may reserve the amenities.", { showWhen: TENANT }),
    likert("AM12", "s21", "Renting chairs, tables, or other items is easy to arrange and return.", { showWhen: { op: 'or', args: [{ op: 'includes', q: 'AM1', value: 'chairs_tables' }, { op: 'includes', q: 'AM1', value: 'other_rentals' }] } }),
    single("AM13", "s21", "How do you usually pay HOA amenity fees?", opts(["cash_office", "Cash at the HOA office"], ["e_wallet", "GCash or another e-wallet"], ["bank_transfer", "Bank transfer"], ["through_someone", "Through someone else"], ["other", "Other"], ["not_applicable", "Not applicable"]), { showWhen: AM_USED }),
    likert("AM14", "s21", "I am comfortable with HOA staff keeping a record of the amounts I pay for amenities.", { showWhen: AM_USED }),
  ],

  // ---- step 22: announcements, events, notices (AN) -----------------------------------------
  s22: [
    multi("AN1", "s22", "Where do you usually find out about HOA announcements and events? Select all that apply.", opts(["facebook", "HOA Facebook account"], ["notice_board", "Notice board at the gate or clubhouse"], ["chat_group", "Text or chat group"], ["website", "HOA website"], ["email", "Email"], ["neighbors_officers", "Neighbors or officers"], ["guard", "Security guard"], ["do_not_find_out", "I usually do not find out"]), { exclusiveId: 'do_not_find_out' }),
    single("AN2", "s22", "In the past 12 months, how often did you miss an HOA announcement or event that you wanted to know about?", opts(["never", "Never"], ["once", "Once"], ["2_3_times", "2 to 3 times"], ["4_plus", "4 or more times"], ["not_sure", "Not sure"])),
    likert("AN3", "s22", "I can tell which HOA messages and posts are official."),
    likert("AN4", "s22", "HOA announcements usually reach me early enough for me to act on them."),
    multi("AN5", "s22", "Which kinds of notices do you want to receive? Select all that apply.", opts(["assemblies", "General assemblies and meetings"], ["events", "Clubhouse or community events"], ["closures", "Street closures and road works"], ["amenity_changes", "Amenity unavailable or schedule changes"], ["maintenance", "Maintenance work or service interruptions in the subdivision"], ["circulars", "Circulars, rules, and resolutions"], ["none", "None of these"]), { exclusiveId: 'none' }),
    single("AN6", "s22", "Did you attend the most recent general assembly?", opts(["yes", "Yes"], ["did_not_know", "No, I did not know about it"], ["knew_could_not", "No, I knew but could not attend"], ["chose_not", "No, I chose not to attend"], ["not_applicable", "Not applicable"])),
    likert("AN7", "s22", "Before the most recent general assembly, I knew the date, time, venue, and agenda.", { showWhen: { op: 'neq', q: 'AN6', value: 'not_applicable' } }),
    likert("AN8", "s22", "If I could not attend a general assembly, I would want to name an authorized representative through the website.", { showWhen: { op: 'and', args: [HOMEOWNER, { op: 'in', q: 'AN6', value: ['knew_could_not', 'chose_not'] }] } }),
    multi("AN9", "s22", "How do you find out whether an amenity is free on a date you want? Select all that apply.", opts(["visit_or_call", "Visit or call the HOA office"], ["facebook", "Message the HOA on Facebook"], ["notice_board", "Check the notice board"], ["neighbor_or_officer", "Ask a neighbor or officer"], ["cannot_find_out", "I cannot find out"], ["never_tried", "I have never tried"]), { exclusiveId: 'never_tried' }),
    single("AN10", "s22", "In the past 12 months, how many times could you not use an amenity because it was reserved or closed, and you were not told beforehand?", opts(["never", "Never"], ["once", "Once"], ["2_3_times", "2 to 3 times"], ["4_plus", "4 or more times"]), { showWhen: AM_USED }),
    multi("AN11", "s22", "When an amenity is not available on a date, what do you need to see? Select all that apply.", opts(["reserved", "That it is reserved"], ["maintenance", "That it is under maintenance or repair"], ["event", "That there is an HOA event or meeting"], ["status_only", "Only that it is not available (the reason does not matter)"], ["do_not_use", "I do not use the amenities"]), { exclusiveId: 'status_only', alsoExclusiveIds: ['do_not_use'] }),
    single("AN12", "s22", "How would you prefer to see upcoming HOA events and assemblies?", opts(["calendar", "A calendar"], ["list", "A list of upcoming events"], ["reminders", "Reminder messages only"], ["no_preference", "No preference"])),
    likert("AN13", "s22", "I want to choose which kinds of notices I receive."),
  ],

  // ---- step 23: forms, printing, signatures (DF) --------------------------------------------
  s23: [
    single("DF1", "s23", "How do you usually get HOA forms?", opts(["website", "Download from the website"], ["office", "Get them at the HOA office"], ["messenger", "Through Facebook or messenger"], ["someone_else", "Through someone else"], ["other", "Other"], ["not_used", "I have not used HOA forms"])),
    single("DF2", "s23", "How do you usually print a form?", opts(["home_printer", "Printer at home"], ["print_shop", "Print shop"], ["hoa_office", "The HOA office prints it"], ["ask_someone", "I ask someone to print it"], ["do_not_print", "I do not print"], ["other", "Other"]), { showWhen: USED_FORMS }),
    single("DF3", "s23", "When a form needs a signature, what would you prefer?", opts(["print_sign_upload", "Print it, sign at home, and upload a photo"], ["sign_at_office", "Sign at the HOA office"], ["representative", "Have a representative sign for me"], ["sign_on_screen", "Sign on the screen"], ["no_preference", "No preference"])),
    single("DF4", "s23", "Having to redo a form because of missing or wrong information has happened to me.", opts(["never", "Never"], ["once", "Once"], ["2_3_times", "2 to 3 times"], ["4_plus", "4 or more times"]), { showWhen: USED_FORMS }),
    likert("DF5", "s23", "Forms already filled in with my saved details would save me time."),
    likert("DF6", "s23", "I would keep a digital copy of every form I submit."),
    likert("DF7", "s23", "A printed copy of my completed form is useful when something needs my signature or thumbmark."),
  ],

  // ---- step 24: automatic form check (AV) --------------------------------------------------
  s24: [
    likert("AV1", "s24", "I am comfortable with an automatic check that tells me if my form or ID photo is missing something before a person at the HOA reviews it."),
    likert("AV2", "s24", "I would want to be told right away what is wrong so I can fix it myself.", { showWhen: AV_OPEN }),
    likert("AV3", "s24", "A person at the HOA, not a computer, should make the final decision on my application."),
    likert("AV4", "s24", "I worry that an automatic check could wrongly reject a correct document."),
    single("AV5", "s24", "If the check finds a problem, how would you want to be told?", opts(["on_screen", "On the screen right away"], ["text_message", "Text message"], ["email", "Email"], ["call", "A call from HOA staff"], ["no_preference", "No preference"]), { showWhen: AV_OPEN }),
  ],

  // ---- step 25: status updates (NT), delegated access (DA), appointment slots (SC) --------------
  s25: [
    multi("NT1", "s25", "How would you want updates on your requests? Select all that apply.", opts(["text_message", "Text message"], ["email", "Email"], ["in_website", "Message inside the website"], ["facebook", "Facebook message"], ["phone_call", "Phone call"], ["check_myself", "I would check the website myself"])),
    single("NT2", "s25", "When would you want to be told?", opts(["every_change", "Every time the status changes"], ["action_needed", "Only when I need to do something"], ["finished", "Only when it is finished"], ["no_preference", "No preference"])),
    likert("NT3", "s25", "I would want to see the full history of my requests in one place."),
    multi("DA1", "s25", "Who would you allow to act for you on the website? Select all that apply.", opts(["spouse_partner", "Spouse or partner"], ["adult_child_relative", "Adult child or relative"], ["caregiver_helper", "Caregiver or helper"], ["contractor_foreman", "Contractor or foreman"], ["caretaker_manager", "Property caretaker or manager"], ["no_one", "No one"]), { exclusiveId: 'no_one', review: { code: 'DA', title: 'Delegated access' } }),
    multi("DA2", "s25", "Which tasks would you allow them to do? Select all that apply.", opts(["submit_forms", "Fill in and submit forms"], ["upload_documents", "Upload documents"], ["track_status", "Track the status"], ["receive_notices", "Receive notices"], ["reserve_amenities", "Reserve amenities"], ["register_visitors", "Register visitors and workers"], ["nothing", "Nothing"]), { showWhen: DA_ANY, exclusiveId: 'nothing', review: { code: 'DA', title: 'Delegated access' } }),
    likert("DA3", "s25", "I want to be able to cancel or change who is allowed to act for me at any time.", { showWhen: DA_ANY, review: { code: 'DA', title: 'Delegated access' } }),
    likert("DA4", "s25", "I would want to be told when my representative submits something for me.", { showWhen: DA_ANY, review: { code: 'DA', title: 'Delegated access' } }),
    likert("DA5", "s25", "Getting a signed authorization letter for my representative takes too much effort.", { showWhen: { op: 'in', q: 'A1', value: [1, 2, 3] }, review: { code: 'DA', title: 'Delegated access' } }),
    multi("SC1", "s25", "Which times would you most want for in-person steps such as ID pickup, inspection, or signing? Select up to 2.", opts(["weekday_day", "Weekday daytime"], ["weekday_evening", "Weekday after 5 PM"], ["sat_morning", "Saturday morning"], ["sat_afternoon", "Saturday afternoon"], ["sunday", "Sunday"], ["no_preference", "No preference"]), { maxSelect: 2, exclusiveId: 'no_preference', review: { code: 'SC', title: 'Appointment slots' } }),
    likert("SC2", "s25", "Choosing an appointment time online would save me a trip to the office.", { review: { code: 'SC', title: 'Appointment slots' } }),
  ],
};

// ---- default and optional Likert items ---------------------------------------------------------
//
// Every rated category shows 5 Likert questions by default (6 in F, because F7 is a core code
// that must stay visible). The other Likert questions are optional: each appears only after an
// earlier answer signals a reason to ask. A "signal" is an answer that is not clearly favorable:
//   favorable-worded statement: Neutral, Disagree or Strongly disagree (3, 2, 1)
//   unfavorable-worded statement (the REVERSE_CODED ones): Neutral, Agree or Strongly agree (3, 4, 5)
// Not applicable never signals. Likelihood items in F signal on interest (Likely or Very likely).

const UNFAVORABLE_WORDING = new Set(['S1', 'S2', 'B8', 'P2', 'P3', 'P5', 'H2', 'T3', 'AC2', 'CN7', 'CN12', 'AV4', 'DA5', 'CC23']);

const weak = (code: string): Condition =>
  UNFAVORABLE_WORDING.has(code)
    ? { op: 'in', q: code, value: [3, 4, 5] }
    : { op: 'in', q: code, value: [1, 2, 3] };
const strong = (code: string): Condition => ({ op: 'in', q: code, value: [4, 5] });
const anyOf = (...parts: Condition[]): Condition => (parts.length === 1 ? parts[0]! : { op: 'or', args: parts });
const allOf = (...parts: Condition[]): Condition => ({ op: 'and', args: parts });
const anyWeak = (...codes: string[]): Condition => anyOf(...codes.map(weak));
const anyStrong = (...codes: string[]): Condition => anyOf(...codes.map(strong));
const picked = (q: string, value: string): Condition => ({ op: 'includes', q, value });

const MIRROR_BASE = ['TO13', 'TO14', 'TO15', 'TO16', 'TO17'];
const OM_BASE = ['OM3', 'OM4', 'OM5', 'OM6', 'OM7'];
const F_CORE = ['F1', 'F3', 'F4', 'F5'];

/** Default (always shown to the category's audience) Likert codes per category. */
export const DEFAULT_LIKERT: Readonly<Record<string, readonly string[]>> = {
  B: ['B7', 'B14', 'B15', 'B16', 'B18', 'B19'],
  F: ['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F15', 'F20', 'F21', 'F23', 'F24', 'F25', 'F27'],
  S: ['S1', 'S2', 'S3', 'S4', 'S5', 'S11'],
  P: ['P6', 'P7', 'P9', 'P10', 'P11'],
  R: ['R1', 'R2', 'R4', 'R5', 'R6'],
  H: ['H2', 'H6', 'H7', 'H8', 'H9'],
  T: ['T2', 'T3', 'T6', 'T11', 'T13'],
  CC: ['CC12', 'CC13', 'CC14', 'CC15', 'CC16'],
  HR: ['HR1', 'HR3a', 'HR3b', 'HR3c', 'HR6'],
  TO: MIRROR_BASE,
  OM: OM_BASE,
  CH: ['CH6', 'CH10', 'CH16', 'CH17', 'CH18'],
  AC: ['AC2', 'AC3', 'AC5', 'AC6', 'AC10'],
  AN: ['AN3', 'AN4'],
  DF: ['DF5'],
  AV: ['AV1', 'AV3'],
};

/** Base items that v1 or the first pass gated, now shown by default with a Not applicable choice. */
const UNGATE = ['P6', 'P7', 'P9'];

/** Extra condition added to an optional item, on top of any gate it already has. */
const OPTIONAL_TRIGGERS: Record<string, Condition> = {
  // B digital access
  B8: allOf(HAS_DEVICE, anyWeak('B15', 'B7')),
  B9: allOf(HAS_DEVICE, anyWeak('B14', 'B18')),
  B10: allOf(HAS_DEVICE, anyWeak('B14', 'B7')),
  B11: allOf(HAS_DEVICE, anyWeak('B14', 'B16')),
  B13: allOf(HAS_DEVICE, anyWeak('B14', 'B18')),
  // F feature interest: extra features are asked of residents interested in at least one core feature
  F6: anyOf({ op: 'eq', q: 'A4', value: 'yes' }, anyStrong(...F_CORE)),
  F12: anyStrong('F1', 'F5'),
  F13: anyStrong('F1', 'F5'),
  F14: anyStrong(...F_CORE),
  // S service access
  S6: anyWeak('S3', 'S5'),
  S7: anyWeak('S2', 'S4'),
  S8: anyWeak('S3', 'S5'),
  S9: anyWeak('S1', 'S2'),
  S10: anyWeak('S1', 'S2', 'S3', 'S4', 'S5'),
  // P permits
  P2: allOf(HAS_P1, anyWeak('P6', 'P7')),
  P3: allOf(HAS_P1, anyWeak('P6', 'P7')),
  P8: allOf(
    anyOf(picked('P1', 'deliveries'), picked('P1', 'drivers')),
    anyWeak('P7'),
  ),
  P12: allOf({ op: 'eq', q: 'A5', value: 'yes' }, anyWeak('P5')),
  // R privacy
  R7: anyWeak('R6', 'R2'),
  R8: anyStrong('R1'),
  R9: anyWeak('R1'),
  R12: anyWeak('R2', 'R6'),
  R13: anyStrong('R1', 'R5'),
  // H homeowner set
  H13: allOf(HOMEOWNER, anyWeak('H2', 'H6')),
  // T tenant set
  T10: allOf(TENANT, anyWeak('T6', 'T13')),
  T12: allOf(TENANT, picked('T1', 'move_in_clearance')),
  T14: allOf(TENANT, anyWeak('T3', 'T6')),
  T15: allOf(TENANT, anyWeak('T2')),
  T16: allOf(TENANT, anyOf(weak('T3'), picked('T1', 'owner_docs_needed'))),
  // CC community concerns
  CC17: anyOf(picked('CC1', 'pets'), weak('CC16')),
  CC18: anyOf(picked('CC1', 'construction'), weak('CC14')),
  CC19: anyOf(picked('CC1', 'visitors'), weak('CC15')),
  // HR house rules, by area
  HR2a: anyOf(weak('HR1'), picked('CC1', 'noise')),
  HR2b: anyOf(weak('HR1'), picked('CC1', 'parking')),
  HR2c: anyOf(weak('HR1'), picked('CC1', 'construction'), { op: 'eq', q: 'A5', value: 'yes' }),
  HR2d: anyOf(weak('HR1'), HAS_P1, picked('CC1', 'visitors')),
  HR2e: anyOf(weak('HR1'), picked('CC1', 'pets')),
  // TO and OM: the three optional shared statements use the same rule for both groups
  TO12: allOf(TENANT, anyOf(NOT_FULLY_ORIENTED, weak('TO14'))),
  TO18: allOf(TENANT, anyWeak(...MIRROR_BASE)),
  TO19: allOf(TENANT, anyWeak(...MIRROR_BASE)),
  TO20: allOf(TENANT, anyWeak(...MIRROR_BASE)),
  OM8: allOf(RENTS_OUT, anyWeak(...OM_BASE)),
  OM9: allOf(RENTS_OUT, anyWeak(...OM_BASE)),
  OM10: allOf(RENTS_OUT, anyWeak(...OM_BASE)),
  OM11: allOf(RENTS_OUT, anyOf({ op: 'in', q: 'OM1', value: ['sometimes', 'never'] }, weak('OM7'))),
  OM12: allOf(RENTS_OUT, anyOf({ op: 'in', q: 'OM1', value: ['sometimes', 'never'] }, weak('OM4'))),
  // CH channels
  CH21: anyWeak('CH6', 'CH16'),
  CH22: anyWeak('CH10', 'CH18'),
  CH23: anyWeak('CH10', 'CH17'),
  // AC accessibility
  AC7: anyOf(strong('AC3'), picked('AC1', 'difficulty_seeing'), picked('AC1', 'difficulty_reading_forms')),
  AC8: anyOf(strong('AC3'), picked('AC1', 'difficulty_seeing')),
  AC9: anyOf(strong('AC3'), picked('AC1', 'difficulty_seeing')),
  AC11: anyWeak('AC6'),
  AC13: anyWeak('AC5'),
};

/** Optional items that keep only their own earlier gate (the gate already depends on an earlier answer). */
const OPTIONAL_BY_EXISTING_GATE = ['H3', 'P5', 'TO4', 'CC9', 'CC10', 'CH19', 'CH20'];
/** Optional items added with the gap analysis. Each carries its own gate on an earlier answer. */
const OPTIONAL_NEW = [
  'AM10', 'AM14', 'AN13', 'AC14', 'AC15', 'AV4', 'CC24', 'CN13', 'DA5', 'DF6', 'DF7',
  'F16', 'F17', 'F18', 'F19', 'F22', 'F26', 'F28', 'F29', 'F30', 'F31', 'NT3', 'R16', 'SC2',
];
export const OPTIONAL_LIKERT: readonly string[] = [
  ...Object.keys(OPTIONAL_TRIGGERS),
  ...OPTIONAL_BY_EXISTING_GATE,
  ...OPTIONAL_NEW,
];

function applyDefaultAndOptional(questions: QuestionDef[]): QuestionDef[] {
  const out = questions.map((q) => {
    const copy: QuestionDef = { ...q };
    if (UNGATE.includes(copy.code)) {
      delete copy.showWhen;
      delete copy.skipCode;
      copy.allowNA = true;
    }
    const trigger = OPTIONAL_TRIGGERS[copy.code];
    if (trigger) {
      const sameGate =
        copy.showWhen && trigger.op === 'and' && JSON.stringify(trigger.args[0]) === JSON.stringify(copy.showWhen);
      copy.showWhen = copy.showWhen && !sameGate ? allOf(copy.showWhen, trigger) : trigger;
      copy.skipCode = NS;
    }
    return copy;
  });

  // A condition may only read earlier questions. Move an optional item to just after the last
  // question it reads, within its own step.
  for (let pass = 0; pass < out.length; pass += 1) {
    let moved = false;
    for (let i = 0; i < out.length; i += 1) {
      const q = out[i]!;
      const refs = Array.from(conditionRefs(q.showWhen));
      let last = -1;
      for (const ref of refs) {
        const at = out.findIndex((x) => x.code === ref);
        if (at > last) last = at;
      }
      if (last > i && out[last]!.stepId === q.stepId) {
        out.splice(i, 1);
        out.splice(last, 0, q);
        moved = true;
        break;
      }
    }
    if (!moved) break;
  }
  return out;
}

// ---- build -----------------------------------------------------------------------------------

/** Fix up v1 questions that need a skip code so every hidden question stores a value. */
function carryOver(q: QuestionDef): QuestionDef {
  const copy: QuestionDef = structuredClone(q);
  // Sensitive items move to the accessibility step near the end. Problems move before features.
  if (['A4', 'AC1', 'AC1_other', 'F6'].includes(copy.code)) copy.stepId = 's12';
  if (copy.code === 'F6') copy.review = { code: 'F', title: 'Feature interest' };
  if (['O1', 'O2', 'O3'].includes(copy.code)) copy.stepId = 's26';
  // F2 is restored in this revision: the panel asked for closure permits and notices.
  if (copy.code === 'F2') {
    copy.text = 'How likely are you to use a website to ask for permission to hold an event that closes the street?';
  }
  // F8: ten answers, in build order. The wording of "requests" now includes complaints.
  if (copy.code === 'F8') {
    const byId = new Map((copy.options ?? []).map((o) => [o.id, o]));
    const keep = (id: string, patch: Partial<OptionDef> = {}): OptionDef => ({ ...byId.get(id)!, ...patch });
    copy.options = [
      keep('pre_registration'),
      keep('forms'),
      keep('registration'),
      keep('requests', { label: 'Online requests and complaints with status tracking' }),
      { id: 'construction', label: 'Construction permits, worker IDs, and work permits' },
      { id: 'amenity', label: 'Amenity reservations' },
      keep('closure', { label: 'Street closure permits and notices' }),
      keep('accessible'),
      { id: 'printable', label: 'Printable copies of my forms' },
      keep('none_of_these'),
    ];
  }
  if (copy.code === 'F9') {
    const options = copy.options ?? [];
    const at = options.findIndex((o) => o.id === 'nothing_would_stop_me');
    options.splice(
      at,
      0,
      { id: 'no_printer', label: 'I do not have a printer or a way to print' },
      { id: 'paper_signature', label: 'My paperwork needs a paper signature or thumbmark' },
      { id: 'wrongful_rejection', label: 'I worry an automatic check could wrongly reject my documents' },
      { id: 'prefer_person', label: 'I would rather deal with a person' },
    );
    copy.options = options;
  }
  if (copy.code === 'H1') {
    const options = copy.options ?? [];
    options.splice(
      options.findIndex((o) => o.id === 'none'),
      0,
      { id: 'amenity', label: 'Amenity reservation' },
      { id: 'worker_id_permit', label: 'Worker ID or work permit' },
      { id: 'inspection_refund', label: 'Inspection or bond refund' },
      { id: 'closure_permit', label: 'Street or event closure permit' },
    );
    copy.options = options;
  }
  if (copy.code === 'T1') {
    const options = copy.options ?? [];
    options.splice(
      options.findIndex((o) => o.id === 'none'),
      0,
      { id: 'amenity', label: 'Amenity reservation' },
      { id: 'owner_approval_permit', label: "Permit that needed the owner's approval" },
    );
    copy.options = options;
  }
  if (copy.code === 'O1') {
    copy.categories = [
      ...(copy.categories ?? []),
      ...O1_V2_EXTRA_CATEGORIES.map((c) => ({ id: c.id, label: c.label, items: [...c.items] })),
    ];
  }
  if (copy.showWhen && copy.skipCode === undefined) copy.skipCode = NS;
  if (copy.code === 'H3') delete copy.skipCodeWhen;
  return copy;
}

function build(): Instrument {
  const base = structuredClone(DEFAULT_INSTRUMENT);

  const questions: QuestionDef[] = [];
  // The v1 closure step (C1 to C3, step 9) stays retired. The new CL section replaces it, and F2 is restored.
  base.steps = base.steps.filter((step) => step.id !== 's9');
  base.questions = base.questions.filter((q) => q.stepId !== 's9');
  // Order follows the adviser's guidance and the Harvard question-wording tips:
  //  1. who you are (profile and screening),
  //  2. how things are done now (current process),
  //  3. the problems residents face,
  //  4. what the system should include (digital readiness, then features),
  //  5. personal or sensitive items last (ID and privacy, accessibility needs, interview contact).
  // A step used here must exist in the base instrument or in newSteps.
  const order = [
    's1', 's2',
    's7', 's8', 's19', 's21', 's20', 's23', 's22', 's18', 's11', 's16', 's17',
    's14', 's15', 's26',
    's3', 's4', 's5', 's6', 's24', 's25',
    's10', 's12', 's13',
  ];

  const steps: StepDef[] = order.map((id) => newSteps[id] ?? structuredClone(base.steps.find((s) => s.id === id)!));
  // The open problem questions moved to s26, so the last step is only the interview invitation.
  const lastStep = steps.find((st) => st.id === 's13')!;
  lastStep.title = 'Follow-up interview';
  lastStep.subtitle = 'The last step: you may leave your contact details if you are open to a short interview.';
  lastStep.notes = [{ kind: 'intro', text: 'This is optional. We will use your contact details only to arrange the interview.' }];
  // Feature cards go above the first feature interest question so F7 and FN1 to FN13 refer to a visible list.
  const featureStep = steps.find((st) => st.id === 's5')!;
  featureStep.notes = [
    ...(featureStep.notes ?? []),
    {
      kind: 'intro',
      text: ['Feature cards. Each question below refers to one of these features:', ...FEATURE_CARDS.map(([name, text]) => `${name}: ${text}`)].join('\n'),
    },
  ];

  // A7 and A8 are feature flagged in v1; both are carried over as they are.
  for (const q of base.questions) {
    questions.push(carryOver(q));
    if (q.code === 'A5') questions.push(A5B);
    if (q.code === 'AC1_other') questions.push(...additions.s1!);
  }
  const insertAfter: Record<string, string> = {
    s2: 'A11',
    s4: 'B9',
    s5: 'F5',
    s6: 'F10',
    s7: 'S3',
    s8: 'P5',
    s10: 'R3',
    s11: 'T4',
    s12: 'AC4',
  };
  for (const [stepId, afterCode] of Object.entries(insertAfter)) {
    const index = questions.findIndex((q) => q.code === afterCode);
    questions.splice(index + 1, 0, ...additions[stepId]!);
  }
  for (const stepId of ['s14', 's15', 's16', 's17', 's18', 's19', 's20', 's21', 's22', 's23', 's24', 's25']) {
    questions.push(...additions[stepId]!);
  }

  // The accessibility needs questions on s12 follow the v1 age rule. A4, AC1 and F6 keep their own rules.
  questions.forEach((q, index) => {
    if (q.stepId !== 's12' || !q.code.startsWith('AC') || q.code.startsWith('AC1_') || q.code === 'AC1') return;
    // AC2 to AC4 already carry their rule from v1.
    if (['AC2', 'AC3', 'AC4'].includes(q.code)) return;
    const showWhen: Condition = q.showWhen ? { op: 'and', args: [ACCESS_NEED, q.showWhen] } : ACCESS_NEED;
    questions[index] = { ...q, showWhen, skipCode: q.skipCode ?? NS };
  });

  const instrument: Instrument = {
    version: 'v2',
    status: 'draft',
    title: 'Resident Needs Assessment (draft v2)',
    steps,
    // Same rule as v1: nothing about HOA service access, ID registration, or the homeowner and
    // tenant experience is asked of someone who has never done an HOA transaction. v2 extends it to
    // household members who leave HOA matters to someone else (A14) and to the experience items listed
    // in EXPERIENCE_ITEMS.
    questions: applyDefaultAndOptional(questions)
      .map((q) => gateByTransaction(q, NS))
      .map(gateGeneralResident),
    baseVersion: base.version,
  };
  // Plain-language rewording (survey/rewordsV2.ts) and objective codes (survey/objectives.ts).
  instrument.questions = instrument.questions.map((q) => {
    const objective = QUESTION_OBJECTIVES[q.code];
    const reword = REWORDS_V2[q.code];
    const next: QuestionDef = objective ? { ...q, objective } : { ...q };
    if (reword) {
      if (reword.text) next.text = reword.text;
      if (reword.subtitle) next.subtitle = reword.subtitle;
      if (reword.options && next.options) {
        next.options = next.options.map((o) => (reword.options![o.id] ? { ...o, label: reword.options![o.id]! } : o));
      }
    }
    return next;
  });
  return sortQuestionsByStep(instrument);
}

export const DRAFT_INSTRUMENT_V2: Instrument = build();
export const DRAFT_VERSION = 'v2';

// ---- analysis notes that travel with the draft ------------------------------------------------

/**
 * Statements where a higher score is the less favorable answer. Flip these before combining them
 * with positively worded items. B8, S1, S2, P2, P3, P5, H2, T3 and AC2 are carried over from v1
 * unchanged. R9 is a preference for in-person ID checks, so it runs against online adoption. CN7,
 * CN12, AV4, DA5 and CC23 are new negatively worded items.
 */
export const REVERSE_CODED: readonly string[] = [
  'B8',
  'S1',
  'S2',
  'P2',
  'P3',
  'P5',
  'H2',
  'T3',
  'AC2',
  'R9',
  'CN7',
  'CN12',
  'AV4',
  'DA5',
  'CC23',
];

/** Written in the plan but not built, and why. */
export const BLOCKED_ITEMS: ReadonlyArray<{ code: string; reason: string }> = [
  {
    code: 'HR5',
    reason: 'Three scenario knowledge checks must be written from the actual house rules document, which has not been supplied.',
  },
  {
    code: 'CH9b',
    reason: 'Needs a real announcement posted in the past month, confirmed by a proponent who lives in the subdivision.',
  },
];

/** Items from docs/draft-likert-items.md that were merged away or dropped, and why. */
export const DROPPED_ITEMS: ReadonlyArray<{ code: string; reason: string }> = [
  { code: 'B12', reason: 'Removed as unnecessary. R1 and F4 already cover comfort with uploading an ID photo.' },
  { code: 'B17', reason: 'Removed as unnecessary. Replaced by B18, which asks whether the resident sees important notices.' },
  { code: 'C1 to C14 (step 9)', reason: 'Replaced by the new CL section (CL1 to CL10). F2 and the F8 closure choice are restored.' },
  { code: 'H5', reason: 'Same construct as HR1 and HR2 (knowing the rules).' },
  { code: 'T5', reason: 'Same construct as TO1 to TO4 (orientation).' },
  { code: 'T7', reason: 'Covered by the shared mirror statement on forms and permits for a rented unit (TO15, OM5).' },
  { code: 'T8', reason: 'Covered by the shared mirror statements on reaching each other and on signatures (TO13, TO16).' },
  { code: 'T9', reason: 'Covered by the shared mirror statements on equal treatment (TO18, TO19).' },
  { code: 'H12', reason: 'Duplicates the resolved and satisfied follow-ups in CC.' },
  { code: 'R10', reason: 'Duplicates R2 (trust that only authorized people see the ID) and has no distinct feature.' },
  { code: 'R11', reason: 'No concrete feature yet. Revisit if a data deletion request feature is adopted.' },
  { code: 'AC12', reason: 'No concrete feature; covered by AC3 and AC7 to AC9.' },
  { code: 'F13 (recommend)', reason: 'Recommendation intent does not lead to a feature. The F13 code is reused for phone reminders.' },
];
