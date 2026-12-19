/**
 * Needs-assessment schema, specification v2.
 * Block, lot, street, exact age, and any respondent identifier are not fields.
 */

export type AgreementScore = 1 | 2 | 3 | 4 | 5;
/** Gated item the respondent was not asked. Not a scale answer. */
export type NotShown = 'not_shown';
/** Scale item the respondent marked as not applicable to them. Left out of scores. */
export type NotApplicable = 'not_applicable';
export type LikelihoodScore = 1 | 2 | 3 | 4 | 5;

export interface SurveyAnswers {
  A1: 1 | 2 | 3 | 4 | 5 | 6;
  A2:
    | 'Phase 1'
    | 'Phase 2'
    | 'Phase 3'
    | 'Phase 4 Heights'
    | 'Phase 5 Highlands'
    | 'Phase 6 Eastgrove';
  A3: '1' | '2' | '3' | '4' | '5' | '6+' | 'No one lives in the unit right now';
  A4: 'yes' | 'no' | 'prefer_not_to_say';
  /** Shown on Screen 2, under A4, only when A4 is yes. */
  AC1?: string[];
  AC1_other?: string;
  A5: 'yes' | 'no';
  A6: '18-24' | '25-34' | '35-44' | '45-54' | '55-64' | '65+' | 'prefer_not_to_say';
  A7: 'female' | 'male' | 'prefer_not_to_say';
  A8: 'single' | 'married' | 'living_with_partner' | 'widowed' | 'separated' | 'prefer_not_to_say';
  A10: 'i_do' | 'household_member' | 'caregiver_or_rep' | 'owner_or_landlord' | 'it_varies';
  A11: 'walk_in' | 'phone' | 'facebook' | 'email_or_website' | 'through_neighbor_or_officer' | 'no_transaction_yet';

  B1: string[];
  /** 99 when R-B1 skips the item because B1 is "None of these". */
  B2?: 'android' | 'ios' | 'other' | 'no_smartphone' | 99;
  B3: 'wifi_broadband' | 'prepaid_mobile' | 'postpaid_mobile' | 'both' | 'no_regular_internet';
  B4: 'several_times_a_day' | 'about_once_a_day' | 'few_times_a_week' | 'about_once_a_week_or_less' | 'rarely_or_never';
  B5: 'weekly_or_more' | 'few_times_a_month' | 'few_times_a_year' | 'never';
  B6: 'none' | 'under_100' | '100_299' | '300_499' | '500_999' | '1000_1999' | '2000_plus' | 'not_sure';
  B7: AgreementScore | NotApplicable;
  /** `not_shown` when B1 is None of these and the item is skipped. */
  B8: AgreementScore | NotShown;
  B9: AgreementScore | NotShown;

  F1: LikelihoodScore;
  F2: LikelihoodScore;
  F3: LikelihoodScore;
  F4: LikelihoodScore;
  F5: LikelihoodScore;
  F6: LikelihoodScore;
  F7: AgreementScore;
  F8: string[];
  F9: string[];
  F10?: string;

  S1: AgreementScore | NotApplicable;
  S2: AgreementScore | NotApplicable;
  S3: AgreementScore | NotApplicable;

  P1: string[];
  /** Present as 1–5, or `not_shown` when P1 is None of these. */
  P2?: AgreementScore | NotApplicable | NotShown;
  P3?: AgreementScore | NotApplicable | NotShown;
  P4?: number;
  P5?: AgreementScore;

  C1: 'requested' | 'affected' | 'both' | 'neither';
  C2: AgreementScore | NotApplicable;
  C3: AgreementScore | NotApplicable;

  R1: AgreementScore;
  R2: AgreementScore;
  R3: 'deleted_after_verification' | 'kept_while_resident' | 'no_preference' | 'not_sure';

  H1?: string[];
  H2?: AgreementScore | NotApplicable;
  /** Present as 1–5, or `not_shown` when H1 has no tenant registration. */
  H3?: AgreementScore | NotShown;
  H4?: string;

