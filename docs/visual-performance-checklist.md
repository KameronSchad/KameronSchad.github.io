# Portfolio visual and performance refinement — master checklist

Updated 2026-12-06 · Iteration 9

**Status: 78/85 implemented or verified; targeted checks and final visual confirmation pending.** Checks record implemented work or completed tests as specified; they do not imply visual approval.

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
- [x] Standardize primary rectangular UI corners at 14 px and apply continuous-curvature squircles where supported

## Phase 3 — Project discovery

- [x] Redesign project card hierarchy
- [x] Standardize all ten project thumbnails
- [x] Simplify directory filters on mobile
- [x] Improve search and sorting presentation
- [x] Improve project gallery spacing
- [x] Redesign mobile timeline
- [x] Improve chronological preview interactions

- [x] Correct timeline preview image loading (all ten assets exist; remove hidden-image lazy loading)
- [x] Compact project directory opening so project art appears sooner
- [x] Add Gantt-style career overview using documented date periods
- [ ] Confirm remaining career dates — user-supplied dates entered; college transcript confirmation and theatre end-date discrepancy outstanding
- [x] Correct Gantt milestone class collision and constrain every bar to its own row
- [x] Group career overview into projects, work, education/classes (in that order)

## Phase 4 — Individual project pages

- [x] Create consistent case-study header layout
- [x] Move compelling imagery higher on mobile
- [x] Refine project summary metric layouts
- [x] Improve table-of-contents styling
- [x] Improve rocket visualization contrast
- [x] Refine claw machine explorer presentation
- [x] Improve helmet viewer lighting and framing
- [x] Standardize engineering chart styling
- [x] Improve drawing gallery presentation
- [x] Refine photography and video galleries
- [x] Standardize figure captions
- [x] Improve project-to-project navigation
- [x] Audit static image frames site-wide and reduce unnecessary matte whitespace without cropping technical evidence
- [x] Remove redundant claw-machine subsystem overview; preserve unique evidence and redirect links

## Phase 5 — Supporting pages and interactions

- [x] Refine About page layout
- [x] Improve skills pegboard visual consistency
- [x] Extend the tool wall into a workshop with bench and cabinets
- [x] Compact workshop and arrange tools by form, not a uniform tile grid
- [x] Correct CNC wording to basic three-axis wood routing; no metal CNC machining claim
- [x] Improve coursework presentation
- [x] Refine personal photography section
- [x] Improve Experience page timeline
- [x] Simplify Contact page hierarchy
- [x] Improve mobile resume accessibility
- [x] Refine settings page
- [x] Keep clockwork interaction as optional Easter egg
- [x] Remove Settings demonstration and public instructions; keep hidden site-wide fasteners
- [x] Verify site-wide hidden clockwork does not interfere with ordinary navigation (site-wide function restored at user request) — project navigation and keyboard release/restore passed in Phase 7; not exhaustive

## Phase 6 — Performance

- [x] Create responsive image sizes — validated build merged and deployed; post-merge regression passed
- [x] Optimize photo-based SVG assets — validated build merged and deployed; post-merge regression passed
- [x] Optimize large CFD field previews — validated build merged and deployed; post-merge regression passed
- [x] Audit eager versus lazy image loading
- [x] Verify deferred video loading — normal-motion homepage selected-video playback and wrench play-on-demand passed; unselected videos not requested
- [ ] Verify deferred 3D model loading
- [x] Split shared JavaScript into focused modules
- [ ] Consolidate overlapping CSS definitions
- [x] Minify production assets — validated build merged and deployed; post-merge regression passed
- [x] Audit unused and duplicate assets (inventory reviewed; retain originals and historical assets)
- [ ] Verify hidden-tab animation suspension
- [ ] Verify reduced-motion behavior

## Phase 7 — Final validation

