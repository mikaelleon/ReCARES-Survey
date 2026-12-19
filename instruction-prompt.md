# ReCARES NAS: session hand-off prompt

## 1. Purpose and how to use this file

This file carries the full context of a long earlier session so a new Claude session in this same project can continue without losing decisions. Paste it (or point the new session at it) as the first message. Read all of it before acting. Then ask the user what to do next, or continue from section 7.

Do not redo finished work. Do not change the real survey code until the user gives the go signal described in section 3.

## 2. Project

- **Name:** ReCARES NAS. A homeowners' association (HOA) digital-accessibility needs-assessment survey, tied to a research paper (`ReCARES_final_v4.md`, refocused on Digital Accessibility).
- **Stack:** Next.js 14 static export, React 18, TypeScript, Firebase/Firestore, plain CSS.
- **Survey is data-driven.** Types and engine are in `survey/model.ts`:
  - `QuestionDef`, `StepDef`, `Condition`.
  - Condition ops: `eq`, `neq`, `in`, `notIn`, `includes`, `notIncludes`, `answered`, `unanswered`, `and`, `or`.
  - Options and steps can carry `showWhen`.
  - Question types: single, multi, likert, text, number, nested_multi.
  - `evalCondition`, `visibleQuestions` decide what a respondent sees.