  T1?: string[];
  T2?: AgreementScore | NotApplicable;
  T3?: AgreementScore | NotApplicable;
  T4?: string;

  AC2: AgreementScore | NotApplicable;
  AC3: AgreementScore | NotApplicable;
  AC4: 'the_person_themselves' | 'family_member' | 'caregiver_or_rep' | 'not_applicable';

  O1: string[];
  O1_other?: string;
  O1Details?: O1Details;
  O2?: string;
  /** Problems the household faces in the community that are not about the HOA. */
  O3?: string;
  /** Interest flag only. No contact details. Never joined to interviewInterest. */
  IV1: 'yes' | 'no';
}

export interface O1Details {
  water_supply?: string[];
  water_supply_other?: string;
  electricity_power?: string[];
  electricity_power_other?: string;
  garbage_collection?: string[];
  garbage_collection_other?: string;
  street_lights?: string[];
  street_lights_other?: string;
  roads_drainage?: string[];
  roads_drainage_other?: string;
  noise_curfew?: string[];
  noise_curfew_other?: string;
  parking?: string[];
  parking_other?: string;
  security_patrol?: string[];
  security_patrol_other?: string;
  renovation_permits?: string[];
  renovation_permits_other?: string;
  pet_animal?: string[];
  pet_animal_other?: string;
  facilities_amenities?: string[];
  facilities_amenities_other?: string;
  neighbor_disputes?: string[];
  neighbor_disputes_other?: string;
  /** Draft v2 only. */
  street_event_closures?: string[];
  street_event_closures_other?: string;
}

export interface SurveyResponseDocument {
  responseId: string;
  submittedDate: string;
  status: 'complete' | 'partial';
  lastStepReached: number;
  deviceClass: 'phone' | 'computer';
  answers: Partial<SurveyAnswers>;
  /** Published instrument id at submit time (see survey/instrument.ts). */
  instrumentVersion?: string;
  /** Proof of consent; absent on responses sent before it was recorded. */
  consentGiven?: true;
  consentNoticeVersion?: string;
  /**
   * Not currently written. Average Completion Time needs a real start timestamp
   * captured when the resident begins the survey — do not invent durations from
   * submittedDate alone. See docs/ADMIN_ACCESS_DECISIONS.md §9.
   */
  // startedAt?: string;
}

export type InterviewContactStatus =
  | 'not_contacted'
  | 'pending_confirmation'
  | 'confirmed'
  | 'withdrawn';

export interface InterviewNote {
  id: string;
  text: string;
  at: string;
  byUid: string;
  byName: string;
}

/** Separate from SurveyResponseDocument. No response ID, no survey answers. */
export interface InterviewInvitation {
  email: string;
  interviewFormat: 'Online' | 'Face-to-face';
  /** Exact interview date the resident picked (YYYY-MM-DD). Older invites have only preferredDays. */
  preferredDate?: string;
  /** Exact start time the resident picked (24-hour HH:mm). */
  preferredClock?: string;
  /** Weekday of preferredDate, or the weekdays chosen on older invites. */
  preferredDays: string[];
  /** Part of day of preferredClock, or the bucket chosen on older invites. */
  preferredTime: 'Morning' | 'Afternoon' | 'Evening' | 'Other';
  preferredTimeOther?: string; // older invites: free-text time when preferredTime === 'Other'
  submittedAt: string; // server timestamp (ISO or Firestore Timestamp serialized)
  /** Outreach pipeline — never joined to anonymous survey answers. */
  contactStatus: InterviewContactStatus;
  /** Set when contactStatus moves to confirmed. */
  confirmedDateTime?: string;
  notes?: InterviewNote[];
}

export type InquiryStatus = 'new' | 'in_progress' | 'resolved';

export interface InquiryDocument {
  name?: string;
  email: string;
  message: string;
  status: InquiryStatus;
  createdAt?: string;
}
