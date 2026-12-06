# Portfolio visual and performance refinement — master checklist

Updated 2026-12-06 · Iteration 2

**Status: 19/71 implemented in source; Phase 2 browser and visual validation pending.** Checked means implemented, not independently visually approved. Phase 7 verification remains open.

## Design constraints

- Preserve the existing grid background prominence and spacing in both themes.
- Retain navy/teal identity; strengthen light-mode accents and contrast.
- Rocket is the default showcase; use clearly selectable project tabs and intentional playback.
- Skills pegboard direction: dark perforated metal tool wall, realistic metallic tools, overhead task lighting, orderly presentation; keep skills accessible and linked to evidence.
- Preserve engineering claims, data, project content and original media. Visual/performance changes only.
- Maintain this checklist after every iteration. Do not mark untested validation complete.

## Phase 1 — First impressions

- [x] Refine homepage hero composition
- [x] Improve portrait presentation (existing photo)
- [ ] Replace homepage portrait with a new professional photo, similar in polish to Juan’s (user to provide or select)
- [x] Simplify homepage primary and secondary buttons
- [x] Reorganize homepage section hierarchy
- [x] Improve achievement strip styling
- [x] Make the animated showcase more visually prominent
- [x] Set intentional showcase navigation
- [x] Reduce redundant homepage components
- [x] Refine featured project cards

## Phase 2 — Site-wide visual system

- [x] Establish consistent typography scale
- [x] Standardize spacing tokens
- [x] Refine light-mode palette and contrast
- [x] Refine dark-mode palette and contrast
- [x] Reduce unnecessary borders and panel decorations
- [x] Standardize button styles
- [x] Standardize icons and arrow treatments
- [x] Preserve existing engineering grid background prominence (source unchanged; visual verification pending)
- [x] Standardize hover and focus states
- [x] Create engineering title-block footer

## Phase 3 — Project discovery

- [ ] Redesign project card hierarchy
- [ ] Standardize all ten project thumbnails
- [ ] Simplify directory filters on mobile
- [ ] Improve search and sorting presentation
- [ ] Improve project gallery spacing
- [ ] Redesign mobile timeline
- [ ] Improve chronological preview interactions

## Phase 4 — Individual project pages

- [ ] Create consistent case-study header layout
- [ ] Move compelling imagery higher on mobile
- [ ] Refine project summary metric layouts
- [ ] Improve table-of-contents styling
- [ ] Improve rocket visualization contrast
- [ ] Refine claw machine explorer presentation
- [ ] Improve helmet viewer lighting and framing
- [ ] Standardize engineering chart styling
- [ ] Improve drawing gallery presentation
- [ ] Refine photography and video galleries
- [ ] Standardize figure captions
- [ ] Improve project-to-project navigation

## Phase 5 — Supporting pages and interactions

- [ ] Refine About page layout
- [ ] Improve skills pegboard visual consistency
- [ ] Improve coursework presentation
- [ ] Refine personal photography section
- [ ] Improve Experience page timeline
- [ ] Simplify Contact page hierarchy
- [ ] Improve mobile resume accessibility
- [ ] Refine settings page
- [ ] Keep clockwork interaction as optional Easter egg
- [ ] Prevent decorative interactions from interfering with navigation

## Phase 6 — Performance

- [ ] Create responsive image sizes
- [ ] Optimize photo-based SVG assets
- [ ] Optimize large CFD field previews
- [ ] Audit eager versus lazy image loading
- [ ] Verify deferred video loading
- [ ] Verify deferred 3D model loading
- [ ] Split shared JavaScript into focused modules
- [ ] Consolidate overlapping CSS definitions
- [ ] Minify production assets
- [ ] Audit unused and duplicate assets
- [ ] Verify hidden-tab animation suspension
- [ ] Verify reduced-motion behavior

## Phase 7 — Final validation

- [ ] Run desktop Lighthouse audit
- [ ] Run mobile Lighthouse audit
- [ ] Test 320–1920 px screen widths
- [ ] Test light and dark themes on mobile and desktop
- [ ] Test Chrome, Safari and Firefox
- [ ] Test touch and keyboard interactions
- [ ] Test slow mobile network conditions
- [ ] Verify links and downloads
- [ ] Capture pristine screenshots of every page
- [ ] Perform final recruiter first-impression review

## Iteration 1 notes

- Homepage uses existing professional portrait and a more compact hero; primary action leads to engineering showcase; PDF is tertiary.
- Stronger solid teal/white light-mode primary CTA; dark theme keeps bright teal/dark ink. Full site-wide palette remains Phase 2.
- Rocket first, claw second, helmet third. First film plays once when visible, deliberate selection holds the selected project; optional continuous slideshow, pause and replay remain.
- Cards precede capability selector; preserve all three project summaries and all five role narratives. Grid background untouched.
- Phase 1 regression and deployment passed: https://github.com/KameronSchad/KameronSchad.github.io/actions/runs/47706091072. User wants a better homepage portrait; new photo remains open.

## Iteration 2 notes

- Shared typography, spacing, control, accent, border, hover and focus tokens in recruiter.css. Native/system fonts, no extra font requests.
- Drawing-style footer across all 18 pages with original links retained. Grid source and engineering content/visualization colors untouched.
- Existing professional portrait retained until user selects a replacement. No generated headshot.
- Added browser assertions for grid spacing, footer, default rocket and theme CTA colors, plus pristine viewport screenshots. Phase 2 verification pending.
