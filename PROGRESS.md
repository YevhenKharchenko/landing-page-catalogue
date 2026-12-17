# Project progress

## Completed stages

1. **Foundation.** Vite and vanilla TypeScript serve a searchable grid from versioned JSON. Relative paths support GitHub Pages subpaths.
2. **Discovery.** Octokit paginated all 358 public repositories. Discovery reports stay separate from the public catalogue. GitHub Pages was enabled on 331 repositories.
3. **Classification and management.** Inspected all 331 deployed trees without errors. Cached source and page evidence yielded 296 accepted, 35 rejected (including 10 manual exclusions) and 0 awaiting review. Add/remove commands persist overrides in `catalogue.config.json` and leave source repositories untouched.
4. **Screenshot pilot.** Playwright and Sharp generated desktop, mobile, open-menu and thumbnail WebPs for five projects. Captures run sequentially, retry failures and preserve previous images. The grid lazy-loads thumbnails and links to full-size views.
   **Full screenshot verification.** All 296 projects have all four views. Retried only the failed `trueanchor` desktop and thumbnail captures. The other 1,182 files retained their SHA-256 hashes and modification times.
5. **Browsing and comparison.** Added 24-project pages, date and name sorting, year and legal filters, reset and counts. Native dialogs preserve the grid and load only the requested screenshot type. Compare two or three selections across pages with synchronized views and metadata.
6. **Incremental synchronization and Pages workflow.** Added `npm run sync`, tracked inspection state for clean runners, retry handling, content-aware writes and build-time exclusions. Daily and manual syncs conditionally commit generated files and deploy in the same serialized workflow. Main pushes build and deploy directly.
7. **Deterministic analysis pilot.** Analysed 10 of 296 deployments with Chromium, cached inspection evidence and verified menu captures. Version, tree revision and deployment URL control reuse. Sync handles new, changed and failed records. Added local search, inspect and compare with JSON output, plus hero and component filters.
   **Structural follow-up.** Extractor v2 records an ordered layout, image placement and column count independently of each section's purpose. It separates DOM hero layout, CSS backdrop evidence and visual layout. The CLI searches structural terms and reports CTA counts.

## Verification and limitations

- All 28 tests, type checking and the production build passed. Repeated the original 10-project pilot and verified all section counts and order were preserved. A cached repeat queued zero analyses. Snapshot comparison confirmed all 286 other records were unchanged.
- Across 74 content blocks, 55 received primary layouts (14 grids, 12 splits, 10 full-width images, 7 centered text, 6 carousels and 6 accordions). Of 31 semantically unknown blocks, 21 gained a layout. Image placement was recorded for 37 blocks and columns for 34. These figures measure coverage. Mixed layouts and variable grids can remain uncertain.
- Manual desktop CTA review found 11 placements on two sites. The original rules matched 5 and v2 matched all 11 (3 Fieldvista, 8 Consultana). Repeated placements count separately. Results from this development sample may not generalize.
- Fieldvista uses separate DOM media. Unitnode has a measurable right-aligned CSS image. The other eight visual hero layouts remain unknown, including Amber Bridge's split artwork in a single background.
- Three live local syncs found 358 repositories, 331 Pages sites and 296 published projects. Both repeats skipped 321 candidates after 10 exclusions, inspected zero and captured zero. All 1,191 checked files retained hashes and modification times.
- Workflow YAML parsed locally. Hosted Actions, branch permissions and Pages deployment remain unverified. No GitHub settings were changed. Deployment-only changes may require forced capture. Missing projects are retained until explicitly excluded.
- Optional legal formats come from revision-matched classification evidence (272 HTML, 23 PDF, 1 mixed). Extensions indicate observed formats only. Missing evidence stays unknown. Selection and filters reset on reload.
- During screenshot verification under a local repository subpath, all 296 thumbnail previews loaded and all 1,184 image responses matched their source files.
- The 1,184 WebPs total 210,522,804 bytes. Each type has 296 successes, no failures and no missing files. All images decoded and passed dimension and blank-image checks. All 296 open menus differed from their closed views and showed navigation on visual review.
- Spot checks of short pages, low-detail regions and footers found no obvious truncation. Automated checks cannot confirm every dynamic element rendered.
- Review found no evidence for adding two more projects to reach the expected 298. The catalogue remains at 296.

## Proposed next stage

Review the pilot before backfilling the remaining 286 entries. Hosted workflow and Pages verification remain pending authorization.