- [x] Run desktop Lighthouse audit — four representative pages; reviewed: desktop 100/100 on all four
- [x] Run mobile Lighthouse audit — reviewed: scores 93, 94, 93, 96; homepage and rocket LCP slightly exceed 2.5 s
- [x] Test 320–1920 px screen widths — 324/324 browser cases
- [x] Test light and dark themes on mobile and desktop — passed
- [x] Test Chrome, Safari and Firefox — Chromium, WebKit and Firefox passed; native Safari not tested
- [x] Test touch and keyboard interactions — tested touch viewport and keyboard interactions passed
- [x] Test slow mobile network conditions — five representative pages, reduced motion, 1.6 Mbps / 150 ms / 4× CPU slowdown
- [x] Verify links and downloads — 1,171 local references validated; external links and PDF contents not separately audited
- [x] Verify site-wide image decoding and all timeline previews in browser regression (Phase 3 workflow passed; continue regression checks)
- [x] Capture pristine screenshots of every page — 216 initial desktop/mobile screenshots captured; visual inspection pending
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

## Iteration 3 notes

- Phase 2 regression and deployment passed: https://github.com/KameronSchad/KameronSchad.github.io/actions/runs/47707040161.
- Uniform nominal 14 px rectangular UI corner dimension with CSS squircle where supported, rounded fallback elsewhere. Circles and technical geometry are exceptions; not CAD-certified G2/G3 continuity across browsers.
- Two-column desktop gallery, one-column mobile, 16:10 frames, uncropped technical visuals, larger evidence, compact filter disclosure and search/sort. All ten projects and original metrics retained.
- Mobile/touch timeline left rail and in-flow previews. All ten assets exist in GitHub; eager loading replaces lazy inside hidden previews. Original live failure not independently reproduced.
- Browser workflow now decodes local image references across all 18 pages and opens all timeline previews. Verification pending.

## Iteration 4 notes

- Phase 3 regression and deployment passed: https://github.com/KameronSchad/KameronSchad.github.io/actions/runs/47708244722. Static local images and timeline decoding verified in tested states.
- Directory now uses compact intro, no redundant filter heading, closed focus disclosure by default and smaller spacing; first-viewport artwork assertion added.
- Career chart shows documented periods, distinguishing month ranges, approximate windows and plans. Exact dates remain open; no invented durations. Existing milestone timeline retained and thumbnail heights explicitly bounded.
- All ten project openings use original imagery beside title/description and before metrics on mobile. Existing engineering wording, links, data and evidence preserved. Shared figure/chart/drawing frames and pagination updated; rocket point visibility and helmet render lighting/framing tuned; claw explorer interface refined.
- Phase 4 regression and deployment passed: https://github.com/KameronSchad/KameronSchad.github.io/actions/runs/47709739583. Visual feedback in Iteration 5 revealed Gantt collision and excessive figure matte.

## Iteration 5 notes

- User-reported vertical trebuchet Gantt marker caused by collision with .milestone minimum-height; renamed class and bounded every bar, plus added regression checks. No timeline dates modified; precise dates deferred.
- Reviewed all 18 pages for image framing; fitted standalone project images to original declared proportions, kept deliberate thumbnail/comparison/model framing and engineering graphics unchanged. No destructive crop or source image edits; live visual review still needed.
- Removed redundant three-subsystems section from claw project; retained test results in validation, integrated unique directional-valve detail into claw development and redirected links.
- About page prioritizes pegboard before coursework; richer blackened-steel wall with overhead task light, shaded original SVG tools and mounted hooks; all 12 skills and evidence mappings retained. This is vector/CSS artwork, not photography. Course titles remain unchanged; personal photos use deliberate editorial framing.
- Experience dates aligned to one rail, leadership separated; contact sharing made secondary; mobile resume accessible without opening menu; settings controls refined.
- Clockwork preserved in dedicated settings inspection panel only. Other hardware stays decorative and cannot intercept clicks or keyboard navigation. Existing compositor remains deferred until intentionally activated; reset and Escape remain available. Phase 6 covers performance details.
- Automated tests added for Gantt bar bounds, standalone figure proportions, pegboard filters, mobile resume, and isolated fastener interactions. Phase 5 regression and deployment pending; fresh visual review remains open.

