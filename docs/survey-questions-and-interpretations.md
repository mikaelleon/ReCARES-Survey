# ReCARES survey: all questions, answers and intended interpretation

Source: draft instrument v2 (`survey/draftInstrumentV2.ts`, documented in `docs/survey-v2-question-bank.md`), per-choice meanings from `survey/optionNotes.ts` and `survey/o1Notes.ts`, and the additions and reworks in `ReCARES_Survey_Gap_Analysis_and_Additions.md` (items marked `new-v3`). The live v1 instrument is a subset, except the items listed in the last section.

**Versioning rule:** if the live v1 form is already collecting responses, do not change the wording or answer lists of the core codes F1, F3, F4, F5, F7. Apply the reworks of F8, F9, H1 and T1 only in the v2 rollout and analyze v1 and v2 responses separately for those items.

> Count note: this file now lists 320 question rows (199 from the first v2 draft plus the `new-v3` additions and A14). The totals table in `docs/survey-v2-question-bank.md` is out of date and is not used. Counted from the rows below.

## How to read

- **Intended interpretation**: what the researchers read the answers to this question as showing.
- **Per-answer meaning**: the plain-language sentence the form shows under a choice once picked (only exists for some choice questions).
- **Likert scales**: agreement or likelihood (see below). A "signal" is Neutral/Disagree/Strongly disagree on a favorably worded item, or Neutral/Agree/Strongly agree on a negatively worded one; signals unlock optional follow-ups. Likely/Very likely on F items also signals. Not applicable never signals.
- **(reverse)**: negatively worded; flip before combining scores. Items: B8, S1, S2, P2, P3, P5, H2, T3, AC2, R9, CN7, CN12, AV4, DA5, CC23.
- **Shown to**: resident types from A1: 1 owner living in unit, 2 OFW owner, 3 absentee owner, 4 household member of homeowner, 5 tenant/lessee, 6 household member of tenant.
- **General resident**: someone with no HOA transaction experience to report. That is a resident who answered "I have not done any HOA transaction" in A11, or a household member (A1 = 4 or 6) who answered "someone else in the household does" in A14. General residents skip the experience questions (see "General resident gating" at the end) and still answer awareness, interest, and preference questions.
- Hidden questions are stored as `not_shown`. "Prefer not to say" is an answer, not a blank.

### Agreement scale: what each answer means

- Strongly disagree: strongly disagrees with the statement
- Disagree: disagrees
- Neutral: neither agrees nor disagrees (counts as a "signal" that can unlock optional follow-ups)
- Agree: agrees
- Strongly agree: strongly agrees
- Not applicable: statement does not apply to the respondent; excluded from scores, never a signal

### Likelihood scale: what each answer means

- Very unlikely: would very probably not use the feature
- Unlikely: would probably not use it
- Not sure: undecided (neither interest nor rejection)
- Likely: would probably use it
- Very likely: would very probably use it


---

## Screening and profile (A)

_Steps 1 and 2. Establishes who the respondent is and decides which question sets follow. Provides the comparison groups for the whole paper (homeowner types, tenant types, owners who rent out), the sample profile, and the accessibility and worker screening flags. Likert items: none, by design._

### A1. Which best describes you?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Homeowner living in the unit; OFW homeowner; Absentee homeowner; Family or household member of a homeowner; Tenant or lessee; Family or household member of a tenant or lessee
- **Intended interpretation:** Respondent mix. Defines the comparison groups (homeowner types, tenant types) used in nearly every cross-tab; report n per group.
- **Per-answer meaning:**
  - `1`: You are a homeowner and you live in the unit.
  - `2`: You own the unit but work abroad, so you do not live in it.
  - `3`: You own the unit but live elsewhere in the Philippines.
  - `4`: You live in the unit as a family or household member of the homeowner.
  - `5`: You rent or lease the unit.
  - `6`: You live in the unit as a family or household member of the tenant.

### A3. How many people live in the unit?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** 1; 2; 3; 4; 5; 6 or more; No one lives in the unit right now
- **Intended interpretation:** Household size, and how many units have no one living in them (owners living elsewhere). Gives context for vacancy and for who actually uses HOA services.
- **Per-answer meaning:**
  - `1`: One person lives in the unit.
  - `2`: Two people live in the unit.
  - `3`: Three people live in the unit.
  - `4`: Four people live in the unit.
  - `5`: Five people live in the unit.
  - `6+`: Six or more people live in the unit.
  - `No one lives in the unit right now`: The unit is empty right now.

### A2. Which phase do you live in?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Phase 1; Phase 2; Phase 3; Phase 4 Heights; Phase 5 Highlands; Phase 6 Eastgrove
- **Intended interpretation:** Sample coverage across the six phases. Shows whether results can be read per phase and whether phase-level notices are needed.
- **Per-answer meaning:**
  - `Phase 1`: Your unit is in Phase 1.
  - `Phase 2`: Your unit is in Phase 2.
  - `Phase 3`: Your unit is in Phase 3.
  - `Phase 4 Heights`: Your unit is in Phase 4 Heights.
  - `Phase 5 Highlands`: Your unit is in Phase 5 Highlands.
  - `Phase 6 Eastgrove`: Your unit is in Phase 6 Eastgrove.

### A4. Do you or another member of your household have a disability or mobility limitation?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Yes; No; Prefer not to say
- **Intended interpretation:** Share of households with a disability or mobility limitation. Gates AC1 and is the main figure behind the accessibility finding.
- **Per-answer meaning:**
  - `yes`: You or someone in your household has a disability or mobility limitation.
  - `no`: No one in your household has a disability or mobility limitation.
  - `prefer_not_to_say`: You chose not to answer this question.

### A5. In the past 12 months, did you have construction, renovation, or repair work done that needed outside workers to enter the subdivision?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Yes; No
- **Intended interpretation:** Share of households that needed outside workers in the past year. Sizes the renovation and worker permit workload; gates P5 and P12.
- **Per-answer meaning:**
  - `yes`: Outside workers entered the subdivision for work on your home in the past 12 months.
  - `no`: No outside workers were needed for your home in the past 12 months.

### A5b. What kind of work was it? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Small repair; Renovation or addition; New construction; Installation (aircon, electrical, plumbing); Other
- **Intended interpretation:** Sizes the share of small jobs versus major jobs, because the permit chain differs by size. Sets which CN items appear.

### AC1. What kind of difficulty applies to you or the household member? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** v1
- **Shown to:** All six resident types. Condition: A4 is “Yes”
- **Possible answers:** Difficulty walking or climbing stairs; Uses a wheelchair or mobility aid; Difficulty seeing; Difficulty hearing; Difficulty reading or understanding forms; Other; Prefer not to say
- **Intended interpretation:** Kinds of difficulty reported (mobility, seeing, hearing, reading forms). Sets which accessibility features the system must prioritize.
- **Per-answer meaning:**
  - `difficulty_walking_climbing`: Walking or climbing stairs is difficult.
  - `uses_wheelchair_or_aid`: A wheelchair or mobility aid is used.
  - `difficulty_seeing`: Seeing is difficult.
  - `difficulty_hearing`: Hearing is difficult.
  - `difficulty_reading_forms`: Reading or understanding forms is difficult.
  - `prefer_not_to_say`: You chose not to answer this question.

### AC1_other. Other

- **Type:** Open text (200 characters) · **Level:** Conditional · **Source:** v1
- **Shown to:** All six resident types. Condition: AC1 includes “Other”
- **Intended interpretation:** Difficulties the list missed. Coded into themes after collection.

### A9. About how long have you been living in the subdivision?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Under 1 year; 1 to under 3 years; 3 to under 5 years; 5 to under 10 years; 10 to under 15 years; 15 years or more; Prefer not to say
- **Intended interpretation:** Length of stay. Compares newer and long-term residents on rule awareness, channel awareness and complaint reporting. Report in three buckets (under 3, 3 to 9, 10 or more years).

### A12. How long have you been renting or leasing your current unit?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Under 1 year; 1 to under 3 years; 3 to under 5 years; 5 to under 10 years; 10 to under 15 years; 15 years or more; Prefer not to say
- **Intended interpretation:** Length of current tenancy. Shows tenant turnover and how often rules and channels must reach new people.

### A13. Is your unit currently rented out to a tenant or lessee?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3)
- **Possible answers:** Yes; No; Prefer not to say
- **Intended interpretation:** Share of owners who rent out their unit. Sizes the owner-landlord group and gates the owner mirror step.

### A6. What is your age range?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** 18 to 24; 25 to 34; 35 to 44; 45 to 54; 55 to 64; 65 and above; Prefer not to say
- **Intended interpretation:** Age profile. Cross-tabbed with digital access and feature interest to show whether older residents are left out.
- **Per-answer meaning:**
  - `18-24`: You are between 18 and 24 years old.
  - `25-34`: You are between 25 and 34 years old.
  - `35-44`: You are between 35 and 44 years old.
  - `45-54`: You are between 45 and 54 years old.
  - `55-64`: You are between 55 and 64 years old.
  - `65+`: You are 65 years old or older.
  - `prefer_not_to_say`: You chose not to answer this question.

### A7. Sex

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Female; Male; Prefer not to say
- **Intended interpretation:** Sex profile of respondents (descriptive only; behind a feature flag).
- **Per-answer meaning:**
  - `female`: You identify as female.
  - `male`: You identify as male.
  - `prefer_not_to_say`: You chose not to answer this question.

### A8. Civil status

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Single; Married; Living with a partner; Widowed; Separated; Prefer not to say
- **Intended interpretation:** Civil status profile of respondents (descriptive only; behind a feature flag).
- **Per-answer meaning:**
  - `single`: You are single.
  - `married`: You are married.
  - `living_with_partner`: You live with a partner.
  - `widowed`: You are widowed.
  - `separated`: You are separated.
  - `prefer_not_to_say`: You chose not to answer this question.

### A10. Who usually handles HOA transactions for your household?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** I do; Another member of my household; A caregiver, helper, or representative; The property owner or landlord; It varies
- **Intended interpretation:** Who handles HOA transactions. Shows how common proxy use is and supports delegated or representative access. Tells the reader how to interpret household-level answers.
- **Per-answer meaning:**
  - `i_do`: You usually handle HOA transactions yourself.
  - `household_member`: Another member of your household usually handles them.
  - `caregiver_or_rep`: A caregiver, helper, or representative usually handles them.
  - `owner_or_landlord`: The property owner or landlord usually handles them.
  - `it_varies`: Who handles them changes from time to time.

### A11. Which channel do you mainly use for HOA transactions?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Walk in at the HOA office; Phone call; Facebook page or message; Email or website; Through a neighbor or HOA officer; I have not done any HOA transaction
- **Intended interpretation:** Main channel used today (office, phone, Facebook, email, through someone). Baseline for the mixed-intake and office-access problems.
- **Per-answer meaning:**
  - `walk_in`: You mainly go to the HOA office in person.
  - `phone`: You mainly call the HOA.
  - `facebook`: You mainly use the HOA Facebook page or messages.
  - `email_or_website`: You mainly use email or a website.
  - `through_neighbor_or_officer`: You mainly go through a neighbor or an HOA officer.
  - `no_transaction_yet`: You have not done any HOA transaction yet.

### A14. Do you personally deal with the HOA for your household, such as forms, permits, payments, or requests?

- **Type:** Single choice · **Level:** Default · **Source:** v2 (new)
- **Shown to:** Household members only (A1 = 4 or 6). Condition: A1 = 4 or 6. Placed right after A11 so every later gate can read it.
- **Possible answers:** Yes, I handle these myself; I share this with someone else in the household; No, someone else in the household does
- **Intended interpretation:** Separates household members who have HOA experience from those who do not. A member who leaves HOA matters to someone else is treated as a general resident, the same as someone who answered "I have not done any HOA transaction" in A11. Keeps experience questions from collecting guesses or blanks.
- **Per-answer meaning:**
  - `myself`: You handle HOA matters for the household yourself.
  - `shared`: You share HOA matters with someone else. You still answer the experience questions.
  - `someone_else`: Someone else in the household deals with the HOA. You are treated as a general resident.


---

## Digital access (B)

_Steps 3 and 4. Tests whether residents can use an online service: devices, connection, cost, skills and trust. Supports the digital-readiness part of the paper and the decision to build a phone-first website rather than an app. A resident with no device is offered assisted completion._

### B1. Which devices do you use regularly? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Smartphone; Laptop or desktop computer; Tablet; A shared household device; None of these
- **Intended interpretation:** Device ownership. Core measure of digital readiness; the share with no device sizes the assisted-completion need. Gates B2, B8 to B13.
- **Per-answer meaning:**
  - `smartphone`: You use a smartphone regularly.
  - `laptop_desktop`: You use a laptop or desktop computer regularly.
  - `tablet`: You use a tablet regularly.
  - `shared_device`: You use a device that your household shares.
  - `none`: You do not regularly use any of these devices.

### B2. What kind of phone do you mainly use?

- **Type:** Single choice · **Level:** Conditional · **Source:** v1
- **Shown to:** All six resident types. Condition: B1 does not include “None of these”
- **Possible answers:** Android; iPhone (iOS); Other; I do not use a smartphone
- **Intended interpretation:** Phone type (Android, iPhone). Design and testing target for the web version.
- **Per-answer meaning:**
  - `android`: Your main phone is an Android phone.
  - `ios`: Your main phone is an iPhone.
  - `no_smartphone`: You do not use a smartphone.

