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
   **Full verification.** All 296 analyses are current. Retried only `booksie-escape-room`, the single pending project. The other 295 records matched the pre-retry snapshot. A cached repeat queued zero projects and preserved the catalogue hash and modification time.

8. **Project matching.** Added a validated v1 design profile, ordered weighted section alignment, source exclusion and a read-only `match` CLI. The top ten results separate matches, differences and unknown evidence. Added a runnable fieldvista profile and same-section search constraints.

9. **Read-only MCP server.** The official TypeScript SDK v2 serves search, inspection, comparison, design matching and screenshot URLs over stdio. Shared filters, CLI metadata and ranking functions operate on one validated local or remote snapshot. Remote installations can omit all images. README includes user-level Codex and Claude Code setup.

10. **Mobile menu pilot.** Added optional menu geometry to current v2 analysis, a named-project Playwright command, web/CLI/MCP filters and profile scoring (weight 5). Only ten records changed. Existing screenshots and the remaining 286 records are untouched. No automatic backfill.

11. **Expanded mobile menu pilot.** Reviewed the existing 296-project contact sheet and measured 20 additional deployments plus the original ten. Added partial drawers and popovers, retained overlay compatibility and added backdrop and original header visibility. All four menu fields support web, CLI, MCP and profile queries. The named pilot command allows up to 30 projects. No automatic backfill.

12. **Full mobile menu verification.** All 296 records have current, known types. Counts are 158 fullscreen, 121 dropdown, 7 partial drawer, 5 drawer, 4 popover and 1 modal. Zero missing, stale, pending or failed classifications required a retry. No live project was reprocessed.

13. **Component filter.** The web dropdown combines Carousel, FAQ and CTA buttons with AND logic. Its trigger shows the selected count. FAQ uses the accordion flag in filtering and previews. Burger menu and sticky header remain available through CLI and MCP. Catalogue SHA-256 stayed unchanged.

14. **Backdrop pilot.** Compared paired saved views with live DOM layers for 20 named projects across all six menu types. Added optional backdropStatus with present, absent, unknown and not-applicable values. Detection compares paint and outside hit targets before and after opening. Web, CLI, MCP and matching support the new distinctions. Legacy booleans remain compatible.

15. **Full backdrop verification.** Completed 127 missing measurements and preserved the 169 existing results. Only playhop and matching-mystery-dragonland needed a retry after image load failures. Both succeeded. All 296 records have explicit statuses, with 1 present, 136 absent, 1 unknown and 158 not applicable.

## Verification and limitations

- Paired saved views and rendered DOM checks covered 16 projects across all six menu types and four statuses. Only line-puzzle has a confirmed separate backdrop. Logicvia changed from false to unknown because its tall dropdown covers the sampling grid. This is a completed result. One real positive limits accuracy estimates.
- All four groups matched by project across the production web build under a subpath at 1440 and 375 px, CLI and local MCP. Checked all 296 MCP inspections, boolean aliases, pagination, reset, three profile rankings and omission of unknown preferences. All 42 tests, type checking and production build passed.
- All 1,184 screenshot hashes and modification times matched the pre-verification snapshot. Image contents and unrelated catalogue metadata matched Git. All 169 previously classified records were unchanged.

### Earlier checks

- The detector agreed with all 20 reviewed examples. The 16 earlier negatives were accurate in this sample, including four panels with their own blur. Only line-puzzle had a separate layer. Brightcanvas, growlix and clickorizon had no outside region. One real positive and no live ambiguous examples limit generalization. Local fixtures cover uncertainty and pseudo-elements.
- Only the 20 pilot records gained a status field. Filters include 1 present, 137 absent (121 legacy), 155 unknown (legacy nulls) and 3 not applicable. All four result sets matched across a production subpath in Chromium at 1440 and 375 px, CLI and local MCP. Verified reset, pagination, boolean aliases and three profile rankings. All 42 tests, type checking and production build passed.

- All 40 tests, type checking and production build passed. Chromium verified all eight component combinations under a subpath at 1440 px and with touch emulation at 375 and 320 px. All three options returned 80 projects. Clearing them restored 296. Checked pagination, reset with the dropdown open, outside dismissal, keyboard focus, Tab, Space, Enter and Escape. CLI and local MCP counts matched for all five original components. Physical devices and screen readers were not tested.

- Direction was recorded for 64 (59 right, 4 bottom, 1 top, 0 left) and unknown for 232. Backdrop detection found 1 positive, 137 negative and 158 unknown, all fullscreen. Overlay values agreed throughout. Original headers were visible on 224, hidden on 67 and unresolved on 5. Paired saved views for 24 projects covered all six types and all five unresolved headers. This checks appearance only. Motion and DOM layers cannot be independently verified from stills.
- All 18 filter cases returned identical project sets across the built web app under a subpath, CLI and local MCP. All five MCP tools passed, including inspection of 296 records. Nine profiles gave matching CLI/MCP rankings and independently checked scores and coverage. All 39 tests, type checking and production build passed.
- The catalogue differed from Git only by 266 new menu objects. The original 30 measurements and unrelated data matched exactly. All 1,184 WebPs matched Git. SHA-256 hashes and modification times of the catalogue and screenshots stayed unchanged during verification.

