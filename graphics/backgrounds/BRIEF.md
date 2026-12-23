# Landing page background: shared brief (desktop only)

## The page
ReCARES: a student survey site for residents of Camella Homes Tibig, Lipa City. The landing page is one locked
screen. Paper notices hang from a fence rail and the visitor walks sideways through 4 stops:
1 Survey (hero, "Start the survey"), 2 About + Goals, 3 FAQ, 4 Contact.
You are drawing the background that replaces the photo behind the notices. It must GUIDE the visitor from stop to
stop. Phone layout is not in scope.

## Canvas
- One panorama per theme: SVG, `viewBox="0 0 5414 844"`, width 5414, height 844. It scrolls 1:1 with the notices.
- Stop n shows a 1440 wide window starting at x = 0, 1325, 2650, 3974. Neighbouring windows overlap by 115px.
- The top 22px sit under the fence rail; the nav bar is above the canvas.
- Notices (local x within a window; y in canvas coordinates) as [x, y, w, h]:
  - stop 1: [789,26,480,567] then the next stop peeks from x 1381. FREE: x 40-750, y 40-740 (the hero's air).
  - stop 2: [56,26,560,458] [653,26,520,639]. FREE: x 1190-1360; below y 690.
  - stop 3: [56,26,874,668] [967,26,301,399]. FREE: x 950-1370 below y 450; below y 710.
  - stop 4: [56,26,540,332] [634,26,520,630]. FREE: x 1180-1440; x 56-600 below y 390.
  - controls (every stop): x 56-440, y 772-828. Keep it calm there.
- Put markers and focal shapes in FREE areas (global x = window start + local x). A shape mostly hidden behind a
  notice is wasted.

## Style: match the existing goal stamps
Look at `graphics/goal-stamps/sheet.jpg` and `graphics/gen-goal-stamps.mjs` first. Neo-Swiss: flat geometry, a strict
grid, smooth two-stop gradients, leaf-shaped lobes from the logo (two opposite corners round, two sharp; paths
LOBE_A and LOBE_B in the generator), the house arch from the shield logo.
Colour families: emerald #22945A to #093A23; amber #FFD83D to #F2A900; orange #FA8A2E to #C94E00; paper #E9E5D8.

## Rules
- Hierarchy: notices and the amber "Start the survey" button come first, the background second. Behind and beside
  notices keep contrast low. Put at most one strong focal shape in each stop's free area.
- Light theme: calm, light or mid ground; page chrome is nav #13693f and rail #227e52; notices are off-white #f3f5ef,
  so the ground must separate from them clearly.
- Dark theme: deep green ground around oklch(0.22-0.30 0.04 156); notices are #15231b and need to stay distinct from
  the ground; accents 20-30% less saturated than light. Write hex or rgb colours, not oklch, inside the SVG.
- Dark is the same composition as light, recoloured (and lit), not a different drawing.
- No photographs, no generated imagery, no words, no copy of the stamps as objects. Numerals 01-04 only if the concept
  needs them, drawn as paths or with a generic sans-serif; an SVG used as an image cannot load web fonts.
- Performance: no SVG filters (no feTurbulence, no blur), no masks over huge areas. Each file under 150 KB.
- Self-contained: no external links in the SVG.

## Deliverables, in your own folder only (graphics/backgrounds/<folder>/)
- `gen.mjs` that writes `light.svg` and `dark.svg` (run from the repo root with node).
- `NOTES.md`: name of the variation, the idea in one line, how it guides the eye (5 lines at most).
- Check renders: `node graphics/backgrounds/check.mjs graphics/backgrounds/<folder>` writes `out/*.jpg`.
  Read every one of the 10 images, fix what you see (collisions with notices or controls, empty stops, muddy or
  loud colour, weak left-to-right guidance), and re-run. At least one revision pass.
- Before finishing, read `C:/Users/keoch/.claude/skills/charles-create-graphics/references/tells.md` and apply what
  fits a background.

Do not edit anything outside your folder. Do not start or stop servers. Do not install packages.
Final report: folder, idea in one line, what you checked, anything still weak. Under 120 words.