### B3. How do you mainly get online?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Wi-Fi or broadband subscription; Prepaid mobile data (load or promo); Postpaid mobile data; Both Wi-Fi and mobile data; I do not have regular internet access
- **Intended interpretation:** How people get online (Wi-Fi, prepaid, postpaid). Shows connectivity type and data-cost exposure.
- **Per-answer meaning:**
  - `wifi_broadband`: You mainly get online through a Wi-Fi or broadband subscription.
  - `prepaid_mobile`: You mainly get online with prepaid mobile data.
  - `postpaid_mobile`: You mainly get online with postpaid mobile data.
  - `both`: You use both Wi-Fi and mobile data.
  - `no_regular_internet`: You do not have regular internet access.

### B4. How often do you go online?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Several times a day; About once a day; A few times a week; About once a week or less; Rarely or never
- **Intended interpretation:** How often people go online. Separates regular users from rare users.
- **Per-answer meaning:**
  - `several_times_a_day`: You go online several times a day.
  - `about_once_a_day`: You go online about once a day.
  - `few_times_a_week`: You go online a few times a week.
  - `about_once_a_week_or_less`: You go online about once a week or less.
  - `rarely_or_never`: You rarely or never go online.

### B5. How often do you do transactions online, such as submitting forms, booking, or ordering?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Weekly or more; A few times a month; A few times a year; Never
- **Intended interpretation:** How often people transact online. Shows experience with online transactions, a predictor of adoption.
- **Per-answer meaning:**
  - `weekly_or_more`: You do online transactions every week or more often.
  - `few_times_a_month`: You do online transactions a few times a month.
  - `few_times_a_year`: You do online transactions a few times a year.
  - `never`: You never do online transactions.

### B6. About how much do you spend on mobile data or internet each month, in pesos?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** None; Under 100; 100 to 299; 300 to 499; 500 to 999; 1,000 to 1,999; 2,000 or more; Not sure
- **Intended interpretation:** Monthly spend on internet. Shows affordability and whether a data-light site matters.
- **Per-answer meaning:**
  - `none`: You spend nothing on mobile data or internet.
  - `under_100`: You spend under ₱100 a month.
  - `100_299`: You spend ₱100 to ₱299 a month.
  - `300_499`: You spend ₱300 to ₱499 a month.
  - `500_999`: You spend ₱500 to ₱999 a month.
  - `1000_1999`: You spend ₱1,000 to ₱1,999 a month.
  - `2000_plus`: You spend ₱2,000 or more a month.
  - `not_sure`: You are not sure how much you spend.

### B7. My internet connection is stable enough to finish an online form without interruption.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Connection stability. Shows whether finishing an online form without interruption is realistic.

### B14. I can use a website without asking someone for help.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can use a website unaided. Shows how many need help; sizes the assisted-use need.

### B10. I am comfortable filling out a form on my phone.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: B1 does not include “None of these” and (any of B14, B7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfort filling a form on a phone. Direct readiness measure for phone-first forms.

### B15. I can afford enough mobile data or Wi-Fi to use online services.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can afford data or Wi-Fi. Shows whether cost is a barrier to online services.