- Saved views agreed with 30/30 type labels (11 dropdowns, 6 fullscreen, 4 drawers, 6 partial drawers, 2 popovers, 1 modal). This is a calibration sample. Direction was measurable for 13, backdrop for 24 and header visibility for 26. Paired review led to four uncertain header results. Static captures cannot verify motion or DOM layers. All 39 tests, type checking and the production build passed. The other 266 records and all screenshots remain unchanged.

- Mobile menu type agreed with saved open-menu views on 10/10 projects (6 dropdowns, 3 fullscreen, 1 drawer). Two right-side origins were measurable. Seven partial panels had no detected backdrop, three fullscreen overlays were unknown. Motion and layering lack independent accuracy labels. Modal and positive backdrop coverage comes from fixtures. All 37 tests, type checking and production build passed.

- Stage 9 passed 35 tests, type checking and the production build. SDK client tests initialized from an unrelated directory, checked the five-tool allowlist, input errors, pagination, stale analysis, subpath links and stderr-only startup errors. The HTTP fixture recorded one JSON request and no image requests.
- Live stdio checks against the deployed 296-project catalogue exercised every tool. Three-column grid search returned 10 of 112, fieldvista matching returned 10 with digitalharvest first, and separate HEAD checks returned HTTP 200 for all four fieldvista screenshot URLs.
- Restart MCP to refresh the snapshot. Screenshot availability reflects successful capture metadata. Client registration was documented without changing or testing personal Codex or Claude Code settings.

- Stage 8 passed all 32 tests, type checking and production build. Both `card grid 3 columns` and `three-column card grids` now return 112 projects. The two hero queries below still return 13 and 4.
- Generated profiles from three current records using DOM hero, non-footer blocks, detected components and legal format. Each returned ten candidates without its source. Reviewed the first three alignments per profile. `green-anchor` ranked `greenanchor` first (100%), matching both grids, split and carousel. `fieldvista` ranked `digitalharvest` first (92.6%, 88.6% coverage), with the four-column grid unconfirmed. `elevzio` ranked `honey-adventure` first (82.6%), preserving the grid, split and accordion sequence despite different column counts, reversed images and mixed legal files instead of PDF.
- Scores use heuristic weights and 35% credit for unknown evidence. Extra blocks are free to skip. These checks reuse extractor metadata and cannot establish visual fidelity, interaction behaviour or actual refactoring effort.

- All 28 tests, type checking and production build passed. Chromium verified every legal, year, DOM hero and component option against the built JSON under a subpath, plus combined filters, reset and pagination. CLI search, inspection and ordered comparison passed text and JSON checks.
- All 296 records matched cached tree revisions, entry paths, partial counts and legal formats. All recorded HTML, CSS, JavaScript and ES modules. Swiper appeared in 190. No failed, pending or stale analyses remain.
- The 2,150 content sections (5–13 per site) include 296 heroes, 222 about, 185 FAQ, 181 features, 150 contact, 129 testimonials, 112 gallery and 875 unknown. All sites had a separate footer. Primary layouts include 427 grids, 413 splits, 307 carousels, 270 full-width images, 243 centered text, 171 accordions and 319 unknown. Both purpose and layout were unknown for 145 blocks. Placement was unconfirmed for 1,085 and columns for 1,062.
- DOM heroes include 134 full-width, 77 centered, 51 split, 3 other and 31 unknown. Visual composition is unknown for 250, split for 38 and centered for 8. Both burger menus and sticky headers were detected on all 296 sites, carousels on 190, accordions on 172 and 349 CTA placements on 183. Unconfirmed components remain null. Counts measure detection coverage, not independently verified accuracy.
- CLI queries returned 13 matches for `split hero carousel faq` and 4 for `centered hero accordion PDF`. Before stage 8, only 112 of 117 results for `card grid 3 columns` had both attributes in one block. Component flags can coexist even when a block has only one primary layout.
- Three live local syncs found 358 repositories, 331 Pages sites and 296 published projects. Both repeats skipped 321 candidates after 10 exclusions, inspected zero and captured zero. All 1,191 checked files retained hashes and modification times.
- Workflow YAML parsed locally. Hosted Actions, branch permissions and Pages deployment remain unverified. No GitHub settings were changed. Deployment-only changes may require forced capture. Missing projects are retained until explicitly excluded.
- Optional legal formats come from revision-matched classification evidence (272 HTML, 23 PDF, 1 mixed). Extensions indicate observed formats only. Missing evidence stays unknown. Selection and filters reset on reload.
- During screenshot verification under a local repository subpath, all 296 thumbnail previews loaded and all 1,184 image responses matched their source files.
- The 1,184 WebPs total 210,522,804 bytes. Each type has 296 successes, no failures and no missing files. All images decoded and passed dimension and blank-image checks. All 296 open menus differed from their closed views and showed navigation on visual review.
- Spot checks of short pages, low-detail regions and footers found no obvious truncation. Automated checks cannot confirm every dynamic element rendered.
- Review found no evidence for adding two more projects to reach the expected 298. The catalogue remains at 296.

## Proposed next stage

Evaluate adaptive sampling for narrow exposed regions such as logicvia. Verify the documented MCP registrations in both clients and calibrate rankings with independently authored profiles. Hosted workflow execution remains unverified.