## Iteration 6 notes

- Phase 5 deployed but browser checks failed on scene-shop figure fit. Removed conflicting portrait sizing rules for fitted figures; retest pending.
- Corrected CNC wording on home, About and Experience: basic 3-axis wood routing only; manual shop experience separate. Published resume/PDF wording not inspected in this pass.
- Workshop CSS adds workbench, drawer cabinets, casters and floor; 12 tool links retained. Not photographic.
- Career overview spans 2022–2028 and groups documented work/leadership, education/terms and projects. Exact dates deferred.
- Restored Phase 4 site-wide fastener behavior and settings demo; hidden shortcut/reset preserved; compositor deferred until activation.
- Split core and mechanical JS, extracted original runtime CSS into cacheable stylesheet preserving cascade order. Further safe CSS deduplication remains open. Rocket point viewer waits until near viewport; removed speculative mesh prefetch. Detailed rocket CAD starts on request. Added hidden-tab/reduced-motion safeguards; tests pending.
- Responsive variants, photo-SVG/CFD derivatives and minification remain open until generated assets are verified. No originals removed.

## Iteration 7 notes

- Compact two-row desktop tool wall with unequal tool widths, tighter spacing, shorter cabinetry and physical mounting positions; 12 evidence links unchanged. On narrow screens use readable stacked layout rather than shrink text. Full workshop height regression added. Illustration, not photograph.
- Gantt categories now Projects, Work & Leadership, Education & Classes; dates unchanged. Removed Settings clockwork demonstration and instructions; original hidden site-wide interactions remain.
- Consolidated the pegboard CSS into one coherent set of declarations; general site CSS consolidation remains open. Corrected validation of lazy images and responsive CFD previews without dropping original-resolution checks; dynamic rocket image swaps excluded from srcset generation. Build and final validation results must be checked before claiming completion.

- Previous Phase 6 generated 110 variants from 47 sources (1 photo SVG, 3 CFD SVG), and 19 minified files saving 33,581 bytes. Browser workflows timed out/cancelled before staging output; no optimized output was published. New runs use bounded image decoding and progress output.
- Added Phase 7 browser matrix for Chromium, Firefox, WebKit, 320–1920 px, both themes; slow mobile network/CPU checks, keyboard/fastener regression, and desktop/mobile Lighthouse for four representative pages. Reports and screenshots are uploaded by CI. WebKit is a Safari engine proxy, not native Safari certification. All new results pending; no measured improvement claimed yet.

## Iteration 8 notes

- Phase 6 build, Phase 7 validation, regression and prior deployment all passed. Phase 7 matrix: 324/324 cases, zero reported failures; 1,171 local references; 216 initial screenshots; eight Lighthouse reports generated. Full reports: https://github.com/KameronSchad/KameronSchad.github.io/actions/runs/47717341866/artifacts/16015724841.
- Optimized branch contained 110 responsive assets and 19 minified files (33,257 bytes saved before compression). Merged only approved HTML and generated asset paths; excluded accidentally staged node_modules files. Fixed future staging rule and made minifier rebuild from canonical source with content-hashed cache keys. Original files retained.
- Slow mobile reduced-motion tests: document-ready homepage 2.225 s, directory 1.681 s, rocket 1.894 s, helmet 1.744 s, claw 2.186 s. No initial heavy model/video/compositor requests in those tested states. Normal-motion deferred loading, hidden-tab suspension and broader motion checks remain open.
- Lighthouse scores and visual screenshots not yet inspected. Production deployment of optimized files requires confirmation. Portrait and precise dates remain deferred.

- Post-merge review caught relative minified asset paths on 404.html; restored root-absolute paths and updated build to retain absolute references. Added a nested 404 regression check. Added targeted normal-motion media tests and controlled visibility event tests, plus Lighthouse metric extraction from the prior report. These new results are pending; do not mark remaining motion tests complete prematurely.