- **Built-in draft:** `DRAFT_INSTRUMENT_V2` in `survey/draftInstrumentV2.ts`: 320 questions in 25 steps.
- **Live survey:** v3 is published (built from the draft through the admin builder's "From built-in"). Published versions are read-only. Any change needs a new draft (planned: v4). v2 is archived with its 1 response.
- **Other survey files:** `survey/objectives.ts` (objective code per question), `survey/rewordsV2.ts` (76 plain-word rewrites), `survey/lint.ts`, `scripts/test-survey-v2-branching.cjs`.
- **Admin builder:** `/admin/survey` (needs login). Public survey: `/survey`.
- **Dev server:** `npm run dev`, port 3000, started through the preview tool (name `dev` in `.claude/launch.json`).
- **General resident definition (current real code):** A11 is `no_transaction_yet`, or a household member (A1 = 4 or 6) with A14 = `someone_else`. General residents skip experience questions and keep awareness, interest and preference questions. See section 5 for the new A10-based rule in the preview.
- **A1 values:** 1 homeowner living in unit, 2 OFW homeowner, 3 absentee homeowner, 4 household member of a homeowner, 5 tenant, 6 household member of a tenant.

## 3. Standing rules from the user

1. **Dev-only preview first.** Every change is applied to the standalone dev preview (`dev-preview/survey-preview.html`) only. The user checks it by hand. Only after the user gives a **go signal** do you change the real survey code (`survey/draftInstrumentV2.ts` etc.). At that point the user expects a big swarm ("mega cook"): multiple parallel subagents, each owning separate files.
2. **No commit or push** unless the user asks. Nothing in this work is committed.
3. **Never publish, change or archive the live survey** (v3) without an explicit ask. Never write to Firestore without asking first.
4. **Never enter credentials.** The user logs in themselves.
5. **Paper and photo route is deferred.** Do not build it yet. (Idea only: printable short form, team data-entry screen with a source field, consent and retention note for photos.)
6. **After EVERY dev-preview change, post a table in chat.** It must show: questions per category, categories left, pages left, what changed, and visible-question counts per respondent path. Saved as a memory file `feedback_preview_change_table.md`.
7. **Task list.** Use `mcp__ccd_turn__update_plan` with the first tool call of any editing turn, advance as steps finish, and call `mcp__ccd_turn__wrap_up` before the closing message. Wrap-up recap 300 characters or less; button labels 1 to 3 words.
8. **Style.** Chat replies are terse caveman style (drop articles, filler, hedging). Code, commits, docs and warnings are written normally. **No em dashes in resident-facing text.**
9. **Processes.** Stop only processes you started. The dev server (port 3000) was started by the earlier session.
10. **`dev-preview/` folder.** It is untracked. Delete it only when the user says so. The rewrite files and the generator script are also untracked.
11. **Quality bar.** The Harvard PSR "Tip sheet on question wording" and the adviser's seven instructions (below).

### Harvard PSR tip sheet (what it says, what it does not)

- Keep the questionnaire short; title each section; start with easy general questions; put sensitive questions near the end; rotate similar items.
- Avoid agree/disagree scales (acquiescence bias); prefer direct questions with labelled answers.
- Avoid double-barreled questions; avoid jargon; give a reference time frame; offer "Other"; pretest.
- It gives **no per-page question count.** The 5 to 10 per page (cap 12) used in this work is the earlier session's own judgment, not Harvard's.

### Adviser's seven instructions

1. **Purpose:** needs assessment. Each question answers "why do residents need this?"
2. **Alignment:** every question matches an objective and what the team needs to know, so each feature can be explained to the panel.
3. **Content:** ask about features and what the system should include. Not interface details (colors, fonts).
4. **Structure:** group by topic. Start with how things are done now (current process), then the problems, so the current process shows what the system replaces.
5. **Scale:** he showed a Likert 1 to 4 as an example so answers can be counted and features ranked. The survey uses 5 points with a midpoint; ask the adviser if 1 to 4 is required.
6. **Format:** paper, photo and online options because not everyone has internet. A Google Form in the Camella group chat is acceptable to him.
7. **Interviews:** prepare questions ahead, record on a phone. Survey and interviews are proof at the defense.

## 4. Design decisions, in order

Everything below is the user's decision, not chat.

1. **Paper:** remove the VAWC angle and refocus on Digital Accessibility (`ReCARES_final_v4.md`).
2. **Survey .md** updated from the gap-analysis file, then **survey code matched to the .md** (new CN, CL, AM, AN, DF, AV, NT, DA, SC steps; reworked F8, F9, H1, T1; F2 restored).
3. **General-resident gating.** Household members who do not handle HOA matters, and anyone with no HOA transaction, skip experience questions. New screener A14 for household members.
4. **Guide with diagram.** `docs/survey-logic-and-question-guide.md`, with a routing flowchart and per-question format (screening question, category link, purpose, effect, answers).
5. **Reorder the steps:** current process, then problems, then features, then sensitive items last (ID and privacy, accessibility, interview contact). A4 (disability), AC1 and F6 moved late. Open problems (O1 to O3) got their own step before features.
6. **Objective code on every question** in code (`survey/objectives.ts`) and both .md files. Survey-only code `O-ROUTE` for routing and comparison questions. Objectives 3 to 5 (implementation, ISO 25010, SUS) have no questions.
7. **Rewording** (`survey/rewordsV2.ts`): 76 questions in plain words (double-barreled, jargon, missing time frames, F6 and AC7 interface-detail wording). Answer ids, order and counts unchanged.
8. **Survey v3 published live** (builder). Draft created with "From built-in", then published at the user's explicit choice.
9. **Admin UI/UX and mobile pass** with `charles-polish` and subagents (builder preview, shell, members, responses, inquiries, reviews, dialogs). Dev-preview page of the survey was deleted afterwards at the user's request.
10. **Standalone dev-only preview HTML** (no saving, no network, no storage). Preview-only rewrites: 159 agree/disagree items turned into direct questions with their own answer labels, 21 kept as written, 14 bundled items split into 28.
11. **Preview follows the survey's show/hide rules** (questions, options, hints, pages). A "Survey rules ON/OFF" toggle shows all.
12. **Page regrouping in the preview:** 25 pages to 34 (split big pages by sub-topic), then 8 compatible pairs merged with sub-headings to 26 pages.
13. **Screening audit:** only about 4 of 26 pages changed with screening answers. A2, A3, A5b, A6 to A10 and A12 gated nothing. A4 gated 3 questions. A5 (outside workers) contradicted A11.
14. **Street closures not important:** remove.
15. **Outside workers, construction permits, worker IDs, work permits and homeowner renovation permits are HOA transactions, not their own category:** remove them (broader 266 scope, includes H7, H8, HR2c).
16. **Gate (visitor) questions consolidated:** 11 down to 8.
17. **Feature interest consolidated to ONE page** (importance cards plus priorities; drop the per-feature likelihood items).
18. **Open problems on a separate page, placed before feature interest.**
19. **A10 becomes the main handler screener** and replaces A14. A non-handler is a general resident. A11 is asked only of handlers.
20. **Opening pages merged "as is" (Option 1):** the two opening pages (About your household; About you and how you use HOA services) become one page, 12 questions, with A6 to A8 (age, sex, civil status) left up front. The user chose this over Option 2 (moving demographics last).

## 5. Exact change set applied to the preview

### 5.1 Questions removed (68 codes, in `dev-preview/layout/trim.json`)

- **Street closures (14):** CL1, CL2, CL3, CL4, CL5, CL6, CL7, CL8, CL9, CL10, F2, F19, F29, FN7.
- **Worker and construction (25):** A5, A5b, CN1, CN2, CN3, CN4, CN5, CN6, CN7, CN8, CN9, CN10, CN11, CN12, CN13, P5, P12, F1_b, F17, F18_a, F18_b, FN5, R14, R15, R16.
- **Homeowner renovation permits (3):** H7, H8, HR2c.
- **Gate consolidation (3):** P2, P3_b, P10.
- **Feature-likelihood items (23):** F1_a, F3, F4, F5, F12, F13, F14, F15, F16, F20, F21, F22, F23_a, F23_b, F24, F25, F26_a, F26_b, F27, F28_a, F28_b, F30, F31.

### 5.2 Rewords and rule overrides

- **P3_a:** "How convenient or inconvenient is it for you or your guests to leave an ID at the gate?"
- **FN1:** "How important is this feature to you or your household? Feature: Registering visitors online before they arrive."
- **F6 rule:** `{ "op": "eq", "q": "A4", "value": "yes" }` (its old rule read F1, which is gone).

### 5.3 A10 screener rule (design decision 19)

- **A10 values:** `i_do`, `household_member`, `caregiver_or_rep`, `owner_or_landlord`, `it_varies`.
- **Handler** = A10 not in `[household_member, caregiver_or_rep, owner_or_landlord]` (so `i_do`, `it_varies`, or unanswered).
- **A14 is dropped.** Every rule that read `A14 neq someone_else` becomes `A10 notIn [household_member, caregiver_or_rep, owner_or_landlord]`.
- **A11 shown only to handlers** (same A10 condition as its `showWhen`).
- **General resident** = non-handler on A10, or A11 = `no_transaction_yet`.
- Nothing else in the survey read A14 (checked).
- **Projected counts** (from the preview's rule engine, before the Option 1 merge): total 265 questions, 24 categories; nothing answered 146, owner who handles 153, owner no transaction 111, owner with another household member handling 110, tenant who handles 166, tenant whose landlord handles 120, household member who handles 151.
- Tenants whose landlord handles HOA matters drop from 166 to 120. That is intended, but note it removes a group of interest to the research.

### 5.4 Page layout (21 pages before the opening merge, 20 after)

Whole-step pages: s1, s2, s7, s15 (House rules), s26 (Other problems), s25, s13. Merged pages with sections: `GATE` (Visitors and security at the gate), `M-AMEN` (Amenities), `DF-AV` (Forms, printing, automatic form check), `M-OWNER` (H + OM), `M-TENANT` (T + TO-1), `M-CONCERN` (CC-1 + CC-2), `M-DIGITAL` (B-1 + B-2), `M-PRIVACY` (R-1 + R-2), `M-ACCESS` (AC-1 + AC-2), standalone AN-1, AN-2, AN-3, TO-2, and `FEAT`.

Page order: opening page(s), About you, Service access, Gate, Amenities, Forms, AN-1..3 (news, missed announcements, assemblies), Owner, Tenant, TO-2, Concerns, House rules, Digital access, Other problems, Feature interest, Updates and representatives (s25), ID and privacy, Accessibility, Follow-up interview (s13).

Feature page sections: "How important is each feature?" (FN1, FN2, FN3, FN4, FN6, FN8 to FN13) and "Your priorities" (F7, F8, F9, FN14, FN15, FN16, F10).

### 5.5 Page-level gates

The generator moves shared top-level `and` conditions from questions to a page or section gate (chip: "whole page shown when ..."). 9 pages or sections, 176 repeated conditions moved. Behavior-preserving.

## 6. Files and how to rebuild

| Path | Role |
|---|---|
| `scripts/build-survey-preview.cjs` | Generator. Loads TS via `ts.transpileModule`, applies rewrites, trim, layout, gate factoring, emits HTML with an embedded JSON data block and a client script that ports `evalCondition` |
| `dev-preview/layout/trim.json` | `remove` (codes), `reword`, `rules` overrides |
| `dev-preview/layout/layout.json` | Page plan, built by `assemble.cjs` |
| `dev-preview/layout/assemble.cjs` | Builds `layout.json` |
| `dev-preview/layout/pages-1/2/3.json` | Agent proposals for the page splits |
| `dev-preview/layout/questions.json` | Dump of questions (`DUMP_Q=1`) |
| `dev-preview/layout/gates-1/2/3.json`, `rules-by-page.json`, `snapshot.json` | Gate audit material and snapshots |
| `dev-preview/rewrites/input-*.json`, `output-*.json` | Preview-only rewrites (direct questions, splits, `_alias`) |
| `dev-preview/survey-preview.html` | Generated output (open by double-click or in the browser pane) |
| `docs/survey-logic-and-question-guide.md` | Logic guide with diagram. Generated by a scratchpad script that is NOT saved in the repo |
| `docs/survey-questions-and-interpretations.md` | Question and interpretation reference |
| `survey/objectives.ts`, `survey/rewordsV2.ts` | Objective codes, rewrites |

**Rebuild command**

```powershell
node dev-preview/layout/assemble.cjs; node scripts/build-survey-preview.cjs
```

**Environment switches for the generator:** `NO_TRIM=1` (full draft, no removals), `NO_LAYOUT=1` (original 25 pages), `NO_GATES=1` (no page-gate factoring), `DUMP_Q=1` (write `questions.json`).

**Split questions** carry `_alias` back to the original code (e.g. `F1_a` to `F1`, `P3_a` to `P3`, `AM8_a` to `AM8`), so rules that read the original still work in the preview.

**Browser pane notes:** the file tab id changes on every `navigate`; reload by navigating to the file URL. A reload restores radio selections, so use the "Clear answers" button (id `r`). The rules switch has id `k`. Check per-path counts by clicking radios and reading the `#count` text.

**Two preview-engine bugs already fixed (do not reintroduce):**
- The client refresh must be order-independent: read every typed answer first, then iterate rules until stable.
- The page-level `[data-show]` selector must exclude `.q` elements (`.page>[data-show]:not(.q)`), or a question's own `showWhen` overrides its page gate.

## 7. Open items and next steps

**Not done, by design (waiting on user)**
- **The big step:** after the user's go signal, port everything in sections 4 and 5 into `survey/draftInstrumentV2.ts` as a **new draft (v4)**, with a swarm of subagents on separate files. Then update both .md files (`docs/survey-questions-and-interpretations.md`, `docs/survey-logic-and-question-guide.md`), `survey/objectives.ts`, `survey/lint.ts`, and the branching test; run typecheck, lint and tests. Live v3 stays untouched until the user asks to publish v4.

**Preview-only ideas, proposed but not built**
- **Feature-card unlocking:** show each feature card only if the respondent did or reported the related thing earlier. Not counted in the approved numbers.
- **"Choose what to answer" module picker.** Draft descriptions each start with "These questions help ... They are **important**/**optional**". Important modules locked or warned; optional ones toggles. Needs a new code for "skipped by choice" separate from "not shown". The user liked the format.
- **Live counter / auto-split pages:** "about N questions left" and breaking a merged page at its sub-heading when it would show more than about 12.
- **Transaction-checklist screener:** replace A5 and the "none" option of A11 with a pick-many "what did you do with the HOA" (visitor or delivery pass, amenity booking, forms, none). Superseded in part by the A10 decision.
- **Per-path length table** (longest and shortest path) for the paper.

**Known gaps and cleanups**
- **Phone-size check** of the new layout was never done.
- **Loose rewrites** the agents flagged: OM8, OM9, H2, S2, CC23, AN11, CC10, P9, R9. The 194 rewrites were not fully read by the earlier session.
- **CC18** (construction hours) was left in the survey. Also check "workers" wording in P2-related text, the gate page title and the privacy page title.
- **AM1 follow-up:** AM1 allows only one exclusive option, so a respondent can pick both an amenity and "I did not know I could reserve them".
- **A5 is gone** in the preview, so findings can no longer be split by "had outside work".
- **Other agent audit findings not applied:** F12 to F14 and F22 over-gating, AC2/AC4/AC6 ignoring A4, R7 vs R12 duplicates, HR2d `notIncludes P1` true when unanswered, AM `notIncludes AM1` true while unanswered.
- **Branching test:** `scripts/test-survey-v2-branching.cjs` has 11 failures that exist without any of these changes (H10/H11, F11 to F14).
- **Stale label:** the builder's "From built-in" option still says "17 steps" (hardcoded in `components/admin/builder/SurveyBuilder.tsx`).
- **Intro time text** ("11 to 13 minutes") may be too low for the survey.
- **Guide generator script** lives only in the earlier session's scratchpad; rerunning needs it recreated, or edit the guide by hand.
- **Agree/disagree bias:** 168 of 194 scale items in the real draft are still agree/disagree; the direct-question rewrites exist only in the preview.
- **Admin UI leftovers:** delete-confirm modals float 12 px above the bottom instead of docking, the password show/hide button size is unchecked, and a desktop pass of responses, notes and the builder was not done.
- **Memory:** `feedback_preview_change_table.md` links to a `[[survey-preview-workflow]]` note that does not exist yet.
- **Git:** many modified and untracked files are in the working tree (the admin UI pass, survey code edits, `dev-preview/`, docs). Nothing is committed.

## Current preview state

Preview file: `dev-preview/survey-preview.html`. Rebuild: `node dev-preview/layout/assemble.cjs && node scripts/build-survey-preview.cjs`.
Nothing is committed. Live v3, survey code and Firestore are untouched.

**Totals:** 265 questions, 24 categories, 20 pages (start: 334, 26, 26).

**Per category:** A 12, S 12, P 8, AM 16, DF 7, AV 5, AN 14, CH 24, H 7, OM 12, T 13, TO 21, CC 25, HR 10, B 19, O 3, FN 14, F 5, NT 3, DA 5, SC 2, R 11, AC 16, IV 1.

**Questions shown per path (measured in the browser):**

| Path | Questions | Pages |
|---|---|---|
| Nothing answered | 146 | 17 |
| Owner, handles (A10 I do), uses a channel | 153 | 18 |
| Owner, A10 it varies | 153 | 18 |
| Owner, A11 no HOA transaction | 111 | 15 |
| Owner, A10 another household member | 110 | 15 |
| Owner, A10 helper or representative | 110 | 15 |
| Owner who rents out | 159 | 18 |
| Owner with disability (A4 yes, F6 shows) | 156 | 18 |
| Tenant, handles | 166 | 19 |
| Tenant, A10 landlord | 120 | 17 |
| Household member, handles | 151 | 18 |
| Household member, A10 someone else | 108 | 15 |
| Rules off | 265 | 20 |

**Last change applied (user: "A10 screener and option 1"):** A14 removed (69 codes now in trim.json remove), 71 questions re-pointed from `A14 neq someone_else` to `A10 notIn [household_member, caregiver_or_rep, owner_or_landlord]` via `condSwap` in trim.json, A11 shown only to handlers, pages 1 and 2 merged as page "About you and your household" (A6 to A8 stay up front, sections keep both titles).

**Pages (20):** About you and your household (11); Current HOA service access (12); Visitors and security at the gate (8); Amenities (16); Forms, printing, and the automatic form check (12); Where you get HOA news (13); Missed and official announcements (13); Assemblies, events and notice choices (12); Homeowner matters and renting out your unit (19); Tenant matters and subdivision rules (24); Renting and how tenants are treated (10); Neighborhood concerns (25); House rules awareness (10); Digital access (19); Other problems you face (3); Feature interest (18); Updates, representatives, and appointments (10); ID checks, registration and data privacy (11); Accessibility needs (18); Follow-up interview (1).

**Next action:** user checks the preview by hand, then gives the go signal. Until then change only the dev preview.

## UPDATE: v4 is live (go signal given and executed)

- The user gave the go signal. v4 (265 questions, 20 pages) was ported into the real survey and published from the builder (draft v4 created with "From built-in", then Publish). v3 is archived. v2 and v1 untouched.
- Real instrument: `survey/instrumentV4.json` (generated, do not hand edit) via `NO_GATES=1 EMIT_V4=1 node scripts/build-survey-preview.cjs`, wrapper `survey/draftInstrumentV4.ts`, reverse list `survey/reverseCodedV4.json`. Model gained `scaleLabels`, `naLabel`, `sectionTitle`, `scaleLabelsOf`.
- Tests: `node scripts/test-survey-v4-branching.cjs` (27 checks), `node scripts/lint-v4.cjs`. Docs rebuild: `node scripts/build-survey-docs.cjs`.
- Published versions are read-only. Any further change needs a new draft (v5) made from the built-in after editing trim.json / layout / rewrites and regenerating.
- Open: intro still says "11 to 13 minutes" (survey/copy.ts, content.ts, SurveyControlPanel, home components); mobile 375px pass on admin screens; P3_a dashboard direction; stale PDF docs; AN5 still lists street closures as a notice topic.
