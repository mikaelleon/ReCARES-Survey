# Resident survey UI spec (Google Forms style, mobile first)

Goal: a survey people finish on a phone, shared online. Fast scroll, no chrome in the way, big clear buttons.
Reference: Google Forms. One centered column, a header card per page (section), one card per question, a bottom bar with Back / Next / Submit.

## Layout
- Column: max-width 640px, centered, 12px side padding at 375px, 16px from 480px up. Page background is a calm tint; cards are one step lighter (light theme) or one step raised (dark theme). Follow the existing light/dark theme variables (`[data-theme]`); keep brand colors (green and orange) as accents only.
- Top bar (sticky, 52px max, safe-area aware): icon-only Leave (X, 44px), compact language toggle (EN | TL), theme toggle. A 4px progress track sits directly under it. Text "Page 3 of 20" sits in the page header card, not in the bar.
- NO row of numbered step chips on phones. On 768px and up it may show as a compact "Pages" control, never a 20-chip strip. Chips must never push the first question below the fold.
- Page header card (Google "section" card): 8px colored top border (brand green), page title (22px/600), subtitle (14px muted), then one line "* Required" when the page has required questions. At 375px the whole header card plus top bar must stay under 230px tall so the first question shows on the first screen.
- Question card: 1px border `rgb(0 0 0 / .08)` ring style (no heavy shadow), radius 12px, padding 16px, gap 12px between cards. Title 16px/500, required asterisk in the error hue, help text 14px muted, then the answers. A card gets a 3px left accent bar and a stronger border while focus is inside it (`:focus-within`). Error state: error-hue border, inline message under the answers with an icon, never only color.
- Sub-section heading (`sectionTitle`): 14px caps label with 0.08em tracking, sticky-free, sits between cards.

## Answers
- Single / multi: each choice is a full-width row, min-height 48px, 12px/16px padding, the whole row is the tap target, native input styled as a 22px radio or checkbox, label 16px (never below 16px so iOS does not zoom). Selected row: tinted background + brand border, no weight change. Hint and note text below the label, 14px muted.
- Likert (5 points): phones: vertical list of 5 rows with number and label (same row component as single choice), N/A as a separated sixth row. 640px and up: horizontal 5-cell grid with the number on top and label beneath, wrapping labels, cells min 56px tall. Never horizontal scrolling.
- Text areas and number inputs: 16px font, min-height 96px for text, visible focus ring, character hint only near the limit. Errors keep what was typed.
- Nested multi (O1): category rows expand/collapse with a 44px header; items inside use the same choice rows.

## Buttons (the user asked for these to be properly fixed)
- Bottom action bar: `position: sticky; bottom: 0` inside the survey column (not `fixed` over content), background matches the page with a 1px top ring, padding `12px 12px calc(12px + env(safe-area-inset-bottom))`. Content gets matching bottom space so the last card is never hidden. Back (secondary, outline) left 1fr, Next / Submit (primary, filled) right 2fr. 48px tall, 16px label, sentence case ("Next", "Back", "Submit"). Disabled-looking states are forbidden: buttons stay pressable; an empty required answer shows the error and scrolls to the first error (`scroll-margin-top` clears the top bar).
- States for every button: rest, hover (only under `(hover: hover)`), focus-visible (2px neutral ring offset 2px), pressed (`scale(0.97)` 100ms), loading (label stays, spinner-free: a calm progress bar inside the button), success. Named transitions only (background-color, box-shadow, transform), never `transition: all`. 44px minimum hit area on all buttons and links.
- Secondary text buttons (Clear page, Leave) are 44px high, 14px label.

## Speed and scrolling
- Answering one question must re-render only that question card: memoize the card component, pass stable props and callbacks, derive visible questions once per answers change.
- `content-visibility: auto` with `contain-intrinsic-size: auto 180px` on question cards (do not apply to the card holding focus or an error).
- No animation on scroll or on every answer. One short (160 to 200ms) fade/translate on page change, off under `prefers-reduced-motion`. Animate transform and opacity only.
- `overscroll-behavior-y: contain` on modals, `scroll-padding-top` equals top bar height, smooth scroll only for programmatic jumps and only when motion is allowed. `touch-action: manipulation` on controls. `-webkit-tap-highlight-color: transparent` and our own pressed state instead.
- No layout shift: reserve space for error messages (min-height or a transition-free insert), fixed progress bar height, no webfont swap jump (use `font-display: swap` only if fonts are loaded in this project, else leave).
- Bundle: do not add dependencies.