## Iteration 9 notes

- Latest production deployment, post-merge regression and repeated optimization build passed. Lighthouse optimized CI scores: desktop homepage/directory/rocket/About 100 each; mobile 93/94/93/96. Mobile LCP 2.55/2.48/2.63/2.25 s; all CLS <0.007. Desktop homepage and rocket plus mobile rocket have accessibility score 96 due to the deliberately small hidden fasteners; all other sampled accessibility scores 100. No real-user INP measurement.
- Actual Phase 7 and latest regression screenshots reviewed at desktop/mobile, light/dark, including the full workshop. Workshop fits desktop; polished consistent visual system; mobile client-project caption wraps/clips and portrait remains weak. Fixed portrait evidence caption wrapping/stacking, preserved original image and links. Some Phase 7 initial captures occurred before image decoding; updated final screenshot capture to await visible images/fonts. Full recruiter review remains open until updated screenshot confirmation.
- Targeted test passed normal-motion selected homepage video and background visibility pause/resume, live reduced-motion toggle, wrench deferred video, helmet opt-in CAD, claw proximity loading. Rocket test incorrectly treated all GLB requests as detailed CAD, but point cloud legitimately loads near viewport. Tightened point-cloud boot to 15% visible stage threshold; amended test to distinguish point cloud mesh from detailed CAD imports and verify both independently, plus point-cloud visibility/motion. New results pending.
- Consolidated redundant Gantt axis declarations into canonical seven-year definitions in both source and served minified CSS. Pegboard and interaction extraction already consolidated; wider historical CSS layering remains a deliberate compatibility concern. Do not claim whole stylesheet deduplicated without equivalence testing.

## Timeline date update — December 6, 2026

- Entered user-supplied date ranges for all 15 changed project/work rows, retained five academic semester windows plus degree and internship target. Day-level ranges use fractional-month positions and include the final day. Ongoing employment and leadership bars extend to the dynamic Today marker. Semester windows remain estimated, not exact durations.
- Materials Science (Fall 2025) and CAD/Fabrication (Fall 2024) match the existing About coursework page; college transcript itself could not be located, so the two project dates remain course-term estimates. No transcript or private identifiers published.
- Theatre end date Spring 2026 entered on Gantt as supplied; existing Experience page identifies high-school set crew ending 2024 and high-school transcript confirms graduation in May 2024. Need to clarify whether theatre participation continued after graduation before changing that Experience entry. Other employment labels aligned with supplied dates. Milestones sorted by latest reported project end and dates aligned.

## Scroll timeline rack and pinion

- Added timeline-only 24-tooth involute rack-and-pinion indicator with 20° pressure angle, common circular pitch, 0.12-module combined backlash, and root clearance. Pinion rotation is derived directly from its displacement along the stationary rack, with initial tooth-gap phase. Month/season and year follow nearest milestone, not interpolated project dates. Reduced-motion mode freezes the pinion; no continuous animation loop. Responsive layout retains all project links and date ranges. Added browser assertions for pitch, phase, no-slip rotation and reduced motion. Source changes require deployment and rendered validation; not a manufacturing-grade gear design.

- Enlarged the scrolling pinion by 25% on desktop and 24% on narrow/touch layouts, with larger month/year text, wider mechanism lanes and matching rack pitch. Existing tooth phase and no-slip rotation equations retained. Deployment and rendered verification pending.

- Enlarged timeline pinion again (136.5 px desktop, 68.25 px narrow; 15/30 px desktop date text). Separated static rack SVG and small composited carriage/wheel, cached layout coordinates, and added scoped discrete mouse-wheel easing of actual scroll position. Native touch/trackpad gestures, keyboard, scrollbar and reduced motion retained. No independent gear easing: rolling phase follows actual scroll displacement. Added multi-frame wheel and phase regression checks. Browser/device smoothness still requires verification.
