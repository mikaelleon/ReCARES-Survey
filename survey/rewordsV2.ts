/**
 * Improved wording for draft v2 survey questions.
 * Only questions with a real wording problem are listed. Codes, types,
 * option ids, option order and scales are never changed here.
 */
export interface Reword {
  text?: string; // new question text
  subtitle?: string; // new or replaced help line
  options?: Record<string, string>; // option id -> new label
  why: string; // one short sentence: which rule it fixes
  splitCandidate?: boolean; // true if it would be better as two questions
}

export const REWORDS_V2: Record<string, Reword> = {
  // ---- Section A: about you ----
  A4: {
    text: 'Right now, does anyone in your household, including you, have a disability or a condition that limits movement?',
    why: 'Adds a time frame (right now) and plain words.',
  },
  A5: {
    text: 'In the past 12 months, did outside workers come into the subdivision to repair, renovate, or build something for your household?',
    why: 'Shorter sentence with one idea.',
  },
  A7: {
    text: 'What is your sex?',
    why: 'Complete question instead of a bare label.',
  },
  A8: {
    text: 'What is your civil status?',
    why: 'Complete question instead of a bare label.',
  },
  A14: {
    text: 'Who usually deals with the HOA for your household?',
    subtitle: 'For example: forms, permits, payments, or requests.',
    options: {
      myself: 'I handle these myself',
      shared: 'I share this with someone else in the household',
      someone_else: 'Someone else in the household does',
    },
    why: 'Shorter, one idea, and the Yes/No labels did not fit a "who" question.',
  },

  // ---- Section B: devices and internet ----
  B3: {
    options: {
      postpaid_mobile: 'Mobile data plan billed monthly (postpaid)',
    },
    why: 'Postpaid is jargon, so it is explained.',
  },
  B4: {
    text: 'In the past 3 months, how often did you go online?',
    why: 'Adds a time frame.',
  },
  B5: {
    text: 'In the past 12 months, how often did you send forms, book, or order things online?',
    why: 'Adds a time frame and simpler words.',
  },
  B16: {
    text: 'I feel safe sending forms or making payments online.',
    why: '"Transactions" is vague, so it is replaced with concrete examples.',
  },
  B19: {
    text: 'I can open and save a document file, such as a form, on my phone.',
    why: 'Removes the technical term PDF.',
  },

  // ---- Section F: features ----
  F1: {
    text: 'How likely are you to register your visitors or workers online before they arrive?',
    subtitle: 'They would get a temporary pass to show at the gate.',
    why: 'Removes jargon (pre-registration) and moves the pass into a help line.',
  },
  F4: {
    text: 'How likely are you to register online by sending a photo of your valid ID?',
    subtitle: 'The HOA Board would check the photo.',
    why: 'One idea in the question; verification step moved to a help line.',
  },
  F5: {
    text: 'How likely are you to send a request or concern to the HOA online?',
    subtitle: 'You could also see the status of your request online.',
    why: 'Double-barreled (send and track), so tracking moved to a help line.',
    splitCandidate: true,
  },
  F6: {
    text: 'How likely are you to use a version of the website that is made to be easier to see and use?',
    subtitle: 'For example, if you have poor eyesight or use a small screen.',
    why: 'Describes the need, not interface details like text size or contrast.',
  },
  F8: {
    options: {
      pre_registration: 'Registering visitors and workers online before they arrive',
      registration: 'Online registration with a photo of your ID',
      accessible: 'A version of the website that is easier to see and use',
    },
    why: 'Removes jargon and describes accessibility by the need it meets.',
  },
  F9: {
    options: {
      wrongful_rejection: 'I worry a computer check could wrongly reject my documents',
    },
    why: 'Replaces "automatic check" jargon with plain words.',
  },
  F13: {
    text: 'How likely are you to use text message reminders about HOA rules and notices?',
    why: '"Phone reminders" was vague (call, text, or app).',
  },
  F14: {
    text: 'How likely are you to use a website to apply for papers you need from the HOA?',
    subtitle: 'Examples: clearance, renovation permit, or vehicle sticker.',
    why: 'Double-barreled list turned into one umbrella idea with examples.',
    splitCandidate: true,
  },
  F15: {
    text: 'How likely are you to use a website to reserve an amenity?',
    subtitle: 'You could see which dates are open.',
    why: 'Double-barreled (reserve and see dates); availability is covered by F27.',
  },
  F16: {
    text: 'How likely are you to get proof of your booking from the website, as a download or printout?',
    subtitle: 'The proof shows your booking and what you paid.',
    why: 'One idea (proof of booking); payment detail moved to a help line.',
  },
  F17: {
    text: 'How likely are you to submit your construction permit documents online?',
    subtitle: 'A checklist would show you what is missing.',
    why: 'Double-barreled (submit and checklist), so checklist moved to a help line.',
  },
  F18: {
    text: 'How likely are you to use a website to apply for IDs and permits for your workers?',
    subtitle: 'This includes worker IDs and work or overtime permits.',
    why: 'Bundled items turned into one idea with examples.',
    splitCandidate: true,
  },
  F19: {
    text: 'How likely are you to receive notices of street closures by text message or website?',
    subtitle: 'The notice would also suggest another route.',
    why: 'Double-barreled (notice and route), so route moved to a help line.',
    splitCandidate: true,
  },
  F24: {
    text: 'How likely are you to read HOA announcements on one official page of the website?',
    subtitle: 'The announcements would be grouped by topic.',
    why: 'One idea in the question; sorting moved to a help line.',
  },
  F25: {
    text: 'How likely are you to use an online community calendar of HOA events?',
    subtitle: 'It would show assemblies, clubhouse events, and approved street closures.',
    why: 'Long list moved into a help line.',
  },
  F26: {
    text: 'How likely are you to use an online notice for a general assembly where you can say if you will attend?',
    subtitle: 'It would also show the agenda and let you name someone to attend for you.',
    why: 'Double-barreled (attend reply and representative), so extras moved to a help line.',
    splitCandidate: true,
  },
  F28: {
    text: 'How likely are you to choose which kinds of HOA notices you receive?',
    subtitle: 'You could also choose whether they come by text, email, or website.',
    why: 'Double-barreled (topics and channels), so channels moved to a help line.',
    splitCandidate: true,
  },
  F30: {
    text: 'How likely are you to search the website for HOA rules and official decisions of the Board?',
    subtitle: 'This also includes circulars, which are official letters to residents.',
    why: 'Removes jargon (circulars, resolutions).',
  },

  // ---- Feature importance ----
  FN1: {
    text: 'How important is this feature to you or your household? Feature: Registering visitors and workers online before they arrive.',
    why: 'Removes the jargon "pre-registration".',
  },
  FN3: {
    text: 'How important is this feature to you or your household? Feature: Online registration with a photo of your ID.',
    why: 'Plain wording, matches F8.',
  },
  FN10: {
    text: 'How important is this feature to you or your household? Feature: A computer check of your form or ID photo before an HOA person reviews it.',
    why: 'Removes the jargon "automatic check".',
  },
  FN11: {
    text: 'How important is this feature to you or your household? Feature: Letting a representative use the website for you.',
    why: 'Removes vague, jargon-like "representative access".',
  },
  FN12: {
    text: 'How important is this feature to you or your household? Feature: Booking a time online for steps done at the office.',
    why: 'Plain wording instead of "appointment slots".',
  },
  FN13: {
    text: 'How important is this feature to you or your household? Feature: A version of the website that is easier to see and use.',
    why: 'Describes the need, not the term "accessible".',
  },
  FN14: {
    text: 'Which of these would you not want to use? Select up to 3.',
    options: {
      pre_registration: 'Registering visitors and workers online before they arrive',
      registration: 'Online registration with a photo of your ID',
      auto_check: 'A computer check of your form or ID photo before an HOA person reviews it',
      representative: 'Letting a representative use the website for you',
      appointments: 'Booking a time online for steps done at the office',
      accessible: 'A version of the website that is easier to see and use',
    },
    why: 'Removes the double ask ("not use or prefer not to have") and jargon; matches FN labels.',
  },

  // ---- Service ----
  S11: {
    text: 'The set days when HOA documents are released and signed fit my schedule.',
    why: 'Double-barreled; kept the one idea about schedule fit.',
  },

  // ---- Gate / visitors ----
  P4: {
    text: 'In the past 3 months, about how many minutes did a typical wait at the gate take for the people you brought in?',
    why: 'Adds a time frame and says whose wait is meant.',
  },
  P10: {
    text: 'Gate guards check visitors the same way every time.',
    why: '"Consistently" was a vague word.',
  },

  // ---- Amenities ----
  AM2: {
    text: 'In the past 12 months, how did you usually make a reservation?',
    why: 'Adds a time frame.',
  },
  AM6: {
    text: 'Before my booking was confirmed, I knew what I had to pay.',
    why: 'Double-barreled and long; one idea kept.',
  },

  // ---- Announcements ----
  AN5: {
    options: {
      circulars: 'Official letters, rules, and Board decisions',
    },
    why: 'Removes jargon (circulars, resolutions).',
  },
  AN6: {
    text: 'Thinking of the most recent HOA general assembly, did you attend it?',
    why: 'Gives a clear reference point.',
  },
  AN7: {
    text: 'Before the most recent general assembly, I knew the date, time, place, and topics to be discussed.',
    why: 'Plain words instead of venue and agenda.',
  },
  AN8: {
    text: 'If I could not attend a general assembly, I would want to choose someone to attend for me, using the website.',
    why: 'Removes "authorized representative".',
  },
  AN10: {
    text: 'In the past 12 months, how many times did you find an amenity reserved or closed when you wanted to use it, without being told beforehand?',
    why: 'Simpler sentence.',
  },

  // ---- Forms ----
  DF4: {
    text: 'In the past 12 months, how many times did you have to redo a form because of missing or wrong information?',
    why: 'Question stem now matches the frequency answer choices and has a time frame.',
  },

  // ---- Automatic check ----
  AV1: {
    text: 'I am comfortable with a computer check that tells me if my form or ID photo is missing something before a person at the HOA looks at it.',
    why: 'Removes jargon "automatic check".',
  },
  AV4: {
    text: 'I worry that a computer check could wrongly reject a correct document.',
    why: 'Removes jargon; stays negatively worded.',
  },

  // ---- Representatives ----
  DA5: {
    text: 'Getting a signed letter that allows my representative to act for me takes too much effort.',
    why: 'Plain words for "authorization letter"; stays negatively worded.',
  },

  // ---- ID and data ----
  R2: {
    text: 'I trust that only HOA staff who need to see my ID would be able to see it.',
    why: 'Removes "authorized personnel" jargon.',
  },
  R3: {
    text: 'After my ID has been checked, how long should it be kept?',
    options: {
      deleted_after_verification: 'Deleted right after it is checked',
    },
    why: 'Removes the word "verification".',
  },
  R4: {
    text: 'I understand why the HOA needs to check my ID.',
    why: 'Removes the word "verify".',
  },
  R8: {
    text: 'I am willing to wait for the HOA Board to check my registration.',
    why: 'Removes the word "verify".',
  },
  R13: {
    text: 'I am comfortable receiving the result of my ID check by text message or email.',
    why: 'Removes the word "verification".',
  },

  // ---- Transactions ----
  H3: {
    text: 'Getting my tenant registered or approved with the HOA is easy.',
    why: '"Authorizing" was jargon.',
  },

  // ---- Concerns ----
  CC4: {
    text: 'In the past 12 months, did you report this concern to anyone?',
    why: 'Adds a time frame.',
  },

  // ---- Tenant orientation ----
  TO1: {
    text: 'Before you moved in, did the owner of your unit explain the subdivision rules to you?',
    why: '"Orient" was jargon.',
  },
  TO2: {
    text: 'How did the owner explain the rules? Select all that apply.',
    why: '"How was it done?" was vague.',
  },
  TO5: {
    text: 'Did anyone else explain the rules to you? Select all that apply.',
    why: '"Orient" was jargon.',
  },
  TO7: {
    text: 'Since you moved in, did you learn a rule only after a warning, notice, or complaint?',
    why: 'Adds a time frame.',
  },
  TO8: {
    text: 'Since you moved in, did you ever break a rule without knowing it?',
    why: 'Adds a time frame.',
  },
  TO9: {
    text: 'What would have helped you learn the rules sooner? Select all that apply.',
    why: '"What would have helped?" was vague.',
  },
  TO10: {
    text: 'Has the HOA ever given you the rules directly?',
    subtitle: 'This includes asking you to sign or confirm that you received them.',
    why: 'Double-barreled; "acknowledge" moved to a help line in plain words.',
    splitCandidate: true,
  },

  // ---- Owner orientation ----
  OM1: {
    text: 'When you take in a new tenant, how often do you explain the subdivision rules to them?',
    why: 'Adds a reference frame and removes jargon "orient".',
  },
  OM2: {
    text: 'How do you explain the rules to them? Select all that apply.',
    why: '"Orient" was jargon.',
  },

  // ---- Channels ----
  CH1: {
    text: 'Do you know that the HOA has a Facebook account?',
    why: '"Are you aware" is stiff; plain words.',
  },
  CH2: {
    text: 'Do you know that the HOA has a website?',
    why: '"Are you aware" is stiff; plain words.',
  },
  CH5: {
    text: 'In the past 3 months, how often did you check HOA announcements?',
    why: 'Adds a time frame.',
  },
  CH12: {
    text: 'How would you check whether an announcement is official?',
    why: '"How would you check?" was vague.',
  },
  CH13: {
    text: 'In the past 12 months, did you send a message to the HOA and not get a reply?',
    options: {
      never_sent: 'I did not send any message to the HOA',
    },
    why: 'Adds a time frame; option matches it.',
  },
  CH15: {
    text: 'In the past 3 months, did you receive HOA announcements directly or through someone else?',
    why: 'Adds a time frame.',
  },

  // ---- Accessibility ----
  AC3: {
    text: 'A website that is easier to see, read, and hear would help me or someone in my household use an online form.',
    why: 'Describes the need, not interface details.',
  },
  AC7: {
    text: 'Words that are easier to read on a small screen would help me or someone in my household use an online form.',
    why: 'Describes the need, not "text size option".',
  },
  AC8: {
    text: 'Words and buttons that are easier to see for people with weak eyesight would help me or someone in my household use an online form.',
    why: 'Describes the need, not "high-contrast option".',
  },
  AC9: {
    text: 'Having the form read out loud would help me or someone in my household use an online form.',
    why: 'Describes the need, not "screen reader option".',
  },
  AC14: {
    text: 'A printed copy that is easier to read would help me or someone in my household.',
    why: 'Describes the need, not "larger text".',
  },
};