## Accessibility
- Contrast 4.5:1 for text, 3:1 for icons and borders that carry meaning; focus never removed; each card is a `fieldset` with a `legend`; errors use `role="alert"` once per page summary plus `aria-describedby` per question; page change moves focus to the page title; `aria-live="polite"` progress text; honor `prefers-reduced-motion` and `prefers-color-scheme`.

## Do not
- Do not edit `styles/globals.css` (20k lines). Override from the `styles/survey-ux-*.css` files, which load after it.
- Do not change survey logic, answer values, saved keys, question codes or instrument data. UI only.
- No em dashes in resident-facing text.

## Revision 2 (user feedback after seeing v1 of this UI)
1. **Original colorway.** Restore the project's original survey colors (read them from `git show HEAD:styles/survey-ux-shell.css`, `git show HEAD:styles/globals.css` survey rules, and the first screenshot: mint/emerald headings on a near-black page in dark mode, orange primary button with dark text, yellow pager accents). Do NOT keep the brand-green primary buttons introduced in revision 1. Primary action = original orange.
2. **Contrast.** Every pair of foreground and background, in light AND dark, is at least 4.5:1 for text (aim 7:1 for body text and the primary button label), 3:1 for borders, focus rings, radio and checkbox outlines against what is behind them. Selected state must not rely on color alone: filled dot or check icon plus a thicker border.
3. **Black and white toggle (colorblind friendly).** A toggle button in the top bar (icon + "B/W" text on wide screens, `aria-pressed`, title "Black and white mode") switches the whole survey flow to monochrome: pure black on white (and white on black in dark theme), no hue anywhere, orange and green replaced by solid black/white fills, selected rows inverted or heavily outlined, errors shown with icon, bold text and a thick border instead of red. Persist in localStorage (`recares.survey.contrast`), apply before first paint (no flash). Works together with the light/dark toggle (4 combinations).
4. **Plain, no caveats.** Remove choice descriptions (option `hint`, `note`, group legends such as "Homeowner who does not live in the unit", the parenthetical second lines) and the question help paragraph on the SCREENING page (the first page, step id `OPEN`). Everywhere else keep option hints but make them one muted line, no boxes, no dashed separators, no "If chosen" callouts, no ruled lines between choices. Drop decorative sub-borders: a card is just title, optional one-line help, then the choices.
5. **White space.** Use it generously: card padding 20px (phone) / 28px (desktop), 20px (phone) / 28px (desktop) between cards, choice rows 56px tall with 16px gaps inside a card, question title 17px/1.45 on phones and 18px on desktop, body line-height 1.6, header card padding 20 to 28px, 24px+ above the sticky bar. Column max-width 720px on desktop, 100% minus 16px on phones. A phone screen should show one question card with air around it, not three cramped ones.
6. **Both screens.** Check 375x812, 768x1024 and 1280x800. Desktop: choices may sit in two columns when every label is short (under 28 characters), otherwise one column. Keep Back/Next bar within the same column width.

### Original palette (from styles/tokens.css, keep these)
- `--black #0b0b0b`, `--white #e5ebe8`, `--dark-emerald #13693f` (light theme brand green; `#8ee4b5` lifted for dark theme headings), `--harvest-orange #f78021` (primary action; label color `--black`), yellow accent for step/pager markers. Page background is `--white` in light and `--black` in dark.
- Check every pairing: orange `#f78021` with black text = 8.5:1 ok. `#13693f` on `#e5ebe8` text = 5.6:1 ok. Do not put white text on orange. Hairlines/borders must reach 3:1 against their background (the old translucent borders usually do not, fix them).