### B8. I avoid installing new apps because of limited phone storage or mobile data.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** v1
- **Shown to:** All six resident types. Condition: B1 does not include “None of these” and (any of B15, B7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Reluctance to install apps. Supports a website over an app. Negatively worded: reverse before combining. (reverse)

### B16. I feel safe doing transactions online.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Feels safe transacting online. Shows the trust barrier; links to privacy findings in R and F9.

### B11. I can read text on my phone screen without difficulty.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: B1 does not include “None of these” and (any of B14, B16 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Ability to read phone text. Supports text-size and layout choices.

### B18. I check my phone or email often enough to see important notices.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Checks phone or email often enough to see important notices. Shows whether notices sent by text or email would be seen.

### B13. I know how to upload a file or photo to a website.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: B1 does not include “None of these” and (any of B14, B18 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Skill at uploading a file. Readiness for any attachment step.

### B9. I am comfortable opening a website on my phone browser instead of installing an app.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** v1
- **Shown to:** All six resident types. Condition: B1 does not include “None of these” and (any of B14, B18 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfort with a browser instead of an app. Supports a website over an app.


### B19. I can open and save a PDF file on my phone.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Ability to open and save a PDF. Readiness for the printable prefilled forms.

### B20. Who usually prints documents for your household?

- **Type:** Single choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** I do; Someone in the household; A print shop; The HOA office; Nobody
- **Intended interpretation:** Who prints. Shows printing dependence. Compare with DF2.

---

## Feature interest (F)

_Steps 5 and 6. Measures demand for each proposed feature and what would stop residents from using it. F1, F3, F4, F5 and F7 are the default items; F7 is a core code read directly by the dashboard. F2 (closure permits online) was removed with the closure topic. Results rank features for build order._

### F1. How likely are you to use online pre-registration for visitors and workers, with a temporary pass?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online visitor and worker pre-registration (core). Mean likelihood and share likely, by resident type.

### F3. How likely are you to use online tenant and lessee forms that you can submit from home? Variant for homeowners: "How likely are you to use online forms to register or authorize your tenant with the HOA?"

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for tenant and lessee forms (core). Wording differs for homeowners (register or authorize a tenant) and tenants; compare the two groups with that in mind.

### F4. How likely are you to use online registration where you upload a photo of a valid ID and the HOA Board verifies it?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for ID upload with Board verification (core).

### F5. How likely are you to use an online channel to send requests or concerns to the HOA and track their status?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online requests with status tracking (core). Double-barrelled ("requests or concerns"): keep for comparability and use F23 for complaints only.

### F12. How likely are you to use a website to read HOA announcements and notices?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of F1, F5 is Likely or Very likely
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for reading announcements and notices on a website. Pairs with the channel findings in CH.

### F13. How likely are you to use phone reminders about HOA rules and notices?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of F1, F5 is Likely or Very likely
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for phone reminders about rules and notices. Tests the reminder feature that HR and CC findings may justify.

### F14. How likely are you to use a website to apply for a clearance, renovation permit, or vehicle sticker?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of F1, F3, F4, F5 is Likely or Very likely
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for applying online for a clearance, renovation permit or vehicle sticker. Tests the main transaction types homeowners and tenants actually do. Triple-barrelled: keep, and use F17 and F18 for the construction chain.

### F6. How likely are you to use a version of the website with adjustable text size, higher contrast, and screen reader support?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** v1
- **Shown to:** All six resident types. Condition: A4 is “Yes” or (any of F1, F3, F4, F5 is Likely or Very likely)
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for an accessible version. Compared with the share reporting a disability (A4). Triple-barrelled (text size, contrast, screen reader): keep as the headline item; AC7 to AC9 split the three.

### F7. A website with these features would solve some of the problems I face as a resident.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Perceived fit: would these features solve problems the resident faces (core). Headline measure of perceived usefulness. Show all feature cards (see "Feature cards") immediately before F7, because the item otherwise refers to "these features" without showing a list.

### F8. Which of these would you want available first? Select up to 3.

- **Type:** Multiple choice (up to 3) · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers (v2 rework):** Pre-registration of visitors and workers; Online forms for owners and tenants; Online registration with ID verification; Online requests and complaints with status tracking; Construction permits, worker IDs, and work permits; Amenity reservations; Street closure permits and notices; Accessible version of the website; Printable copies of my forms; None of these. (Ten answers is long. If the screen is crowded, drop "Printable copies of my forms" and let F20 cover it. Analyze v1 and v2 responses to F8 separately.)
- **Intended interpretation:** Top three features wanted first. Ranks features for build order.
- **Per-answer meaning:**
  - `pre_registration`: You want online pre-registration of visitors and workers first.
  - `closure`: You want online closure permits and notices first.
  - `construction`: You want online construction permits, worker IDs, and work permits first.
  - `amenity`: You want online amenity reservations first.
  - `printable`: You want printable copies of your forms first.
  - `forms`: You want online forms to register or authorize your tenant first.
  - `registration`: You want online registration with ID verification first.
  - `requests`: You want online requests and complaints with status tracking first. (v1 wording: online requests with status tracking.)
  - `accessible`: You want the accessible version of the website first.
  - `none_of_these`: None of these features is a priority for you.

### F9. What might keep you from using this website? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** No reliable internet; Not sure how to use it; Worried about my personal data; Prefer going to the office; Do not have a suitable device; I do not have a printer or a way to print (v2); My paperwork needs a paper signature or thumbmark (v2); I worry an automatic check could wrongly reject my documents (v2); I would rather deal with a person (v2); Nothing would stop me; Other
- **Intended interpretation:** Barriers to using the website (internet, know-how, data worry, preference for the office). Shows what to design around.
- **Per-answer meaning:**
  - `no_reliable_internet`: Unreliable internet could keep you from using it.
  - `not_sure_how`: Not knowing how to use it could keep you from using it.
  - `data_worry`: Worry about your personal data could keep you from using it.
  - `prefer_office`: You would rather go to the office.
  - `no_device`: You do not have a suitable device.
  - `nothing_would_stop_me`: Nothing would stop you from using it.
  - `no_printer` (v2): You do not have a printer or a way to print.
  - `paper_signature` (v2): Your paperwork needs a paper signature or thumbmark.
  - `wrongful_rejection` (v2): You worry an automatic check could wrongly reject your documents.
  - `prefer_person` (v2): You would rather deal with a person.

### F10. Is there another feature or service you would want from this kind of website?

- **Type:** Open text (300 characters) · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Intended interpretation:** Features or services the list missed. Coded into themes; may surface new needs.


### F2. How likely are you to use a website to ask for permission to hold an event that closes the street?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online closure permit requests. Restored core code (retired in the first v2 draft). Compare with CL1 to CL7.

### F15. How likely are you to use a website to reserve an amenity and see which dates are open?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for amenity reservation with an availability view.

### F16. How likely are you to download or print a booking and payment confirmation slip from the website?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: F15 is Likely or Very likely
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for the confirmation slip. Conditional, so not read as stand-alone demand.

### F17. How likely are you to use a website to submit your construction permit documents with a checklist?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online construction document submission with a checklist.

### F18. How likely are you to use a website to apply for worker IDs and work or overtime permits?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online worker ID and work or overtime permit applications.

### F19. How likely are you to use a website or text message to receive notices of street closures with a suggested route?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for closure notices with a suggested route.

### F20. How likely are you to download and print a copy of any of your submitted forms?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for printable copies of submitted forms.

### F21. How likely are you to use text or email updates on the status of your requests?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for status updates by text or email.

### F22. How likely are you to book an appointment time online for steps that must be done at the office?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: any of F1, F3, F4, F5 is Likely or Very likely
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online appointment slots. Conditional, so not read as stand-alone demand.

### F23. How likely are you to use a website to file a complaint and follow its progress?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online complaints with progress tracking. Separates complaints from requests (F5 bundles both).

### F24. How likely are you to read HOA announcements on one official board on the website, sorted by topic?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for an official announcement board.

### F25. How likely are you to use a community calendar that shows assemblies, clubhouse events, and approved street closures?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for a community calendar.

### F26. How likely are you to use an assembly notice that shows the agenda and lets you say if you will attend or name a representative?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** Owner types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for the assembly notice with attendance and representative options.

### F27. How likely are you to check on the website whether an amenity is open or taken on a date, without making a booking?

- **Type:** 5-point likelihood scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for view-only amenity availability.

### F28. How likely are you to choose which topics and which channels (text, email, website) HOA notices come through?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for notice topic and channel choice.

### F29. How likely are you to use a map that shows the detour when your street is closed?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for a detour map. Read with CL10 and AC15.

### F30. How likely are you to search the website for HOA circulars, rules, and resolutions?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for a searchable document library.

### F31. How likely are you to add HOA events to your phone calendar from the website?

- **Type:** 5-point likelihood scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: F25 is Likely or Very likely
- **Possible answers:** Very unlikely · Unlikely · Not sure · Likely · Very likely  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for phone calendar export. Conditional, so not read as stand-alone demand.

### FN1. How important is this feature to you or your household? Feature: Visitor and worker pre-registration.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with Existing pre-registration F item. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN2. How important is this feature to you or your household? Feature: Online owner and tenant forms.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with Existing forms F item. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN3. How important is this feature to you or your household? Feature: Online registration with ID check.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with Existing registration F item, AV1. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN4. How important is this feature to you or your household? Feature: Requests and complaints with status tracking.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F5, F21, F23. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN5. How important is this feature to you or your household? Feature: Construction permits, worker IDs, and work permits.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F17, F18. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN6. How important is this feature to you or your household? Feature: Amenity reservations and availability calendar.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F15, F16, F27. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN7. How important is this feature to you or your household? Feature: Street closure permits, notices, and detour.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F2, F19, F29. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN8. How important is this feature to you or your household? Feature: Announcement board, community calendar, and assembly notices.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F24, F25, F26, F28, F30. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN9. How important is this feature to you or your household? Feature: Printable copies of forms.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F20. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN10. How important is this feature to you or your household? Feature: Automatic check before a person reviews.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with AV1. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN11. How important is this feature to you or your household? Feature: Representative access.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with DA1. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN12. How important is this feature to you or your household? Feature: Appointment slots for office steps.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F22. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN13. How important is this feature to you or your household? Feature: Accessible version of the website.

- **Type:** 5-point importance scale plus "do not understand" · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Not important at all; Slightly important; Moderately important; Very important; Essential; I do not understand this feature
- **Intended interpretation:** Need, kept separate from interest. Pairs with F6. "I do not understand this feature" means the card failed, not that the feature is unneeded: exclude those answers from the need percentage and report them separately.

### FN14. Which of these would you not use, or would you prefer not to have? Select up to 3.

- **Type:** Multiple choice (up to 3) · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** The 13 feature groups above; None, I would use them all
- **Intended interpretation:** Rejection signal. It balances F8, which asks only what residents want first. A feature that is rarely picked in F8 and often picked here is a candidate to drop or redesign.

### FN15. Which feature, if any, worries you most? Why? (optional, short answer)

- **Type:** Open text · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Intended interpretation:** Concerns about privacy, access, trust, or cost that the scales do not capture. Code the answers into themes and report counts.

### FN16. Is there an HOA service problem that none of these features would solve? (optional, short answer)

- **Type:** Open text · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Intended interpretation:** Problem discovery. The panel asked the proponents to keep looking for further problems before locking the feature list. If O1 to O3 already ask this, merge FN16 into them (open point 12).

---

## Current HOA service access (S)

_Step 7. Baseline for how reachable and responsive the HOA is today. Evidence for the office-access and unreliable-communication problems. Owners who live elsewhere see a note to answer for their unit._

### S1. The HOA office hours make it hard for me to do my transactions.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Office hours get in the way. Evidence for the office-access problem. Negatively worded: reverse. (reverse)

### S2. I have to visit the HOA office in person even for simple matters.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Must visit the office even for simple matters. Evidence for the office-access problem. Negatively worded: reverse. (reverse)

### S3. I receive a response to my concerns within a reasonable time.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Responses arrive in reasonable time. Baseline for responsiveness.

### S4. I know which HOA office or officer to contact for each type of concern.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows whom to contact for each concern. Shows whether a single clear contact point is needed.

### S5. The HOA office is easy to reach by phone or message.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** HOA is easy to reach by phone or message. Shows reachability today.

### S6. HOA staff and officers are courteous when I deal with them.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of S3, S5 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Staff courtesy. Shows service experience (descriptive).

### S7. I get clear instructions on the documents and steps I need.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: S2 is Neutral, Agree or Strongly agree or S4 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Gets clear instructions on documents and steps. Shows whether guidance, not just forms, is missing.

### S8. I can find out what happened to a request I made.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of S3, S5 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can find out what happened to a request. Evidence for status tracking (F5).

### S9. Reaching the HOA does not cost me much time or money.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of S1, S2 is Neutral, Agree or Strongly agree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Reaching the HOA is not costly in time or money. Shows the travel and time burden.

### S10. I am satisfied with how the HOA handles my transactions today.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: S1 is Neutral, Agree or Strongly agree or S2 is Neutral, Agree or Strongly agree or S3 is Neutral, Disagree or Strongly disagree or S4 is Neutral, Disagree or Strongly disagree or S5 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Overall satisfaction with transactions today. Summary measure for the baseline.


### S11. HOA documents are released and signed only on set days, and those days fit my schedule.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Fit of the fixed release and signing days. Supports appointment slots. (Reverse not needed.)

---

## Entrance, visitor and worker permits (P)

_Step 8. Gate traffic, waiting, ID at the gate and worker approval. Evidence for visitor and worker pre-registration. Items about visitors appear only for residents who brought people through the gate; P5 and P12 only for households that had outside workers._

### P1. In the past 3 months, who did you or your household need to bring through the gate? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Visitors; Ride-hailing or special-trip drivers; Deliveries; None of these
- **Intended interpretation:** Who was brought through the gate (core). Gates P2, P3, P6 to P9 and shows gate traffic types.
- **Per-answer meaning:**
  - `visitors`: You needed to bring visitors through the gate.
  - `drivers`: You needed to bring ride-hailing or special-trip drivers through the gate.
  - `deliveries`: You needed to bring deliveries through the gate.
  - `none_of_these`: You did not need to bring anyone through the gate.

### P4. About how many minutes does a typical wait at the gate take?

- **Type:** Single choice (time ranges, optional) · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Intended interpretation:** Typical wait, picked from ranges. Reported beside the opinion items as an estimate from range midpoints.

### P5. Getting my construction or repair workers approved to enter takes too many steps.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** v1
- **Shown to:** All six resident types. Condition: A5 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Too many steps to approve workers. Evidence for worker pre-registration. Negatively worded: reverse. (reverse)

### P6. The steps for letting visitors into the subdivision are clear to me.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Visitor entry steps are clear. Shows whether the process is understood.

### P7. My visitors can enter without being turned away because of missing paperwork.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Visitors enter without being turned away over paperwork. Shows how often paperwork blocks entry.

### P3. Leaving an ID at the gate is inconvenient for my household or guests.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** v1
- **Shown to:** All six resident types. Condition: P1 does not include “None of these” and (any of P6, P7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Leaving an ID is inconvenient. Evidence for the ID-at-gate problem. Negatively worded: reverse. (reverse)

### P2. Waiting at the gate to get a permit or pass takes too long for my visitors, workers, or drivers.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** v1
- **Shown to:** All six resident types. Condition: P1 does not include “None of these” and (any of P6, P7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Gate waiting is too long. Evidence of gate delay. Negatively worded: reverse. (reverse)

### P8. Deliveries and ride-hailing drivers can enter without trouble.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: (P1 includes “Deliveries” or P1 includes “Ride-hailing or special-trip drivers”) and P7 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Deliveries and ride-hailing drivers enter without trouble. Shows the delivery and driver pain point.

### P9. I would rather register my visitors before they arrive.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Would rather register visitors in advance. Direct support for pre-registration.

### P10. Gate guards check visitors consistently.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Guards check visitors consistently. Shows perceived consistency of gate checks.

### P11. I feel secure about who enters the subdivision.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Feels secure about who enters. Shows the security concern behind gate checks.

### P12. The documents required for worker permits are reasonable.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: A5 is “Yes” and P5 is Neutral, Agree or Strongly agree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Documents for worker permits are reasonable. Shows document burden for worker permits.



---

## Construction permits, worker IDs, and work permits (CN), new-v3

_Measures the full chain a household goes through when work is done on a unit, which the first survey draft touches only through P5 and P12. All items are shown only when A5 is "Yes"._

### CN1. Which of these steps did your household or contractor go through for the work? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Construction or renovation permit application; Submitting the required documents; Worker or contractor ID applications; Work permit or overtime permit; Inspection before or after the work; Gate pass for taking materials out; Construction bond refund; None of these
- **Intended interpretation:** Which steps were actually used. Gates the follow-up items and shows the step mix.

### CN2. Who handled the HOA paperwork for the work?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** I did; A family member; The contractor or foreman; A representative with a written authorization; Other
- **Intended interpretation:** Who handles construction paperwork. Supports delegated access for contractors and representatives.

### CN3. In total, how many trips to the HOA office did the whole process need (permit, worker IDs, inspection, gate pass, and refund)?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** None; 1 to 2; 3 to 5; 6 or more; Not sure
- **Intended interpretation:** Total office trips across the chain. Headline burden figure for construction.

### CN4. From the time you gave complete documents, how long did the permit approval take?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CN1 includes "Construction or renovation permit application"
- **Possible answers:** Under 1 week; About 1 week; 2 to 3 weeks; More than 3 weeks; Not sure
- **Intended interpretation:** Actual approval time against the published one-week approval. Report next to H7.

### CN5. I knew all the required documents before I started.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Whether the document list was known upfront. Supports a document checklist with upload slots.

### CN6. The days and hours for submitting, releasing, or signing documents fit my schedule.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Fit of the fixed office days. Supports online submission and appointment slots.

### CN7. I had to write the same information on several forms. (reverse)

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Repeated entry across forms. Supports a saved profile that fills the forms. Negatively worded: reverse. (reverse)

### CN8. It was easy to get my workers' IDs approved on time.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CN1 includes "Worker or contractor ID applications"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Worker ID burden. Supports online worker ID applications.

### CN9. Overtime permits were easy to get when I needed them.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CN1 includes "Work permit or overtime permit"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Ease of work and overtime permits. Supports online permit requests with automatic hour checks.

### CN10. I could find out the status of my permit or inspection without visiting the office.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Status visibility. Extends S8 to construction.

### CN11. The steps to get the construction bond refunded are clear.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CN1 includes "Construction bond refund"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Clarity of the refund process. The platform does not process refunds. This only tests whether tracking the refund request would help.

### CN12. Waiting for HOA paperwork delayed the work. (reverse)

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Delay caused by paperwork. Negatively worded: reverse. (reverse)

### CN13. A checklist that tells me which document is missing before I submit would help me.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for a document checklist with a completeness check before submission.


---

## Street and event closures (CL), new-v3

_Restores what was dropped when the closure topic was removed. The panel asked for closure permits with phase-wide notices and rerouting._

### CL1. In the past 12 months, did you ask the HOA for permission to hold an event that blocked or closed the street?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Yes; No
- **Intended interpretation:** Share of households that requested a closure. Gates CL6 and CL7.

### CL2. In the past 12 months, was your street blocked or closed by someone else's event or work?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Often; Sometimes; No; Not sure
- **Intended interpretation:** Exposure to closures. Gates CL3 to CL5.

### CL3. How did you find out about the closure? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CL2 is "Often" or "Sometimes"
- **Possible answers:** Notice board; Facebook; Text or chat group; Security guard; Neighbor; I was not told; Other
- **Intended interpretation:** How residents learn about closures. Evidence for phase-wide notices.

### CL4. I get enough notice before a street closure that affects me.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CL2 is "Often" or "Sometimes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Adequacy of notice. Tests the proactive-notice rationale.

### CL5. I know which route to take when my street is closed.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CL2 is "Often" or "Sometimes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Awareness of alternate routes. Evidence for rerouting information.

### CL6. The steps to get permission for a street event were clear.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CL1 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Clarity of the closure permit steps.

### CL7. The allowed hours for events were clear to me.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CL1 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Clarity of time limits. Supports an hours check on the permit request.

### CL8. How soon before a closure would you want to be told?

- **Type:** Single choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** On the same day; 1 day before; 2 to 3 days before; 1 week before; No preference
- **Intended interpretation:** Preferred notice lead time. Sets the default notice timing.

### CL9. How would you want to be told? Select all that apply.

- **Type:** Multiple choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Text message; Website notice; Email; Facebook post; Notice board; Chat group
- **Intended interpretation:** Preferred notice channels. Compare with B18 and CH3.

### CL10. When a street is closed, which would help you more?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** A map that shows the detour; Written step-by-step directions; Both; Neither, I already know the area; Not sure
- **Intended interpretation:** Decides whether the detour is shown as a map, as text, or as both. The panel asked for "rerouting information" but did not say in what form, so this item settles the form. If "Written step-by-step directions" or "Both" leads, text must be built first, because a text detour also works for screen reader users. Compare by A4 (physical or visual difficulty) and by age group.


---

## Amenity reservations (AM), new-v3

_Measures how amenity booking works today, what problems occur, and whether residents trust how amenity payments are recorded. The platform does not process payments, so AM13 only describes current habits._

### AM1. In the past 12 months, which HOA amenities or rentals did your household use or request? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Basketball court; Clubhouse; Swimming pool; Chairs or tables for rent; Other rented items (ladder, speaker); None of these; I did not know I could reserve them
- **Intended interpretation:** Which amenities are used and how many households use none. "I did not know" separates awareness from need. Gates AM2 to AM13.

### AM2. How did you usually make the reservation?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Walk in at the HOA office; Phone call; Facebook page or message; HOA website booking; Through a neighbor or HOA officer; Other
- **Intended interpretation:** Main booking channel today. Baseline for the online reservation feature.

### AM3. How many trips to the HOA office did your last reservation need, from request to confirmation?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** None; 1; 2; 3 or more; Not sure
- **Intended interpretation:** Office trips per reservation. Evidence of the office-visit burden for amenities.

### AM4. I could easily find out which dates and times were open for the facility.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Visibility of availability. Evidence for an availability calendar.

### AM5. The booking rules (how far ahead, who may use it, time limits) were clear to me before I applied.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Rules clarity. Supports automatic rule checks on the booking form.

### AM6. I knew the total cost and what had to be settled before my booking counted as confirmed.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Clarity of cost and confirmation steps. Supports a plain summary before submitting.

### AM7. Which of these problems happened with an amenity booking? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Double booking or date conflict; Booking not confirmed in time; Cancellation or refund was unclear; Rules were unclear or applied differently; Paperwork was lost or missing; Other; None of these
- **Intended interpretation:** Booking problem inventory. Counts conflicts and paperwork loss that a calendar and a request record would prevent.

### AM8. I received proof of my booking and of what I paid.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Current proof of booking and payment. Baseline for the confirmation slip.

### AM9. I am confident that amenity payments to the HOA are recorded properly.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Trust in how payments are recorded. Baseline for transparency and accountability.

### AM10. I know how the amenity fees collected by the HOA are used.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Awareness of fee use. Shows whether published monthly amenity totals would matter to residents.

### AM11. As a tenant, I know whether I may reserve the amenities.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** Tenant types (5 and 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenant clarity on amenity access. Feeds the tenant and owner comparison. (Open point 2: confirm whether tenants may reserve.)

### AM12. Renting chairs, tables, or other items is easy to arrange and return.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 includes "Chairs or tables for rent" or "Other rented items". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Ease of rentals. Tests whether rentals belong inside the same booking request.

### AM13. How do you usually pay HOA amenity fees?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Cash at the HOA office; GCash or another e-wallet; Bank transfer; Through someone else; Other; Not applicable
- **Intended interpretation:** Current payment habits only. The platform does not process payments. This sizes how many bookings need a staff entry for money collected outside the system.

### AM14. I am comfortable with HOA staff keeping a record of the amounts I pay for amenities.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Acceptance of the payment log. Privacy check for the log.


---

## Announcements, events, and notices (AN), new-v3

_Measures how residents learn about assemblies, events, closures, and amenity changes today, how often they miss them, and what they would want from an official announcement board and calendar. Ask neutrally. Do not describe the current Facebook account as unreliable in any question, because that would lead the answer._

### AN1. Where do you usually find out about HOA announcements and events? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** HOA Facebook account; Notice board at the gate or clubhouse; Text or chat group; HOA website; Email; Neighbors or officers; Security guard; I usually do not find out
- **Intended interpretation:** Current announcement channels. "I usually do not find out" is the group a single official board would help most. Compare with B18 and CH3.

### AN2. In the past 12 months, how often did you miss an HOA announcement or event that you wanted to know about?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Never; Once; 2 to 3 times; 4 or more times; Not sure
- **Intended interpretation:** Reach of the current channels. The share who missed one or more is the main evidence that an announcement board is needed. Report next to AN1.

### AN3. I can tell which HOA messages and posts are official.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Confidence in the authenticity of HOA messages. Baseline for a "Posted by HOA office" sender label.

### AN4. HOA announcements usually reach me early enough for me to act on them.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Timeliness of notices. Supports reminders and a calendar if scores are low.

### AN5. Which kinds of notices do you want to receive? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** General assemblies and meetings; Clubhouse or community events; Street closures and road works; Amenity unavailable or schedule changes; Maintenance work or service interruptions in the subdivision; Circulars, rules, and resolutions; None of these
- **Intended interpretation:** Topic demand. Sets the notice categories and shows which ones residents value most. Compare with AN13.

### AN6. Did you attend the most recent general assembly?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Yes; No, I did not know about it; No, I knew but could not attend; No, I chose not to attend; Not applicable
- **Intended interpretation:** Separates awareness from attendance. "I did not know about it" is a notice problem. "I knew but could not attend" is an access problem that a representative option may solve. Gates AN7 and AN8.

### AN7. Before the most recent general assembly, I knew the date, time, venue, and agenda.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AN6 is not "Not applicable"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Completeness of assembly notices. Supports an assembly notice that shows all four items and attaches the agenda.

### AN8. If I could not attend a general assembly, I would want to name an authorized representative through the website.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** Owner types (1 to 4, confirm against A1). Condition: AN6 is "No, I knew but could not attend" or "No, I chose not to attend"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for a representative option for assemblies. Links to DA. This item does not ask about online voting, which is out of scope.

### AN9. How do you find out whether an amenity is free on a date you want? Select all that apply.

- **Type:** Multiple choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Visit or call the HOA office; Message the HOA on Facebook; Check the notice board; Ask a neighbor or officer; I cannot find out; I have never tried
- **Intended interpretation:** Current way of checking availability. Baseline for a view-only availability calendar.

### AN10. In the past 12 months, how many times could you not use an amenity because it was reserved or closed, and you were not told beforehand?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AM1 is not "None of these" and not "I did not know I could reserve them". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Never; Once; 2 to 3 times; 4 or more times
- **Intended interpretation:** Surprise unavailability. Evidence that residents need to see amenity status and reasons before they go.

### AN11. Seeing an amenity marked "Reserved" or "Closed" without the name of the household is enough for me.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Acceptance of a privacy-preserving display. A low score means residents want to know why, so use reason labels such as "HOA event" or "Maintenance" and still do not show names.

### AN12. How would you prefer to see upcoming HOA events and assemblies?

- **Type:** Single choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** A calendar; A list of upcoming events; Reminder messages only; No preference
- **Intended interpretation:** Calendar versus list versus reminders. A list also works for screen reader users, so build the list view in either case.

### AN13. I want to choose which kinds of notices I receive.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for topic control. Prevents notice overload. Compare with NT2.


---

## Forms, printing, and signatures (DF), new-v3

_Measures whether a prefilled PDF with a print option fits how residents work, and how paper signatures and thumbmarks should be handled._

### DF1. How do you usually get HOA forms?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Download from the website; Get them at the HOA office; Through Facebook or messenger; Through someone else; Other; I have not used HOA forms
- **Intended interpretation:** Current form access. Baseline for false digitization.

### DF2. How do you usually print a form?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: DF1 is not "I have not used HOA forms". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Printer at home; Print shop; The HOA office prints it; I ask someone to print it; I do not print; Other
- **Intended interpretation:** Printing access. Shows the share who cannot print and need an alternative.

### DF3. When a form needs a signature, what would you prefer?

- **Type:** Single choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Print it, sign at home, and upload a photo; Sign at the HOA office; Have a representative sign for me; Sign on the screen; No preference
- **Intended interpretation:** Preferred signature route. Decides whether the platform supports upload of signed copies, on-screen signing, or office signing.

### DF4. Having to redo a form because of missing or wrong information has happened to me.

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: DF1 is not "I have not used HOA forms". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Never; Once; 2 to 3 times; 4 or more times
- **Intended interpretation:** Rework rate. Evidence for automatic checks before submission.

### DF5. Forms already filled in with my saved details would save me time.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for autofill from a saved profile.

### DF6. I would keep a digital copy of every form I submit.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for stored copies of submitted forms.

### DF7. A printed copy of my completed form is useful when something needs my signature or thumbmark.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Value of the print option. Thumbmarks cannot be captured online, so the print step stays.


---

## Automatic form check (AV), new-v3

_Tests whether residents accept an automatic check that flags missing or unreadable items before a person at the HOA reviews the submission. Always describe it as a check, never as AI or as a decision._

### AV1. I am comfortable with an automatic check that tells me if my form or ID photo is missing something before a person at the HOA reviews it.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Acceptance of the automatic check. Headline item for this section.

### AV2. I would want to be told right away what is wrong so I can fix it myself.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AV1 is Neutral, Agree or Strongly agree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for immediate feedback on a problem.

### AV3. A person at the HOA, not a computer, should make the final decision on my application.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Support for the rule that people decide. Expected to be high. A low score is a design warning.

### AV4. I worry that an automatic check could wrongly reject a correct document. (reverse)

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Fear of wrongful rejection. Shows whether a visible "a person will still review this" message is needed. Negatively worded: reverse. (reverse)

### AV5. If the check finds a problem, how would you want to be told?

- **Type:** Single choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: AV1 is Neutral, Agree or Strongly agree
- **Possible answers:** On the screen right away; Text message; Email; A call from HOA staff; No preference
- **Intended interpretation:** Preferred problem notice channel.


---

## Status updates (NT), new-v3

### NT1. How would you want updates on your requests? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Text message; Email; Message inside the website; Facebook message; Phone call; I would check the website myself
- **Intended interpretation:** Preferred update channels. Compare with B18.

### NT2. When would you want to be told?

- **Type:** Single choice · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Every time the status changes; Only when I need to do something; Only when it is finished; No preference
- **Intended interpretation:** Notice frequency. Prevents too many messages.

### NT3. I would want to see the full history of my requests in one place.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for a request history and timeline.


---

## Delegated access (DA), new-v3

### DA1. Who would you allow to act for you on the website? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Spouse or partner; Adult child or relative; Caregiver or helper; Contractor or foreman; Property caretaker or manager; No one
- **Intended interpretation:** Who residents would authorize. Sizes the representative roles.

### DA2. Which tasks would you allow them to do? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: DA1 is not "No one"
- **Possible answers:** Fill in and submit forms; Upload documents; Track the status; Receive notices; Reserve amenities; Register visitors and workers; Nothing
- **Intended interpretation:** Scope of delegation. Decides the permission list for representatives.

### DA3. I want to be able to cancel or change who is allowed to act for me at any time.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: DA1 is not "No one"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Need for control over delegation.

### DA4. I would want to be told when my representative submits something for me.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: DA1 is not "No one"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Need for notice of delegated actions. Accountability control.

### DA5. Getting a signed authorization letter for my representative takes too much effort. (reverse)

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** Owner types 1, 2 and 3 (owner living in the unit, OFW and absentee owners)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Burden of paper authorizations. Negatively worded: reverse. (reverse)


---

## Appointment slots (SC), new-v3

### SC1. Which times would you most want for in-person steps such as ID pickup, inspection, or signing? Select up to 2.

- **Type:** Multiple choice (up to 2) · **Level:** Default · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Weekday daytime; Weekday after 5 PM; Saturday morning; Saturday afternoon; Sunday; No preference
- **Intended interpretation:** Preferred hours for the steps that stay in person. Informs appointment slot design.

### SC2. Choosing an appointment time online would save me a trip to the office.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Perceived value of online appointments.


---

## Feature cards (show before the F items)

_Show each card as one short plain-language line and, where possible, a small mock screen. F7 refers to all cards, so show them together before F7. Test every card with 3 to 5 residents before launch. If many choose "I do not understand this feature", fix the card before reading any score._

Card rules: never say "AI", never show fee amounts, and never promise that the website takes payments. Never promise real-time or instant delivery by text, because text delivery depends on a provider the HOA has not chosen. Say "updates when staff post" instead.

| Card | Text |
| --- | --- |
| Visitor and worker pre-registration | Register visitors and workers online before they arrive and get a temporary pass the guard can check. |
| Tenant and owner forms | Fill in and submit tenant and owner forms online, with the owner's approval where needed. |
| Online registration with ID | Upload a photo of your valid ID. A person on the HOA Board checks it. |
| Requests with status tracking | Send a request and see where it is, from received to done. |
| Complaint with progress | File a complaint, get a reference number, and see what action was taken. |
| Permits online | Apply for a clearance, renovation permit, or vehicle sticker online. |
| Construction documents and worker permits | Upload the required construction documents against a checklist, and apply for worker IDs and work or overtime permits. |
| Amenity reservation | See which dates are open for the court, clubhouse, or pool, and send a booking request. The HOA staff confirm it after you pay at the office. |
| Booking and payment confirmation slip | After the office records your payment, download or print a slip that confirms the booking. It is not an official receipt. |
| Street closure permits and notices | Ask permission for an event that closes the street. Neighbors in the same phase get a notice with a suggested route. |
| Printable copy of your form | Download a filled-in PDF of any form you submit. Print it if you need to sign it. |
| Automatic check | The website checks your form and ID photo for missing items and tells you right away. A person at the HOA still makes the decision. |
| Updates | Get text or email updates when your request changes. |
| Representative access | Allow a family member or another person you trust to submit and track requests for you. |
| Appointment slots | Pick a time online for steps you must do at the office. |
| Accessible version | Larger text, higher contrast, and screen reader support. |
| Announcement board | One official place for HOA announcements, sorted by topic, with a "Posted by HOA office" label on every post. |
| Community calendar | One calendar for general assemblies, clubhouse events, and approved street closures. You can add an event to your phone calendar. |
| Assembly notice | See the date, time, venue, and agenda of a general assembly. Say if you will attend, or name an authorized representative. |
| Amenity availability | See which dates are open or taken for each amenity. A taken date shows a reason such as "Reserved" or "HOA event", never a household name. |
| Detour map | When a street is closed, see the closed street and a suggested detour on a simple map of the subdivision, with the same directions written out. |
| Notice choices | Choose which topics you hear about and whether they reach you by text, email, or the website. |
| Document library | Search HOA circulars, rules, and resolutions in one place. |

---

## Registration, ID verification and data privacy (R)

_Step 9. Comfort and trust around uploading an ID and registering online, and how long the ID should be kept. Evidence for the ID verification feature and the data privacy design._

### R1. I am comfortable uploading a photo of my valid ID to a secure online form.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfort uploading an ID photo. Core privacy-readiness measure; pairs with F4.

### R2. I trust that only authorized HOA personnel would be able to see my ID.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Trust that only authorized staff see the ID. Shows trust in HOA handling.

### R3. After my ID has been verified, how long should it be kept?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Deleted right after verification; Kept for as long as I live in the subdivision; No preference; Not sure
- **Intended interpretation:** Preferred ID retention (delete after verification vs keep). Sets the data-retention rule.
- **Per-answer meaning:**
  - `deleted_after_verification`: You want your ID deleted right after it is verified.
  - `kept_while_resident`: You are fine with your ID being kept while you live in the subdivision.
  - `no_preference`: You have no preference on how long your ID is kept.
  - `not_sure`: You are not sure how long your ID should be kept.

### R4. I understand why the HOA needs to verify my ID.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Understands why the HOA verifies ID. Shows whether explaining the purpose would help.

### R5. I am comfortable giving my name and contact details to register online.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfortable giving name and contact details online. Shows readiness for registration.

### R6. I am confident my personal data would be handled safely.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Confident personal data would be handled safely. Shows confidence in data handling.

### R7. I would feel safer if the HOA explained how my data is protected.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of R6, R2 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Would feel safer if protection were explained. Supports a plain privacy notice.

### R8. I am willing to wait for the HOA Board to verify my registration.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: R1 is Agree or Strongly agree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Willing to wait for Board verification. Shows tolerance for verification time.

### R9. I prefer showing my ID in person instead of uploading it.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: R1 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Prefers showing ID in person. Shows resistance to online ID; reverse for adoption direction. (reverse)

### R12. I understand what happens to my ID photo after it is checked.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of R2, R6 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Understands what happens to the ID photo afterward. Shows whether a retention notice is needed.

### R13. I am comfortable receiving the result of my verification by text message or email.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of R1, R5 is Agree or Strongly agree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfortable getting the result by text or email. Shows notification-channel acceptance.


### R14. I am comfortable giving my workers' names, photos, and ID copies through a secure website.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfort sharing workers' details online. Privacy check for worker ID applications. Thumbmarks are taken at the office when the ID is claimed, so do not ask residents about thumbmark storage online.

### R15. How long should my workers' documents be kept?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Deleted once the ID is issued; Kept only while the work lasts; Kept for as long as I live in the subdivision; No preference; Not sure
- **Intended interpretation:** Preferred retention of workers' documents. Sets the retention rule for worker documents. Compare with R3.

### R16. I know who at the HOA can see my workers' documents.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A5 is "Yes". Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Awareness of who can see worker documents. Shows whether an access notice is needed.

---

## Homeowner set (H)

_Step 10 (homeowner types only). Transactions homeowners actually do and how easy they are. Shown to homeowner types only (A1 = 1 to 4). Respondents see this set or the tenant set, never both, so each set carries its own 10 Likert items._

### H1. Which HOA transactions did your household do in the past 12 months? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** v1
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Clearance; Renovation permit; Vehicle sticker; Tenant registration or authorization; Amenity reservation (v2); Worker ID or work permit (v2); Inspection or bond refund (v2); Street or event closure permit (v2); None; Other
- **Intended interpretation:** Transactions the household did in the past year. Shows transaction mix and gates H3.
- **Per-answer meaning:**
  - `clearance`: Your household got a clearance.
  - `renovation_permit`: Your household applied for a renovation permit.
  - `vehicle_sticker`: Your household got a vehicle sticker.
  - `tenant_registration`: Your household registered or authorized a tenant.
  - `amenity` (v2): Your household reserved an amenity.
  - `worker_id_permit` (v2): Your household applied for a worker ID or work permit.
  - `inspection_refund` (v2): Your household went through an inspection or a bond refund.
  - `closure_permit` (v2): Your household asked for a street or event closure permit.
  - `none`: Your household did none of these transactions.

### H2. Completing HOA clearances, forms, and permits needs more office visits than it should.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Clearances and permits need too many office visits. Evidence for online forms. Negatively worded: reverse. (reverse)

### H3. Registering or authorizing a tenant with the HOA is easy.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** v1
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4) and H1 includes “Tenant registration or authorization”. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Registering or authorizing a tenant is easy. Baseline for the tenant registration process (homeowners who did it).

### H4. Describe one HOA transaction that took the longest, and why.

- **Type:** Open text (300 characters) · **Level:** Conditional · **Source:** v1
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Intended interpretation:** Longest transaction and why. Coded into themes; may surface new problems.

### H6. Getting a clearance or certificate from the HOA is easy.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Getting a clearance or certificate is easy. Baseline for clearances.

### H7. Renovation permits are processed in a reasonable time.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Renovation permits take reasonable time. Baseline for renovation permits.

### H8. The requirements for a renovation permit are clear.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4) and (any of H6, H7 is Neutral, Disagree or Strongly disagree). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Renovation permit requirements are clear. Shows clarity of requirements.

### H9. Applying for a vehicle sticker is simple.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4) and H1 includes “Vehicle sticker”. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Vehicle sticker application is simple. Baseline for stickers.

### H13. I know how long a clearance or permit will take before I apply.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Homeowner types (1 to 4). Condition: resident is a homeowner type (A1 = 1 to 4) and (H2 is Neutral, Agree or Strongly agree or H6 is Neutral, Disagree or Strongly disagree). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows how long a clearance or permit will take. Shows whether timelines are communicated.


---

## Tenant set (T)

_Step 10 (tenant types only). Requirements tenants deal with and how clear and easy they are. Shown to tenant types only (A1 = 5 or 6). The paper does not yet have tenant evidence; this set provides its first._

### T1. Which HOA requirements did your household deal with as tenants in the past 12 months? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** v1
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Tenant registration; Move-in clearance; Visitor or worker passes; Vehicle sticker; Forms needing the owner's signature or documents; Amenity reservation (v2); Permit that needed the owner's approval (v2); None; Other
- **Intended interpretation:** Requirements the tenant household dealt with. Shows tenant transaction mix.
- **Per-answer meaning:**
  - `tenant_registration`: Your household had to register as tenants.
  - `move_in_clearance`: Your household got a move-in clearance.
  - `visitor_worker_passes`: Your household got visitor or worker passes.
  - `vehicle_sticker`: Your household got a vehicle sticker.
  - `none`: Your household dealt with none of these requirements.

### T2. The HOA's forms and requirements for tenants are clear.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenant forms and requirements are clear. Core clarity measure for tenants.

### T3. Completing HOA requirements as a tenant takes more steps than it should, such as needing the owner's documents or signature.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenant requirements take too many steps (for example needing the owner). Evidence for delegated authorization. Negatively worded: reverse. (reverse)

### T4. Which HOA requirement was hardest for your household as a tenant?

- **Type:** Open text (300 characters) · **Level:** Conditional · **Source:** v1
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Intended interpretation:** Hardest tenant requirement. Coded into themes.

### T6. Registering as a tenant with the HOA is easy.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Registering as a tenant is easy. Baseline for tenant registration.

### T11. I know who to contact at the HOA about tenant concerns.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows whom to contact about tenant concerns. Shows tenant contact point awareness.

### T12. Move-in clearance is processed in a reasonable time.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and T1 includes “Move-in clearance”. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Move-in clearance takes a reasonable time. Baseline for move-in clearance.

### T13. I can find the list of HOA requirements for tenants without asking someone.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can find the tenant requirements unaided. Shows whether a tenant requirements page is needed.

### T10. Vehicle stickers and visitor passes are easy to get as a tenant.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (any of T6, T13 is Neutral, Disagree or Strongly disagree). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Stickers and visitor passes are easy to get as a tenant. Shows tenant access to passes.

### T14. I can finish my tenant registration without many trips to the HOA office.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (T3 is Neutral, Agree or Strongly agree or T6 is Neutral, Disagree or Strongly disagree). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can finish registration without many office trips. Evidence for an online tenant path.

### T15. I understand which HOA requirements are mine as a tenant and which are the owner's.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and T2 is Neutral, Disagree or Strongly disagree. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows which requirements are the tenant's and which the owner's. Shows confusion over responsibilities.

### T16. The documents the HOA asks tenants to provide are reasonable.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (T3 is Neutral, Agree or Strongly agree or T1 includes “Forms needing the owner's signature or documents”). Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Documents asked of tenants are reasonable. Shows document burden on tenants.


---

## Community concerns (CC), new

_Step 11. Which everyday concerns residents face, how serious they are, whether they are reported, and what happens after. The follow-up block covers the single most serious concern so the survey stays short. Residents describe what happens, never names or addresses. Evidence for complaint tracking, one reporting channel and advance notices._

### CC1. In the past 12 months, which of these concerns have you experienced in your neighborhood? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Noise; Parking or blocked driveways; Garbage or sanitation; Pets; Speeding or traffic; Construction or renovation; Home business activity; Visitors or loitering; Property upkeep; Other; None of these
- **Intended interpretation:** Concerns experienced in the past year. Frequency of each concern type; the top-line problem inventory.

### CC2. Which of these are the most serious for you? Select up to 3.

- **Type:** Multiple choice (up to 3) · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC1 does not include “None of these”
- **Possible answers:** Noise; Parking or blocked driveways; Garbage or sanitation; Pets; Speeding or traffic; Construction or renovation; Home business activity; Visitors or loitering; Property upkeep; Other
- **Intended interpretation:** Up to three most serious concerns. Ranks concern types by seriousness (counts of selections; no ranking type).

### CC2b. Which one is the most serious? The next questions are about this one.

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2 has an answer
- **Possible answers:** Noise; Parking or blocked driveways; Garbage or sanitation; Pets; Speeding or traffic; Construction or renovation; Home business activity; Visitors or loitering; Property upkeep; Other
- **Intended interpretation:** The single most serious concern. The follow-up block is about this one; gives a clean "most serious concern" count.

### CC3. How often has this concern happened in the past 12 months?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer
- **Possible answers:** Once; Several times; It is ongoing; Prefer not to say
- **Intended interpretation:** How often the most serious concern occurs. Separates one-off from ongoing problems.

### CC4. Did you report this concern to anyone?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer
- **Possible answers:** Yes; No; Prefer not to say
- **Intended interpretation:** Whether it was reported. Reporting rate by concern type.

### CC5. Who did you report it to? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer and CC4 is “Yes”
- **Possible answers:** HOA office; Guard; Facebook page or message; The neighbor directly; Other
- **Intended interpretation:** Where it was reported. Shows which channels residents actually use to complain.

### CC6. Why did you not report it? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer and CC4 is “No”
- **Possible answers:** I did not know where to report; I expected nothing would happen; I did not want conflict with a neighbor; I did not have time; Other; Prefer not to say
- **Intended interpretation:** Why it was not reported. Shows barriers (did not know where, expected nothing, feared conflict); supports a single reporting channel.

### CC7. How long did it take to get a response?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer and CC4 is “Yes”
- **Possible answers:** The same day; 1 to 2 days; 3 to 7 days; More than a week; I have not had a response
- **Intended interpretation:** Time to get a response. Response-time distribution; evidence for ticketing.

### CC8. Was the concern resolved?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer and CC4 is “Yes”
- **Possible answers:** Yes; Partly; No; It is too early to say
- **Intended interpretation:** Whether it was resolved. Resolution rate; the gap between complaint and fix.

### CC9. I am satisfied with how my report was handled.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer and CC4 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Satisfaction with handling. Satisfaction among those who reported.

### CC10. An advance notice or reminder would have prevented this concern.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CC2b has an answer
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Would advance notice or a reminder have prevented it. Tests the proactive-notice rationale.

### CC11. Is there any other concern about the HOA or the neighborhood that was not on the list?

- **Type:** Open text (300 characters) · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Intended interpretation:** Other concerns not listed. Coded into themes; discovery channel for problems 4 and 5.

### CC12. I feel comfortable reporting a concern to the HOA.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Comfort reporting to the HOA. Shows willingness to report.

### CC13. Concerns reported to the HOA are taken seriously.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Reports are taken seriously. Shows trust that reports lead somewhere.

### CC14. Noise in my neighborhood is kept at a reasonable level.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Noise is at a reasonable level. Community condition: noise.

### CC15. Parking in my neighborhood is orderly.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Parking is orderly. Community condition: parking.

### CC16. Garbage and sanitation in my neighborhood are well managed.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Garbage and sanitation are well managed. Community condition: sanitation.

### CC17. Pets in my neighborhood are kept under control.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CC1 includes “Pets” or CC16 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Pets are under control. Community condition: pets.

### CC18. Construction and repair work near my home is done at reasonable hours.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CC1 includes “Construction or renovation” or CC14 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Construction work is at reasonable hours. Community condition: construction.

### CC19. Visitors to my neighborhood behave respectfully.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CC1 includes “Visitors or loitering” or CC15 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Visitors behave respectfully. Community condition: visitors.


### CC20. How did you send your last complaint to the HOA?

- **Type:** Single choice · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CC4 is "Yes"
- **Possible answers:** Paper complaint form; Facebook message; Email; Phone; Told someone at the office; Through an officer or neighbor; I never filed one
- **Intended interpretation:** How complaints are filed today. Baseline for the digital complaint form. Keep CC20 to CC24 general: the complaint form covers rules, neighbors, billing, and engineering concerns, not sensitive household matters.

### CC21. I was told what action was taken on my complaint.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CC4 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Feedback on complaint action. Supports status and outcome messages.

### CC22. I knew who was handling my complaint.

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CC4 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Visibility of who handles a complaint. Supports a reference number and assigned-handler display.

### CC23. Having to name the other person and give their address made me hesitate to file. (reverse)

- **Type:** 5-point agreement scale · **Level:** Conditional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: CC4 is "Yes" or CC6 shows a reason for not reporting
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Hesitation to name the other party. Informs which fields the complaint form requires. Negatively worded: reverse. (reverse)

### CC24. I would want to follow the progress of my complaint online.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for online complaint progress tracking.

---

## House rules awareness (HR), new

_Step 12. How well residents know the rules and where they learned them. Self-rated here; the actual knowledge check (HR5) is blocked until the house rules document is supplied. Evidence for rule notices and reminders._

### HR1. I am familiar with the subdivision's house rules.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Overall familiarity with house rules. Self-rated awareness; compare with the actual knowledge check when HR5 is added.

### HR2a. I know what is expected of residents about noise.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: HR1 is Neutral, Disagree or Strongly disagree or CC1 includes “Noise”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what is expected on noise. Awareness by rule area.

### HR2b. I know what is expected of residents about parking.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: HR1 is Neutral, Disagree or Strongly disagree or CC1 includes “Parking or blocked driveways”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what is expected on parking. Awareness by rule area.

### HR2c. I know what is expected of residents about construction and renovation.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: HR1 is Neutral, Disagree or Strongly disagree or CC1 includes “Construction or renovation” or A5 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what is expected on construction and renovation. Awareness by rule area.

### HR2d. I know what is expected of residents about visitors and gate entry.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: HR1 is Neutral, Disagree or Strongly disagree or P1 does not include “None of these” or CC1 includes “Visitors or loitering”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what is expected on visitors and gate entry. Awareness by rule area.

### HR2e. I know what is expected of residents about pets.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: HR1 is Neutral, Disagree or Strongly disagree or CC1 includes “Pets”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what is expected on pets. Awareness by rule area.

### HR3a. I know what counts as a violation of the house rules.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what counts as a violation. Shows whether violations are understood.

### HR3b. I know how to report a violation.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows how to report a violation. Shows whether the reporting route is known.

### HR3c. I know what happens after a violation is reported.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Knows what happens after a report. Shows whether follow-up is visible.

### HR4. Where did you learn the house rules? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** HOA orientation; Printed or online documents; HOA website; Facebook; Neighbors; Guards; The owner or tenant of my unit; I have not learned them
- **Intended interpretation:** Where residents learned the rules. Shows whether any official channel delivers them or whether it is neighbors and guards.

### HR6. I can find the house rules easily when I need them.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can find the rules easily. Supports a rules page and reminders.


---

## Tenant orientation (TO), new

_Step 13. Whether the owner oriented the tenant before move-in, what happened to tenants who were not oriented, and eight statements shared word for word with the owner mirror. Evidence for a move-in orientation or acknowledgement step and a direct HOA to tenant channel. Shown to tenant types only._

### TO1. Before you moved in, did the owner of your unit orient you on the subdivision's rules?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Yes, fully; Yes, partly; No; Not sure
- **Intended interpretation:** Whether the owner oriented the tenant before move-in. Orientation rate among tenants (compare with OM1 as groups).

### TO2. How was it done? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, fully”, “Yes, partly”
- **Possible answers:** Told to me in person or by phone; Given a written copy; Included in the lease; Shown HOA documents
- **Intended interpretation:** How the orientation was done. Shows the format owners use.

### TO3. Which areas were covered? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, fully”, “Yes, partly”
- **Possible answers:** Noise; Parking; Construction and renovation; Visitors and gate entry; Pets
- **Intended interpretation:** Which rule areas were covered. Shows gaps in what tenants are told.

### TO4. The orientation I received was clear.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, fully”, “Yes, partly”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Orientation was clear. Quality of the orientation.

### TO5. Did anyone else orient you? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, partly”, “No”, “Not sure”
- **Possible answers:** The HOA; A guard; A neighbor; Nobody
- **Intended interpretation:** Whether anyone else oriented the tenant. Shows whether the HOA, guards or neighbors fill the gap.

### TO6. How did you learn the rules? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, partly”, “No”, “Not sure”
- **Possible answers:** HOA orientation; Printed or online documents; HOA website; Facebook; Neighbors; Guards; The owner or tenant of my unit; I have not learned them
- **Intended interpretation:** How a not-fully-oriented tenant learned the rules. Shows the real route of learning.

### TO7. Did you learn a rule only after a warning, notice, or complaint?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, partly”, “No”, “Not sure”
- **Possible answers:** Yes; No; Prefer not to say
- **Intended interpretation:** Learned a rule only after a warning, notice or complaint. Evidence for notices at the point of need.

### TO8. Did you ever break a rule without knowing it?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, partly”, “No”, “Not sure”
- **Possible answers:** Yes; No; Not sure; Prefer not to say
- **Intended interpretation:** Broke a rule without knowing. Evidence for a move-in orientation step.

### TO9. What would have helped? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and TO1 is one of “Yes, partly”, “No”, “Not sure”
- **Possible answers:** A short online guide at move-in; A printed sheet; A meeting with the HOA; Orientation from the owner
- **Intended interpretation:** What would have helped (online guide, printed sheet, HOA meeting, owner orientation). Sets how rules are delivered.

### TO10. Has the HOA ever given you the rules directly or asked you to acknowledge them?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Yes; No; Not sure
- **Intended interpretation:** Whether the HOA ever gave the rules directly or asked for acknowledgement. Evidence for a tenant account or acknowledgement step.

### TO11. Whose job should it be to inform tenants of the rules?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** The owner; The HOA; Both
- **Intended interpretation:** Whose job it is to inform tenants. Shows the expected owner and HOA roles.

### TO13. The owner and the tenant of a unit can reach each other quickly when something needs to be fixed or signed.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Owners and tenants can reach each other quickly (tenant view). Compared with OM3 as groups.

### TO14. Tenants are told the subdivision rules before or when they move in.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenants are told the rules at move-in (tenant view). Compared with OM4 as groups; a gap between owner and tenant means the handoff is not working.

### TO12. I feel prepared to follow the subdivision rules.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (TO1 is one of “Yes, partly”, “No”, “Not sure” or TO14 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Feels prepared to follow the rules. Outcome measure of orientation.

### TO15. Getting HOA forms, permits, or passes for a rented unit takes a reasonable number of steps.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Forms and passes for a rented unit take reasonable steps (tenant view). Compared with OM5.

### TO16. The owner's signature or documents for HOA forms can be obtained without long delays.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Owner signatures and documents come without long delays (tenant view). Compared with OM6.

### TO17. The right person, owner or tenant, is the one who receives the notice when a rule is broken in a rented unit.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** The right person gets the notice when a rule is broken (tenant view). Compared with OM7.

### TO18. Tenants are treated the same as owners by neighbors.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (any of TO13, TO14, TO15, TO16, TO17 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenants are treated the same as owners by neighbors (tenant view). Compared with OM8.

### TO19. Tenants are treated the same as owners by the HOA.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (any of TO13, TO14, TO15, TO16, TO17 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenants are treated the same as owners by the HOA (tenant view). Compared with OM9.

### TO20. A standard HOA orientation sheet would make it easier for owners to orient their tenants.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6) and (any of TO13, TO14, TO15, TO16, TO17 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** A standard orientation sheet would help (tenant view). Compared with OM10; supports the sheet or guide feature.


---

## Owner mirror (OM), new

_Step 14. The owner side of the same handoff, shown only to owners whose unit is rented out (A13 = Yes). The eight shared statements are identical to TO13 to TO20 (OM3 to OM10 map one to one). Owner and tenant results are compared as groups, never as pairs, because answers are anonymous._

### OM1. Do you orient your tenants on the subdivision's rules?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3) and A13 is “Yes”
- **Possible answers:** Always; Sometimes; Never
- **Intended interpretation:** Whether owners orient their tenants. Orientation rate among owners who rent out.

### OM2. How do you orient them? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: (resident is an owner (A1 = 1 to 3) and A13 is “Yes”) and OM1 is one of “Always”, “Sometimes”
- **Possible answers:** Tell them in person or by phone; Give a written copy; Include it in the lease; Show HOA documents
- **Intended interpretation:** How owners orient. Shows the format owners use; compare with TO2.

### OM3. The owner and the tenant of a unit can reach each other quickly when something needs to be fixed or signed.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3) and A13 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Owners and tenants can reach each other quickly (owner view). Compared with TO13 as groups.

### OM4. Tenants are told the subdivision rules before or when they move in.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3) and A13 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenants are told the rules at move-in (owner view). Compared with TO14.

### OM5. Getting HOA forms, permits, or passes for a rented unit takes a reasonable number of steps.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3) and A13 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Forms and passes for a rented unit take reasonable steps (owner view). Compared with TO15.

### OM6. The owner's signature or documents for HOA forms can be obtained without long delays.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3) and A13 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Owner signatures and documents come without long delays (owner view). Compared with TO16.

### OM7. The right person, owner or tenant, is the one who receives the notice when a rule is broken in a rented unit.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: resident is an owner (A1 = 1 to 3) and A13 is “Yes”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** The right person gets the notice when a rule is broken (owner view). Compared with TO17.

### OM8. Tenants are treated the same as owners by neighbors.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: (resident is an owner (A1 = 1 to 3) and A13 is “Yes”) and (any of OM3, OM4, OM5, OM6, OM7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenants are treated the same as owners by neighbors (owner view). Compared with TO18.

### OM9. Tenants are treated the same as owners by the HOA.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: (resident is an owner (A1 = 1 to 3) and A13 is “Yes”) and (any of OM3, OM4, OM5, OM6, OM7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Tenants are treated the same as owners by the HOA (owner view). Compared with TO19.

### OM10. A standard HOA orientation sheet would make it easier for owners to orient their tenants.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: (resident is an owner (A1 = 1 to 3) and A13 is “Yes”) and (any of OM3, OM4, OM5, OM6, OM7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** A standard orientation sheet would help (owner view). Compared with TO20.

### OM11. I understand my responsibilities as the owner of a rented unit.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: (resident is an owner (A1 = 1 to 3) and A13 is “Yes”) and (OM1 is one of “Sometimes”, “Never” or OM7 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Owner understands their responsibilities for a rented unit. Shows whether owners know their duties.

### OM12. I am confident my tenant knows the subdivision rules.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** Owners (types 1 to 3). Condition: (resident is an owner (A1 = 1 to 3) and A13 is “Yes”) and (OM1 is one of “Sometimes”, “Never” or OM4 is Neutral, Disagree or Strongly disagree)
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Owner is confident the tenant knows the rules. Compare with tenant HR1 and TO12 (groups, not pairs).


---

## HOA communication channels (CH), new

_Step 15. Awareness and use of the HOA Facebook account and website, whether announcements reach residents, and whether residents trust and can verify them. Evidence for the unreliable-communication problem and a verified official channel. Two items go to tenants only. Neutral wording ("the HOA's Facebook account") until the account type is confirmed._

### CH1. Are you aware that the HOA has a Facebook account?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Yes, and I follow it; Yes, but I do not follow it; No; Not sure
- **Intended interpretation:** Awareness of the HOA Facebook account (aware and following, aware not following, unaware). Shows under-promotion vs under-use.

### CH2. Are you aware that the HOA has a website?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Yes, and I have visited it; Yes, but I have never visited it; No; Not sure
- **Intended interpretation:** Awareness of the HOA website. Shows under-promotion vs under-use.

### CH3. Which do you use to get HOA information? Select all that apply.

- **Type:** Multiple choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Facebook; HOA website; Group chat; Guards; Neighbors; HOA office; None of these
- **Intended interpretation:** Channels used for HOA information. Shows where residents actually get news.

### CH4. Which one do you rely on most?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Facebook; HOA website; Group chat; Guards; Neighbors; HOA office; None of these
- **Intended interpretation:** Channel relied on most. Shows the main channel to design for.

### CH5. How often do you check HOA announcements?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Daily; Weekly; Monthly; Rarely; Never
- **Intended interpretation:** How often announcements are checked. Shows engagement with channels.

### CH6. I feel up to date with HOA announcements.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Feels up to date. Self-rated reach; compare with missed announcements (CH7).

### CH7. In the past 12 months, did you miss an announcement you later wished you had seen?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Never; Once; Several times
- **Intended interpretation:** Missed an announcement they later wished they had seen. Missed-announcement rate; evidence for phase-wide notices.

### CH8. What did you miss? Select all that apply.

- **Type:** Multiple choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CH7 is one of “Once”, “Several times”
- **Possible answers:** A schedule or closure notice; A rule change; A meeting; An event; Other
- **Intended interpretation:** What was missed. Shows which kinds of notices are missed most.

### CH9. How did you find out you had missed it?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CH7 is one of “Once”, “Several times”
- **Possible answers:** A neighbor told me; A guard told me; A later notice from the HOA; Other; Prefer not to say
- **Intended interpretation:** How the resident found out. Shows informal routes.

### CH10. I am confident I can tell whether a message that claims to be from the HOA is real.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can tell whether an HOA message is real. Shows the need for a verified official channel.

### CH11. Have you ever been unsure whether an announcement was official?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Never; Once; Several times
- **Intended interpretation:** Unsure whether an announcement was official. Frequency of doubt; evidence for a verified channel.

### CH12. How would you check?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CH11 is one of “Once”, “Several times”
- **Possible answers:** Ask a neighbor; Ask a guard; Visit the office; Look at the website; I would not check
- **Intended interpretation:** How the resident would check. Shows the checking route.

### CH13. Have you sent a message to the HOA and gotten no reply?

- **Type:** Single choice · **Level:** Default · **Source:** new
- **Shown to:** All six resident types. Hidden from general residents (A11 = "I have not done any HOA transaction", or A14 = "someone else in the household does").
- **Possible answers:** Yes; No; I have never sent one
- **Intended interpretation:** Sent a message with no reply. Share who got no reply; evidence for responsiveness and ticketing.

### CH13b. How long did you wait?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** All six resident types. Condition: CH13 is “Yes”
- **Possible answers:** Up to 3 days; 4 to 7 days; 8 to 14 days; More than 14 days
- **Intended interpretation:** How long they waited. Wait-time distribution for unanswered messages.

### CH14. Were you told how to get HOA announcements when you moved in?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Yes; No; Not sure
- **Intended interpretation:** Tenants: told how to get announcements at move-in. Shows whether tenants are reached from day one.

### CH15. Do you receive HOA announcements directly or through someone else?

- **Type:** Single choice · **Level:** Conditional · **Source:** new
- **Shown to:** Tenant types (5, 6). Condition: resident is a tenant type (A1 = 5 or 6)
- **Possible answers:** Directly; Through the owner; Through neighbors; Not at all
- **Intended interpretation:** Tenants: receive announcements directly or through someone else. Evidence for a direct tenant channel.

### CH16. HOA announcements are easy to find.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Announcements are easy to find. Shows findability.

### CH17. HOA announcements are posted early enough for me to act on them.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Announcements are early enough to act on. Shows timeliness.

### CH18. HOA announcements are written in a way that is easy to understand.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Announcements are easy to understand. Shows clarity.

### CH19. The HOA's Facebook account is easy to use for getting information.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CH1 is one of “Yes, and I follow it”, “Yes, but I do not follow it”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** The HOA Facebook account is easy to use (those who know it). Usability of the account.

### CH20. The HOA website is easy to use for finding information.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: CH2 is “Yes, and I have visited it”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** The HOA website is easy to use (those who visited it). Usability of the website.

### CH21. HOA announcements reach tenants as well as owners.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of CH6, CH16 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Announcements reach tenants as well as owners. Shows whether tenants are left out.

### CH22. I can ask a question about an announcement and get an answer.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of CH10, CH18 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Can ask about an announcement and get an answer. Shows two-way communication.

### CH23. The information on one HOA channel matches the information on the others.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: any of CH10, CH17 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Information is consistent across channels. Shows the need for one source of truth.


---

## Accessibility needs (AC)

_Step 16 (shown to everyone). Voluntary questions about access needs, shown to every respondent, with Not applicable where useful. The follow-up on the kind of difficulty (AC1) sits in step 1 and appears only after Yes to the disability question. Evidence for the accessible version and delegated use._

### AC2. Going to the HOA office in person is difficult for me or for someone in my household.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Going to the office is difficult for the household. Evidence for remote service for people with mobility limits. Negatively worded: reverse. (reverse)

### AC3. Larger text, higher contrast, or screen reader support would help me or someone in my household use an online form.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Larger text, contrast or screen reader would help (combined). Overall accessibility demand.

### AC4. If an online service were available, who would use it for the household member who needs help?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** The person themselves; A family member; A caregiver or authorized representative; Not applicable
- **Intended interpretation:** Who would use the service for the household member who needs help. Shows delegated or helper use.
- **Per-answer meaning:**
  - `the_person_themselves`: The person themselves would use it.
  - `family_member`: A family member would use it for them.
  - `caregiver_or_rep`: A caregiver or authorized representative would use it for them.
  - `not_applicable`: This does not apply to your household.

### AC5. HOA forms are easy to read and understand.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** HOA forms are easy to read and understand. Shows form readability.

### AC6. People in my household who need help can use a website on their own.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** People who need help can use a website on their own. Shows independence with online services.

### AC7. A text size option would help me or someone in my household use an online form.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: AC3 is Agree or Strongly agree or AC1 includes “Difficulty seeing” or AC1 includes “Difficulty reading or understanding forms”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Text size option would help. Feature-specific demand.

### AC8. A high-contrast option would help me or someone in my household use an online form.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: AC3 is Agree or Strongly agree or AC1 includes “Difficulty seeing”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** High-contrast option would help. Feature-specific demand.

### AC9. A screen reader option would help me or someone in my household use an online form.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: AC3 is Agree or Strongly agree or AC1 includes “Difficulty seeing”
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Screen reader option would help. Feature-specific demand.

### AC10. The HOA office and common areas are easy to enter and move around in.

- **Type:** 5-point agreement scale · **Level:** Default · **Source:** new
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** The office and common areas are easy to enter. Shows physical access.

### AC11. I would trust a family member or representative to submit forms for me online.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: AC6 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Would trust a family member or representative to submit forms online. Supports delegated submission.

### AC13. Instructions in simple words and short steps would help me or someone in my household use an online service.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new
- **Shown to:** All six resident types. Condition: AC5 is Neutral, Disagree or Strongly disagree
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree · Not applicable  (meaning of each point: see scale sections above)
- **Intended interpretation:** Simple words and short steps would help. Supports plain-language, stepwise forms.


### AC14. A printed copy with larger text would help me or someone in my household.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types. Condition: A4 is "Yes"
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Demand for large-print copies among households with a disability or mobility limitation.

### AC15. A map is easy for me to read and use.

- **Type:** 5-point agreement scale · **Level:** Optional · **Source:** new-v3
- **Shown to:** All six resident types
- **Possible answers:** Strongly disagree · Disagree · Neutral · Agree · Strongly agree  (meaning of each point: see scale sections above)
- **Intended interpretation:** Map usability. A low score among residents with visual or physical difficulty (A4) means a map cannot be the only way to show a detour. Always provide the text version with it.

---

## Open problem discovery (O) and interview invitation

_Step 17. Discovery channel for problems the survey did not name. O1 lists 13 problem categories with checklists, including street or event closure permits, which the CL section now also covers in depth; O2 and O3 are open text with a no-names hint; IV1 invites residents to a follow-up interview._

### O1. Besides what was asked, which of these HOA-related problems have you experienced? Select all that apply.

- **Type:** Checklist by category · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** 13 problem categories (listed below), each with a checklist; plus Other and None of these.
- **Intended interpretation:** Problems experienced, by 14 categories with checklists (13 plus street or event closure permits in v2). Core discovery measure; counts per category and per choice. May reveal problems 4 and 5.

#### O1 category: Water supply or interruptions

- Frequent water interruptions or no water supply: Counts taps running dry several times a week, or a supply that is often completely off.
- Water interruptions happen without advance notice: Counts the water suddenly going off with no text, announcement, or posted notice beforehand.
- Scheduled interruptions are announced too late: Counts notices that arrive on the same day, or after the water is already off, leaving no time to store water.
- Water stays out for many hours or days: Counts outages that last half a day or longer, or that run for several days.
- Low water pressure: Counts a weak trickle at the tap, a shower that barely runs, or water that cannot reach the second floor.
- Dirty, discolored, or foul-smelling water: Counts brown, yellow, or cloudy water, rust or sediment, or a chlorine or sewage smell.
- Leaking or broken water pipes are not repaired quickly: Counts burst or leaking pipes in the street or common areas that stay unfixed for days.
- No alternative water source during outages (tanker or refill): Counts having no water tanker, refilling station, or shared tap to turn to when the supply is off.
- Unclear who to contact or how to report a water problem: Counts not knowing which number, office, or person to call when the water has a problem.
- No updates on when the water will return: Counts waiting with no word on when the supply will be restored.
- Other

#### O1 category: Power interruptions or electrical hazards

- Frequent power interruptions: Counts the lights going out several times a week, even for just a few minutes.
- Power outages with no announcement: Counts blackouts with no notice of when, why, or how long they will last.
- Hanging, exposed, or unsafe electrical wires: Counts low-hanging cables, bare wires, or tangled lines on posts that could shock someone or start a fire.
- Slow follow-up on reported power problems: Counts reports of outages or sparking lines that take days to get any response.
- Voltage drops or flickering lights: Counts lights that dim or flicker, or appliances that struggle to run when others are on.
- Appliances damaged by power surges: Counts a TV, refrigerator, or aircon that broke after a sudden spike or when power came back.
- Electric posts that are leaning, damaged, or too close to houses: Counts tilted or cracked posts, or poles and transformers that sit very close to homes.
- Other

#### O1 category: Garbage collection

- Missed collection days: Counts the garbage truck skipping a scheduled day without coming at all.
- Collection schedule is unclear: Counts not knowing which days or what time the truck passes your street.
- Garbage left uncollected for days: Counts bags piling up at the curb for several days after the usual pickup.
- Improper waste segregation not enforced: Counts wet and dry waste, recyclables, or hazardous items mixed in one bin with no reminders.
- Foul odor or pests from garbage areas: Counts bad smells, flies, rats, or roaches around collection points or bins.
- Garbage trucks come at inconvenient or noisy hours: Counts trucks that pass very early in the morning or late at night with loud engines or banging bins.
- Not enough trash bins or collection points: Counts overflowing bins, or having no place nearby to put garbage out.
- Other

#### O1 category: Street lights

- Lights not working: Counts street lights that are burnt out or never turn on.
- Areas that are too dark at night: Counts corners, alleys, or stretches with no light that feel unsafe to walk through.
- Repairs take too long: Counts broken lights that stay dark for weeks after being reported.
- Lights stay on during the day: Counts street lights that burn in broad daylight and waste power.
- Flickering or dim lights: Counts lights that blink on and off, or give too little light to see by.
- Unclear who to report a broken light to: Counts not knowing whether to tell the HOA, the guard, or the power company.
- Lights are blocked by trees or poles: Counts branches or structures that cover the light and leave the street dark.
- Other

#### O1 category: Roads or drainage

- Potholes or damaged roads: Counts holes, cracks, or sunken sections that damage tires or cause accidents.
- Flooding or poor drainage: Counts streets or yards that fill with water during ordinary rain.
- Blocked or clogged drains: Counts canals or drains packed with trash, mud, or leaves that stop the water from flowing.
- Road repairs are slow or left unfinished: Counts patching or concreting that drags on for weeks, or is abandoned halfway.
- Missing or faded road signs and markings: Counts missing speed-limit or stop signs, and worn lane or crossing paint.
- Floodwater stays for hours after the rain: Counts water still standing in the street long after the rain has stopped.
- Broken or uncovered drain covers: Counts open manholes or cracked covers that people or vehicles could fall into.
- Other

#### O1 category: Noise or curfew concerns

- Loud parties or gatherings: Counts celebrations, drinking sessions, or gatherings that run past a reasonable hour with loud music or shouting.
- Construction noise outside allowed hours: Counts hammering, drilling, or cement mixers running very early, late at night, or on Sundays.
- Curfew hours are unclear or unenforced: Counts not knowing the quiet hours, or rules that exist but nobody follows.
- Videoke or loud music at night: Counts karaoke or speakers that carry into your home after bedtime.
- Loud vehicles or motorcycles passing at night: Counts revving, modified mufflers, or honking in the middle of the night.
- Noise complaints are not acted on: Counts complaints made to the guard or HOA that get no response or follow-up.
- Noise from home-based shops or nearby businesses: Counts machines, customers, deliveries, or music from a store or workshop nearby.
- Other

#### O1 category: Parking

- Not enough visitor parking: Counts guests having nowhere to park, so they leave cars in the street.
- Vehicles blocking driveways or roads: Counts cars that block your gate or driveway, or narrow the road so others cannot pass.
- Parking rules are unclear: Counts not knowing where parking is allowed, for how long, or who may park.
- Parking in front of other homes without permission: Counts cars left in front of your house by people who are not your guests.
- Illegal parking near the gate or on corners: Counts vehicles parked at corners, near the entrance, or on the sidewalk that block the view or traffic.
- Violators are not reminded or penalized: Counts repeat offenders who never get a warning, sticker, or fine.
- Large vehicles or trucks parked on the street for long periods: Counts trucks, vans, or tricycles left parked on the street for days.
- Other

#### O1 category: Security patrol

- Guards not visible or not patrolling regularly: Counts rarely seeing guards on the streets, or no rounds at night.
- Slow response to concerns: Counts waiting a long time for a guard to respond to a call or report.
- Procedures are unclear: Counts not knowing how to register a visitor, report an incident, or ask for help.
- Long queues or delays at the gate: Counts lines of vehicles waiting at the entrance during busy hours.
- Guards are not alert or are away from their posts: Counts guards who are asleep, on their phones, or missing from the gate.
- Strangers or unregistered vehicles enter easily: Counts people or vehicles that get in without being asked who they are or whom they are visiting.
- Incidents or lost items are not followed up: Counts reports of theft, lost belongings, or disturbances that never get an update.
- Other

#### O1 category: Renovation permits

- Requirements are unclear: Counts not knowing which papers, plans, or deposits are needed before work can begin.
- Approval takes too long: Counts waiting weeks for a permit while the project is on hold.
- Difficulty reaching the engineer or office in charge: Counts unanswered calls or visits when you try to reach the person who approves permits.
- Neighbors are not informed about the work: Counts construction starting next door with no notice about the schedule or noise.
- Workers and materials block the road: Counts sand, gravel, or tools piled in the street, or work trucks that block passage.
- No follow-up or inspection after approval: Counts work that goes ahead with no check on whether it follows the permit.
- Other

#### O1 category: Pet or animal concerns

- Stray animals: Counts loose dogs or cats roaming the streets with no owner nearby.
- Pets not kept leashed or contained
- Noise from animals: Counts barking dogs, crowing roosters, or howling at night that disturbs your sleep or rest.
- Pet waste left on streets or common areas: Counts droppings left on sidewalks, in front of gates, or on the court or playground.
- Aggressive or biting animals: Counts dogs that chase, growl at, or bite people or other animals.
- Stray animals scatter garbage: Counts dogs or cats tearing bags open and spreading trash on the street.
- Pet rules are unclear or unenforced: Counts not knowing the rules on pets, or rules that are never followed up.
- Other

#### O1 category: Common areas or facilities

- Clubhouse, court, or playground not well maintained: Counts broken lights, peeling paint, or worn equipment in the shared amenities.
- Gate or perimeter fence damaged: Counts broken gates, holes in the fence, or sections that let people through.
- Overgrown grass or untrimmed trees in common areas: Counts tall grass, or branches hanging over the road, walkways, or wires.
- Facility reservation is difficult or unclear: Counts hard-to-follow steps or schedules when booking the clubhouse or court.
- Facilities are closed or hard to access: Counts locked amenities, limited hours, or no one around who holds the key.
- Facilities are dirty or lack basic supplies: Counts unclean restrooms or spaces, or missing water, soap, or lights.
- Playground or court equipment is unsafe: Counts rusty swings, loose hoops, or broken surfaces that could hurt a child.
- Other

#### O1 category: Disputes between neighbors

- Boundary or fence disagreements: Counts arguments over where a lot line, wall, or fence should stand.
- Complaints are not mediated: Counts conflicts you reported that nobody stepped in to settle.
- Unclear process for filing a complaint: Counts not knowing where, how, or to whom to file a complaint.
- Walkways or shared spaces are obstructed: Counts items, plants, or vehicles placed on sidewalks or shared paths.
- Harassment or rude behavior by neighbors: Counts shouting, threats, insults, or repeated unwelcome behavior.
- Shared drainage or tree branches cause conflict
- Unclear who handles disputes in the HOA: Counts not knowing which officer or committee takes neighbor disputes.
- Other

#### O1 category: Street or event closure permits

- Unclear how to apply for a street or event closure permit
- Permit approval takes too long
- Closure notices reach residents too late
- No notice of closures that affect my street
- Detours or rerouting are unclear
- Streets stay closed longer than announced
- Closures block access for emergency vehicles
- Event organizers do not restore the street afterward
- Closure rules are not applied equally
- Other

### O2. Is there any other problem with HOA services that you would like us to know about?

- **Type:** Open text (500 characters) · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Intended interpretation:** Other HOA service problems. Coded into themes.

### O3. What other problems do you and your household face in the community, even if they have nothing to do with the HOA?

- **Type:** Open text (500 characters) · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Intended interpretation:** Community problems unrelated to the HOA. Coded into themes; scope check.

### IV1. Would you be open to being contacted for a possible follow-up interview?

- **Type:** Single choice · **Level:** Default · **Source:** v1
- **Shown to:** All six resident types
- **Possible answers:** Yes; No
- **Intended interpretation:** Willingness to be interviewed. Sizes the interview pool; opens the contact form.
- **Per-answer meaning:**
  - `yes`: You are open to a possible follow-up interview.
  - `no`: You prefer not to be contacted for an interview.


---

## Items removed in v2 (present only in live v1)

- **C1 to C3** (C1 to C14 in the plan): street and event closure permit experience. Stay retired: the new CL section replaces them.
- **F2**: likelihood of requesting a closure permit online. Retired in the first v2 draft and **restored** in this revision as a Default item, because the panel asked for closure permits and notices. The dashboard still skips F2 when absent in v1 data.
- **B12** (photo of a document) and **B17** (help from someone you trust): removed as unnecessary (R1/F4 and B18 cover them).
- **Not built yet:** HR5 (three house-rule scenario knowledge checks) and CH9b (check against a real recent announcement).

## Group comparisons planned in the synthesis

| Comparison | Items | How |
| --- | --- | --- |
| Owner vs tenant view of the handoff | TO13 to TO20 vs OM3 to OM10 | Same wording; compare group means and % agreeing; never pair respondents |
| Orientation reported by tenants vs owners | TO1 vs OM1 | Group percentages |
| Homeowner vs tenant experience | H set vs T set | Compare category means; wording differs |
| Newer vs long-term residents | A9, A12 vs HR, CH, CC4 | Buckets: under 3, 3 to 9, 10+ years |
| With vs without disability | A4 vs AC set, B set | Group means |
| Devices and readiness | B1 vs B10 to B16, F set | Group means; assisted-completion share |
| Households with and without construction work | CN set vs S set, P5 | Group means, and trips (CN3) against S2 |
| Approval time against the published one week | CN4 vs H7 | Percent of households over one week |
| Office days fit | CN6, S11 vs A10, F21 | Whether representative users report better fit |
| Printer access and signature preference | DF2, DF3 vs B19, F20 | Share who cannot print and prefer office or representative signing |
| Acceptance of the automatic check | AV1, AV3, AV4 vs R1, R6, A4 | Group means. A low AV3 is a design warning |
| Amenity users by type | AM4 to AM9 by A1 | Owners vs tenants, with AM11 for tenants |
| Notice channel fit | CL9, NT1 vs B18, CH3 | Channel preferred vs channel currently used |
| Delegation scope | DA1, DA2 vs A10, AC4, AC11 | Who residents would authorize vs who acts today |
| Missed announcements by channel | AN1, AN2 vs B18, A1 | Share who missed notices by main channel and by resident type |
| Assembly awareness against attendance | AN6, AN7, AN8 vs A1, A10 | Owners vs absentee and OFW owners. Who could not attend and would name a representative |
| Detour format | CL10 vs A4, AC15, age group | Map vs text preference, with usability of a map for residents with difficulty |
| Surprise unavailability | AN10, AN11 vs AM1, AM7 | Amenity users who were not told, and whether reason labels are enough |
| Need against interest | FN1 to FN13 vs the matching F items | Gap between importance and stated interest for each feature group |

## What the results will decide

- Whether amenity reservations, closure permits, and the construction chain are built in the first release or later (F2, F15, F17, F18 and the F8 ranking).
- Whether the automatic check shows an explicit "a person will review this" notice (AV3, AV4).
- Whether signed copies are uploaded, signed on screen, or signed at the office (DF3).
- Which notice channels the platform sends through (NT1, CL9).
- Whether the payment log is shown to residents as monthly totals (AM9, AM10, AM14).
- Whether an announcement board, calendar, and assembly notice are built, and in what release (AN2, AN3, F24, F25, F26, FN8).
- Whether the detour is a map, text, or both (CL10, AC15, F29).
- Which features are necessary and well received, using the rules below.

## Deciding whether a feature is necessary and well received

A feature is judged on four measures, not on interest alone.

| Measure | Source | How to compute |
| --- | --- | --- |
| Need | FN1 to FN13 | Percent answering Very important or Essential, excluding "I do not understand this feature" |
| Interest | The matching F items | Percent answering Likely or Very likely, among those shown the item |
| Reach | The problem items for that feature (see evidence map) | Percent who reported the problem the feature solves, among those it applies to |
| Concern | FN14, FN15, F9, and the privacy or trust items (R, AM9, AM14, AV4) | Percent who would not use it or who report a barrier, plus coded themes |

Suggested thresholds (agree these with the adviser before data collection and write them into Chapter 3, so they are not chosen after seeing the results): high is 60 percent or more, middle is 40 to 59 percent, low is below 40 percent. These are suggestions and are not validated.

| Need | Interest | Verdict | Action |
| --- | --- | --- | --- |
| High | High | Necessary and well received | Build in the first release |
| High | Low or middle | Needed, but something blocks use | Keep. Check F9, DF2, AV4, and R items for the barrier. Add support or an office-assisted option |
| Low or middle | High | Wanted, not necessary | Build after the core features, and only if the effort is small |
| Low | Low | Not supported by the data | Drop or list as future work |

Additional rules:

1. Reach counts. A feature with high need and high interest but very low reach is a targeted feature, not a core one. State this plainly.
2. Report every feature for the whole sample and for these groups: households with a PWD or physically hindered member (A4), tenants, absentee or OFW owners, households with construction work in the last 12 months, and amenity users.
3. A feature that misses the overall thresholds but scores high in a target group stays as a targeted feature. This matters most for the accessibility group, because accessibility is the main objective. Report the group size next to every percentage, and describe small groups in words without applying the thresholds. Agree a minimum group size with the adviser (for example, under 10 respondents is descriptive only).
4. Treat stated interest as an upper bound. Rank features by need and reach first, and use interest to confirm.
5. A feature the HOA office will not maintain is not necessary, however popular. Confirm with the HOA that staff will post announcements, approve closures, and record amenity payments before a feature enters the final list.
6. Use the answers to "I do not understand this feature" to fix cards before judging the feature.
7. Do not lock the feature list in Objective 2 until this analysis is done. Chapter 1 should say the list rests on the survey results.

### Feature groups and evidence map

| Feature group | Need | Interest | Reach (problem items) | Concern (barrier items) |
| --- | --- | --- | --- | --- |
| Visitor and worker pre-registration | FN1 | Existing pre-registration F item | P section | F9, R items |
| Online owner and tenant forms | FN2 | Existing forms F item | DF1, DF4, CN7, T section | F9, DF2, DF3 |
| Online registration with ID check | FN3 | Existing registration F item | R section, S section | R1 to R13, AV4 |
| Requests and complaints with status tracking | FN4 | F5, F21, F23 | S8, CC20 to CC22, CN10 | F9, CC23 |
| Construction permits, worker IDs, work permits | FN5 | F17, F18 | CN1 to CN4, CN8, CN9, CN12 | R14, R15, CN7 |
| Amenity reservations and availability | FN6 | F15, F16, F27 | AM2, AM3, AM7, AN9, AN10 | AM9, AM14, AN11 |
| Street closure permits, notices, detour | FN7 | F2, F19, F29 | CL1 to CL5 | CL10 result, AC15 |
| Announcement board, calendar, assembly notices | FN8 | F24, F25, F26, F28, F30 | AN1 to AN4, AN6, AN7 | AN13, FN14 |
| Printable copies of forms | FN9 | F20 | DF2, DF3 | DF7, B19 |
| Automatic check | FN10 | AV1 | DF4 | AV3, AV4, FN15 |
| Representative access | FN11 | DA1, DA2 | A10, AC4, AC11, CN2 | DA3, DA5 |
| Appointment slots | FN12 | F22, SC2 | CN6, S11 | SC1 |
| Accessible version | FN13 | F6 | AC items | AC15 |

Verdict sheet (fill in after data collection):

| Feature group | Need % | Interest % | Reach % | Concern % | Target group results (with n) | Verdict | Release |
| --- | --- | --- | --- | --- | --- | --- | --- |
| (one row per feature group above) |  |  |  |  |  |  |  |

## Priority tiers, if the survey must be cut

| Tier | Keep | Items |
| --- | --- | --- |
| 1: must keep | Needed to answer the panel notes and the main objectives | F2, F15, F20, F21, F23, AV1, AV3, CL1 to CL5, CL10, AM1 to AM9, CN1 to CN6, DF1 to DF3, DA1, SC1, AN1 to AN6, F24, F25, F27, FN1 to FN14 |
| 2: keep if time allows | Strengthens design decisions | AM10 to AM13, CN7 to CN13, CL6 to CL9, DF4 to DF7, AV2, AV4, AV5, NT1 to NT3, DA2 to DA5, SC2, R14, R15, AN7, AN8, AN10, AN12, F26, F28, F29, F30, FN15, FN16, AC15 |
| 3: move to interviews | Detail that fits a conversation better | AM14, R16, AC14, B20, F16, F22, AN9, AN11, AN13, F31 |

Size and time (estimate, not tested): the additions bring the instrument to roughly 330 question rows. Because of gating, a typical respondent sees roughly 40 to 55 of the new items, adding an estimated 8 to 11 minutes (12 to 15 for a household that did construction and booked an amenity). Show each feature card once and ask FN and F on the same screen. Run a timed pilot with 5 to 8 residents before launch. If the median total time is over about 15 minutes, apply the tier cuts above.

## Gating summary for the new items

- Default for everyone: AM1, CL2, CL10, AN1, AN3 to AN6, DF1, DF5, AV1, AV3, NT1, DA1, SC1, F2, F15, F20, F21, F23, F24, F25, F27, FN1 to FN14, B19.
- Default except for general residents (A11 = no transaction, or A14 = someone else): CL1, AN2, DF3, S11. See "General resident gating".
- Gated by A5 "Yes" (construction chain): A5b, CN1 to CN13, R14 to R16, F17, F18.
- Gated by AM1 (amenities used): AM2 to AM14, AN10.
- Gated by CL1 or CL2: CL3 to CL7.
- Gated by CC4 "Yes": CC20 to CC23.
- Gated by earlier answers: AV2 and AV5 (AV1), DA2 to DA4 (DA1), F16 (F15), F22 (F1, F3, F4, F5), AN7 and AN8 (AN6), F31 (F25).

## General resident gating

Two screeners decide who is a general resident: **A11** ("I have not done any HOA transaction") for every resident type, and **A14** ("someone else in the household does") for household members (A1 = 4 or 6). A14 is asked only of household members and sits right after A11.

| Group | Questions | Rule |
|---|---|---|
| Whole steps hidden | Current HOA service access (S), Registration, ID verification and data privacy (R), Homeowner set (H) and Tenant set (T) | Hidden if A11 = no transaction, or A14 = someone else |
| Experience items hidden | P4, P6, P7, CL1, AM2 to AM14, AN2, AN10, DF2 to DF4, CC12, CC13, CH7, CH11, CH13 | Hidden if A11 = no transaction, or A14 = someone else |
| Kept for everyone | Digital access (B), feature interest (F, FN), AM1, CL2 to CL10, AN1, AN3 to AN9, AN11 to AN13, DF1, DF5 to DF7, AV, NT, DA, SC, CC (other than CC12 and CC13), HR, CH (other than CH7, CH11 and CH13), AC, O | Awareness, interest, and preference questions that do not need past HOA use |
| A14 = "myself" or "shared" | Everything above | Treated like any resident with transaction experience |

Effect in the draft: an owner with no transaction sees about 133 questions instead of 177, and a household member who leaves HOA matters to someone else sees about 131 (owner member) or 141 (tenant member). Hidden questions are stored as `not_shown`.

Analysis note: report general residents as their own group. Do not mix their awareness and interest answers with transaction-experience results.

## Open points to confirm before launch

1. Is the live v1 form already collecting responses? This decides how the versioning rule applies.
2. Can tenants reserve amenities? The official form lists rates for homeowners and authorized guests only. The answer sets the wording of AM11.
3. Confirm the current office days (submission, releasing, gate pass signing) with the HOA, because CN6 and S11 depend on them.
4. Confirm with the adviser what policy or house rule anchors the closure permit feature, because CL items cite curfew and noise hours.
5. The official amenity form lists some night rate hours that look like typing errors (for example "6.01AM-9.00PM"). Confirm with the HOA before any item mentions amenity hours.
6. Decide whether to name the official forms (for example "Complaint Action Form") in the questions.
7. Confirm who would post and approve announcements (HOA staff, the Board, or both) and whether the HOA will commit to keeping the board current.
8. Confirm whether text delivery is affordable. Keep the cards from promising instant text delivery.
9. Agree the thresholds and the minimum group size with the adviser before data collection.
10. Confirm who may attend general assemblies (owners only, or tenants too), because AN6 to AN8 depend on it.
11. Confirm what the community calendar shows: only HOA events and approved closures, or also resident bookings and events. Decide before F25 and AN11 are worded.
12. Decide whether FN16 duplicates O1 to O3 and merge if so.
13. Confirm the number of households in the subdivision so the sampling plan and group sizes are realistic.
