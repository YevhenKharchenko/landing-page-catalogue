# Catalogue history

[Current state](../PROGRESS.md) | [Usage](../README.md) | [Archived README reports](#archived-readme-reports)

The following progress snapshot runs through Stage 31.2. Dates, proposed work and verification results reflect their original stages.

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

16. **Complete incremental synchronization.** Sync now fills missing desktop analyses and measures eligible mobile menus after screenshots and analysis. Menu version and retry state are independent of desktop extraction. Complete unversioned menus count as v1 without migration. Matching menu evidence survives desktop upgrades and failed remeasurement. Clean runners retain same-revision structure and Vite evidence. The named menus CLI still forces remeasurement.

17.1. **Shared structural filtering.** Added typed section constraints and inclusive project section count limits to `filterProjects` and `browse`. Each constraint matches one distinct non-footer section, including heroes. Matching can reassign overlapping candidates in any order. Grid columns require card grids. Existing text search and design ranking are unchanged.

17.2. **CLI and MCP structural search.** CLI search accepts repeated `--section` arguments and inclusive section count bounds. MCP `search_projects` accepts structured constraints, count bounds and an all-required `components` array alongside `component`. Both validate input with shared schemas and use the Stage 17.1 engine. Existing text, menu and ranking behavior is unchanged.

17.3a. **Responsive web filters.** Consolidated desktop controls into grouped dropdowns with counts, removable chips and Clear all. Renamed the FAQ component label to Accordion. At 700px and below the same controls move into a full-screen native dialog with collapsible groups and persistent reset and live result actions. The shared browse logic and comparison selection remain unchanged.

17.3b. **Web structural filtering.** The desktop inline panel and mobile dialog share dynamic section requirements, inclusive count bounds and the existing browse engine. Each populated requirement and the range have independent chips. Columns imply a card grid. Invalid ranges display feedback and leave other filters active.

17.3c. **Structural chip summaries and final verification.** Chips show the selected criteria without numbering. The expanded panel retains numbered requirements. Repeated requirements stay independently removable. Shortened the guidance on matching, inclusive counts and implied grids.

18.1. **Legal navigation investigation.** Replaced the deferred hero visual work. All 272 linked HTML Privacy and Terms pairs shared header markup. Privacy headers split into 182 full and 90 return-only. The other 24 projects linked shared PDFs.

18.2. **Legal analysis pilot.** Added named-only `npm run legal`, optional independently versioned `legalAnalysis` and static header inspection using parse5. Reuse matched deployment links and recover labels for shared PDF fragments. Aggregate `legalFormat` is unchanged. Terms navigation is unmeasured.

18.3. **Incremental legal classification.** Preserved the eight pilot records and filled 288 missing analyses. Sync and the legal CLI skip current records, invalidate by independent version, revision and URL, and retain prior evidence with a pending flag on request failures. Clean runners can use deployed landing HTML.

18.4. **Legal filters and matching.** Added Privacy format and navigation to shared filtering, the responsive Legal pages group, CLI and MCP. Search, inspection and comparison expose current document links. Matching scores distinct legal preferences at weight 2, preferring Privacy evidence for repeated formats. No new screenshots or data changes.

19.1. **Privacy Policy screenshot pilot.** Added named-only `screenshots -- --privacy` with independent `privacyScreenshots` records and paths. Reused landing-page preparation, full-page viewports and WebP quality 80. Sync and classification retain the records. No automatic capture, backfill or preview changes.

19.2. **Desktop Privacy viewport pilot.** Replaced the eight full-page desktop images and removed mobile Privacy support, files and records. The named CLI captures only the first 1440 × 900 viewport at WebP quality 80 and skips scrolling the document. The `viewport-1440x900` mode invalidates legacy captures independently of revision, URL, file and retry checks. No backfill, automatic capture or preview changes.

19.3. **Incremental Privacy capture integration.** Sync now runs the desktop capture queue after legal analysis, defers pending legal refreshes and counts Privacy failures separately. The CLI supports incremental selection with `--privacy --all`, a read-only `--dry-run`, numbered progress and failed project names. Preview interfaces are unchanged.

19.4. **Privacy backfill verified.** All 272 HTML policies have successful desktop captures (182 full headers and 90 return-only). All 24 PDFs had no capture record or file. The dry run found zero pending captures. No retries were needed.

19.5. **Privacy previews and screenshot metadata.** Added an on-demand Privacy Policy view to project preview and comparison. Each column shows the current desktop image or a placeholder and retains the document link when known. All five MCP tools expose current captures as `screenshots.privacy`. CLI JSON omits stale Privacy captures.

20.1. **Landing header investigation.** Reviewed desktop and mobile header strips and rendered examples. Selected separate fields for overall composition and navigation arrangement. Computed CSS and scroll observations resolve visual ambiguity in still images.

20.2. **Header analysis pilot.** Added optional independently versioned desktop and mobile measurements with named-only `npm run headers`. Saved 18 projects. Version, revision, deployment URL and pending failures control reuse. No sync integration, filters, recapture or full backfill.

20.3. **Header validation and incremental sync.** Added header analysis after Privacy capture for eligible projects. Sync and classification retain prior measurements and pending retries. The header CLI supports incremental `--all`, read-only `--dry-run`, numbered progress and named failures. README includes the PowerShell backfill command.

20.4. **Full header coverage verified.** All 296 projects have current v2 measurements for both widths. Two dry runs queued zero. No retries were needed. Catalogue SHA-256 stayed unchanged, unrelated metadata matched HEAD and the combined content and timestamp hash for all 1,456 WebPs matched Stage 20.3.

20.5. **Header extractor v3.** Wide brand links use the mark's position, app-store badges count as actions, and primary link wrappers contribute blur separately from banner paint. Refreshed four affected projects and eight controls. Older records lack the DOM evidence needed for selective reuse. The README PowerShell command is ready for incremental remeasurement.

20.6. **Header v3 backfill verified.** All 296 records match v3, indexed revision and deployment URL. Both dry runs queued zero. No unknown classifications, pending records or retries. Catalogue SHA-256 stayed unchanged during review. All 1,456 WebP contents and timestamps matched the previous baseline.

20.7. **Header search and matching.** Added viewport-specific Header filters with removable chips, shared desktopHeader and mobileHeader criteria for CLI and MCP, and current inspection and comparison data. Open-menu controls remain independent. Positioning stays inspection-only. Design preferences share at most four points across both widths, with at most two per field.

21.1. **Footer investigation.** Existing analysis identified 296 footers but left 258 layouts unknown. Reviewed 50 systematic and eight targeted screenshot pairs and checked 21 deployments. Selected independent composition, branding, navigation, legal, copyright, action and background measurements.

21.2. **Footer analysis pilot.** Added optional `footerAnalysis` v1 and named-only `npm run footers`. The header and footer runners share browser contexts, mobile emulation and atomic desktop/mobile replacement. Footer geometry groups visible controls, uses current legal URLs including PDF fragments and prioritizes parallel columns over separate copyright rows. No sync integration, filters, backfill or recapture.

21.3. **Footer validation and incremental sync.** Measured 15 new projects at both widths with v2. Sync and classification retain footer evidence and pending flags. Sync runs footer measurement after legal analysis and reports `footerFailures`. The footer CLI supports named refresh, incremental `--all` and read-only `--dry-run`. Missing, stale or pending legal analysis refreshes first. A failed legal refresh defers footer measurement. See README for the PowerShell backfill command.

21.4. **Footer backfill verified.** All 296 indexed projects have both v2 views matching revision and deployment URL. No pending flags, failures or retries. The incremental dry run queued zero. Verification changed no catalogue data.

21.5. **Footer navigation correction.** Version 3 separates home-linked wordmarks and placeholder links from navigation. Empty social labels supply no actionable destination. A single real navigation link retains unknown direction. Reused 270 unchanged v2 records with no navigation candidates at either width and refreshed only the remaining 26 by name.

21.6. **Footer filters and matching.** Added independent desktop and mobile criteria for all 13 footer attributes in shared filtering, the responsive Footer group, CLI and MCP. Landing previews and comparisons expose both views. Current v3 and compatible v2 evidence use the same freshness rules. Missing options are deferred. Optional v1 profile preferences split up to four points across both widths, grouping related legal, copyright and action fields.

22.1. **Carousel source analysis.** Added optional `carouselAnalysis` v1 and named-only `npm run carousels` JSON reporting. Source paths identify independent instances across viewport slots. Static Swiper declarations, breakpoint overrides, slide and role hints and custom controls stay separate from nullable runtime evidence, including pagination alignment and flanking arrows. Existing detection, public data, sync and filters are unchanged.

22.2. **Carousel geometry pilot.** Reused the 14 source reports and all 33 instance IDs with the shared landing browser. Added named report input and paired geometry output under `discovery/`. Controls use initial geometry. Eligible rails also use an interior snap for neighbors. No catalogue writes, new screenshots, behavior verification, sync or filters.

22.3. **Carousel behavior pilot.** Added `npm run carousel-behavior` using Stage 22.2 records and the shared browser runner. One visit per project and viewport in a run covers runtime inspection, idle observation, control clicks, boundary navigation and separate touch and mouse input. Results and per-instance traces stay in `discovery/stage22-behavior-pilot.json`. Added optional `arrows.functional` to v1. No catalogue writes, recapture, sync or filter changes.

22.4. **Carousel validation and incremental sync.** Added v2 paired indexing, CLI dry runs and named refreshes, sync failure counts and independent retries that retain prior evidence. Four source workers skip browser visits for clean empty scans. Three browser workers share Chromium and collect geometry and behavior in one visit per viewport. Runtime module evidence limits autoplay waits. Manual transitions are shortened after checking automatic movement. No filter changes.

22.5. **Carousel backfill verification.** Audited saved records and retried only 19 pending projects. No extractor or filter changes.

22.6. **Carousel filters and design matching.** Shared exact count and distinct carousel requirements across web, CLI, MCP and design profiles. Added responsive controls with measured options, advanced disclosures, removable chips and paired details in preview, inspection and comparison. Legacy desktop component evidence remains independent.

## Verification and limitations

### Stage 31.2 — Compact catalogue header and filters

Implemented Stage 31.1 Option A. Page Index is the accessible heading, with the live count, search and sorting in the desktop header. The header stays visible while refining filters. Chips precede the mutually exclusive Carousel and Structure panels. Switching preserves selections. Clear filters keeps search and sorting, while Reset all restores defaults. The mobile dialog retains its persistent actions. Cards, grid, matching and the public JSON endpoint are unchanged.

Chromium measurements in CSS pixels with no active filters, rounded to the nearest pixel. At widths 1440, 1280, 1024, 768, 390 and 320, first-card positions changed from 228, 279, 271, 316, 241 and 241 to 140, 140, 140, 189, 173 and 173 respectively. Desktop search widths changed from 172, 232, 184 and 534 to 550, 550, 550 and 388. At 768 the eight groups wrap into two rows of four. No horizontal overflow was observed. Physical touch devices and other browser engines remain unverified.

**Verification.** Type checking and production build passed. The full suite passed 139/140. The sibling-track carousel behavior fixture returned null instead of true and passed on an isolated rerun without changes. All five browsing tests passed again after balancing the tablet row, including panel switching and independent clear/reset coverage.

### Stage 30.2 — Private section source index and MCP

Validated the user-generated v1 index without reindexing. All 296 revisions, deployment URLs and 2,446 section identities matched. Counts were 2,378 confirmed, 55 partial, 13 ambiguous, zero unknown and zero failed projects. HTML and styles covered 2,433 rows, scripts 504 and assets 1,984. All 15,409 file references including candidates existed in the corresponding Git trees. All 2,468 HTML ranges were in bounds.

Partial evidence included 37 missing IDs (for example netbyteix Footer) and 18 unresolved asset cases (including clearform About). Repeated IDs across five projects caused ambiguous mappings. Coregamehub uses `home` on three separate partials. These checks establish file existence and location bounds, not exhaustive dependency accuracy.

`match_sections` attaches optional `source` after ranking. Current confirmed and partial rows receive compact file references with a three-asset preview. Ambiguous and unknown rows expose state alone. Invalid, missing or stale data leaves normal matching available. The local path defaults to `discovery/section-sources-all.json` with a `CATALOGUE_SECTION_SOURCES` override. No public data or ranking changes.

**Verification.** All 140 tests, type checking (including the Stage 30.1 guard) and production build passed. SDK checks covered valid, missing, stale and malformed indexes with unchanged rankings. A default-path query from outside the checkout returned confirmed Digitalplain Features references. The private report and loader markers were absent from public and built assets.

### Stage 30.1 — Section-to-source mapping pilot

Added `npm run section-sources` with named selection and explicit `--all` for a later local run. Reused checkout resolution, indexed Git blobs, HTML include normalization and Swiper parsing. Ignored v1 reports identify rows by repository, indexed revision and section index, retain paths, line ranges and selector evidence, and separate confirmed, partial, ambiguous and unknown identities.

The eight named projects took 0.82 s for extraction and writing after catalogue load. All 47 content sections and eight footers had confirmed HTML and styles (119 stylesheet links, including 55 shared base links). Fifteen rows had JS, covering nine static desktop tracks with interactive mobile behavior, one always-interactive gallery and five FAQ click handlers. Forty-six rows had 125 direct asset links. No ambiguous, partial, unknown or failed cases in the sample.

Checked every path and HTML range against the indexed Git trees. Verified Digitalplain Features and Lowtrail Reviews against the Swiper initializers, shared controls in Digitalplain, and separate IDs for Digitalsector's three unknown-purpose sections. Complex selectors, dynamic imports and generated styles remain limitations. No live site visits for extraction, cloning, API calls, full indexing or public catalogue changes.

**Verification.** All 137 tests and the production build passed. The single type check flagged two uses of a possibly undefined selector. Added an explicit guard after that run. Type checking the correction remains outstanding.

### Stage 29 — Section-level MCP matching

Added read-only `match_sections` with a strict `criteria` object and a default of five results (maximum ten). The independent ranker uses current indexed structural rows, uniquely linked geometry and single-instance carousel evidence. The snapshot covers 2,150 content sections and 296 footers across 296 projects. Each requested field has equal weight with partial credit for nearby geometry, explicit differences and separate unknowns. Existing matcher weights and catalogue data are unchanged.

Representative exact matches included bonusjet Features (three columns), digitalplain Features (two desktop columns and interactive mobile carousel), and booksie-escape-room Atmosphere and FAQ (split, image right, 1120 px). Repeated projects are allowed. Ambiguous controls and unlinked measurements stay unknown. Screenshot URLs identify whole project views. No new extraction, fingerprint dependency, source mapping or UI changes.

**Verification.** All 134 tests, type checking and production build passed. SDK coverage includes all three queries, argument validation, read-only registration, local and remote links and limits. Unit tests cover near matches, repeated sections, stale evidence, ambiguous instances and reordered mobile sections.

### Stage 28.3 — Desktop grid and mobile carousel correction

Reused 165 desktop tracks and measured only nine missing tracks on six desktop pages. All 174 static desktop instances were interactive on mobile. Corrected 157 desktop carousel rows across 102 projects (109 single-row, 48 multi-row). Column distribution was 16 two-column, 72 three-column, 35 four-column, 24 five-column and 10 six-column. Digitalplain Features measured x = 0, 350 and y = 0, 281, confirming two columns across two rows.

Structural, container and carousel refreshes apply the same correction using current, uniquely linked evidence and aligned slide boxes. The initial catalogue comparison verified that only the nine track additions and the 157 layout/column pairs changed. Applying the correction again made no changes. No scoring, controls, mobile behavior or screenshot changes.

Seventeen cases across 15 projects stayed unchanged. Sixteen carousel sections had irregular widths, spacing, offsets or row lengths. Acheckabout Process was a single vertical stack with an existing split layout. The local per-section report is `discovery/stage28-3-corrections.json`.

**Verification.** All 130 tests, type checking and the production build passed. Regression coverage includes single and multiple rows, ambiguous geometry, reordered mobile sections, stale evidence, Digitalplain Features and agreement across structural filters, CLI and MCP matching.

### Stage 28.2 — Incremental container geometry

Promoted all eight validated pilot pairs without visits. Optional `containerAnalysis` v1 stores the original views with revision and deployment URL under each catalogue project. Classification preserves prior evidence. Sync runs after carousel indexing, reports `containerFailures` and retries missing, outdated or pending pairs. A failed visit retains the previous pair and sets `containerAnalysisPending`. Only a valid pair clears it.

`npm run containers -- --all --dry-run` checks the queue without browser or writes. Omit `--dry-run` to refresh queued projects or replace `--all` with names for a limited run. Only named runs accept `--force`. New visits retain optional track-relative slide rectangles for already-static Swipers. The pilot lacks these rectangles. No responsive reclassification, ranking changes or screenshot refresh.

**Backfill.** Eight batches of 36 projects used the shared three-worker Playwright runner (793.0 s). Ten pairs failed image loading. The incremental CLI retried only those ten in 31.9 s, all successful. Total measured run time was 824.9 s. All 296 pairs are current, zero pending, zero queued on the final dry run. Removing container fields reproduced the original catalogue data. All eight imported pairs exactly matched the pilot. The public JSON now occupies 17.93 MB (0.93 MB locally gzipped).

**Coverage.** Each viewport has 296 headers, 2,150 sections and 296 footers. Effective width resolved for 2,674/2,742 desktop and 2,684/2,742 mobile regions. Across 32 projects, 67 desktop and 57 mobile sections have conflicting paths, and both mergecraft headers have transforms. All desktop sections linked. Duplicate IDs left 13 mobile links unresolved and line-puzzle had one unknown section without an ID.

**Slide evidence.** Captured all 165 eligible desktop tracks (727 boxes) and both mobile tracks (10 boxes). Nine static desktop tracks in the pilot lack slide boxes because those projects were reused.

**Verification.** Type checking and production build passed. Built and source JSON matched byte for byte. The initial suite run passed 126/127 including container validation, wrapping, changed URL, failed mobile refresh and pending retry checks. The web/CLI/MCP comparison reached the carousel toggle before catalogue initialization. Added a wait for rendered cards and verified keyboard focus on the production build with delayed data. Reran only the failed regression after the correction. It passed (1/1 in 33.4 s), confirming that carousel, header, footer and legal filters returned the same project names across all web, CLI and MCP pages.

### Stage 28.1 — Container geometry pilot

The pilot wrote eight named records to ignored `discovery/container-geometry.json`. Independent v1 records bind full name, indexed revision and deployment URL to prepared 1440 × 900 and 390 × 844 views. Each records header, detected sections and footer, rendered heights, wrapper paths, CSS background evidence, computed padding and effective content widths, alignment and viewport gutters. Desktop links require a current matching kind sequence. Mobile links use unique IDs or unambiguous known kinds.

All 8 pairs succeeded. All 94 sections and 16 footers linked. Including 16 headers, 124/126 regions had one effective width. Wideharborcrest Contact kept both title/body paths (1200/1440 desktop, 343/375 mobile) with null summary content. Schemenode's desktop hero measured 1192 with 128/120 gutters. Digitalplainpro mobile About narrowed from the common 335 to 289. Nested wrappers, separate media and duplicate labels remain sources of uncertainty.

All 16 saved WebPs matched the revision, URL and viewport width. Summed sections plus footer agreed with each image height within 1 px. Visually compared 12 saved header/hero crops and spot-checked rendered rectangles and padding on lowtrail, schemenode, digitalplainpro and wideharborcrest. These are same-sample checks. No screenshot regeneration, catalogue writes, sync integration or ranking changes.

Verification passed 124/124 tests, TypeScript and the production build. The new browser fixture covers nested asymmetric gutters, full-width paint, spanning media, competing widths, transforms and a mobile-only index shift.

### Stage 27.4 — Screenshot retrieval validation record

Across three independent screenshot-only validations, `match_design` retrieved **1/3** target implementations in its top five (digitalsector). `match_visual_family` retrieved **3/3** (digitalsector, schemenode and lowtrail). Implementation searches used the selected base as seed and excluded it. Scores across modes are not comparable. The README includes a reusable workflow and agent prompt.

**Digitalsector (27.3a).** Screenshot-only retrieval succeeded without Figma MCP. The recommended base was digitalsector, with very low reuse effort. Alternatives were outerprotocolway and northgrove.

| Mode | Ranked first | Score | Coverage |
| --- | --- | ---: | ---: |
| `match_design` | digitalsector | 93.2% | 99% |
| `match_visual_family` | digitalsector | 98.1% | 99.7% |
| `match_implementation` | outerprotocolway | 65.1% | 100% |

The main limitations were uncertain hero classification, missing container geometry, insufficient detail on mobile menu link positions and ambiguity about how layouts change across viewports.

**Schemenode (27.3b).** The selected base was absent from the original top five and second in visual-family retrieval. Its feature slider, reordered reviews and Privacy layout matched closely. Menu spacing and single-open FAQ behavior still differed.

| Mode | Ranked candidates |
| --- | --- |
| Original design | quietvalleycrest, mystora, wideharborcrest, quietpacket, trueharborcrest |
| Visual family | brightcoveanchor, schemenode, logicnode, longbinary, brightobject |
| Implementation | logicnode, longbinary, brightobject, brightcoveanchor, quietpacket |

Logicnode shared menu CSS and header JavaScript. Brightcoveanchor offered a closer hero composition. Both required changes to responsive content.

**Lowtrail (27.3c).** The selected base was absent from the original top five and first in visual-family retrieval. Source confirmed the six-section sequence, menu spacing and two mobile sliders that become desktop card layouts.

| Mode | Ranked candidates |
| --- | --- |
| Original design | gohubix, longfield, consultana, idlekime, smartunitbit |
| Visual family | lowtrail, smoothcorner, longfield, idlekime, smartunitbit |
| Implementation | outeranchor, questbrand, truepathway, softborderspace, digitalplain |

Truepathway offered reusable six-review carousel behavior. Outeranchor shared navigation infrastructure but lacked the sliders. Smoothcorner was a visual alternative with different slide counts.

**User-confirmed Lowtrail calibration evidence.** Relevant candidates were lowtrail, smoothcorner, longfield and consultana. Strong negatives were gohubix, idlekime and smartunitbit. Original design returned **2/5** relevant results (longfield, consultana). Visual family returned **3/5** (lowtrail, smoothcorner, longfield). These judgments apply to this target only. Implementation compatibility was assessed separately.

**Proposed next stage.** Preserve these labels for replay. Prioritize viewport-specific container widths and section gutters, desktop grid versus mobile carousel classification (including wrapping and controls), mobile menu bounds and link spacing, then section-level matching of order, dimensions and extra blocks. Privacy controls and reading widths also need finer evidence. Keep scoring weights unchanged until these signals can be evaluated.

**Verification.** `git diff --check` passed. Documentation only. No tests, builds, extraction, scoring changes or deployment.

### Stage 27.2 — Direct MCP client smoke verification (passed)

The connected Codex catalogue client listed all seven tools, including `match_implementation`, `match_visual_family` and `match_design`.

- `match_implementation` for digitalplain returned smoothcorner 56.6, digitalplainpro 53.7 and freshstudio 48.1, each with 100% coverage. All 296 projects were indexed, zero excluded. The source was absent. The first two scores and smoothcorner’s carousel score (12.3) match Stage 26.7. Six component summaries per candidate reported states, matches, differences and unknowns without raw hashes, consistent with Stage 27.1.
- `match_design` with the README three-column grid profile returned altaro, arczone and art-of-blast at 100 score and 100% coverage, each with matching layout and column paths.
- The connected `match_visual_family` tool accepted the minimal Wideharborcrest profile `{"schemaVersion":1,"mobileMenuType":"dropdown","desktopHeader":{"navigationAlignment":"center"}}`. With limit 3 it returned acheckabout, agency-locu and calmharbor in that order, tied at 100 with 100% coverage. Each cited both requested fields as matches with zero differences or unknowns. The profile differs from the original calibration input, so ranking parity was outside this smoke check.

### Stage 27.1 — MCP similarity tools

Added read-only stdio tools `match_visual_family` (v1 profile) and `match_implementation` (source name). Both reuse Stage 26.7 scores and return five candidates by default, with limits of 1–10. Responses summarize evidence without raw hashes. CLI and MCP share private v1 index validation and revision filtering. Missing or incompatible indexes affect only implementation queries. Existing tools and web assets remain independent.

All 26 selected non-browser tests, type checking and production build passed. With CATALOGUE_CALIBRATION=1, SDK stdio results matched CLI top-three names, scores and coverage for the Digitalplain design and digitalplain, brightcanvas and wideharborcrest sources. Exercised malformed, missing and stale index handling. No re-extraction or client-specific setup changes. Proposed next step is a Codex and Cline client smoke check after restarting the server.

### Stage 26.7 — Experimental similarity

Added independent offline design and source rankings in scripts/similarity.ts with a development CLI. Reused v1 profiles, shared alignment and the saved 296-project snapshot. No family gates, extraction, web or MCP changes. README documents budgets and evidence handling.

Original design profiles, implementation included. Ranks compare existing → experimental. Scores are experimental.

| Design | Known rank | Leading candidates and scores | Related ranks |
| --- | --- | --- | --- |
| digitalplain | 267→107 (56.4, 78.2% coverage) | plainvector 100, webspotix 100, match-xise 97.6 | digitalplainpro 222→245, brightkernel 296→246 |
| brightcanvas | 1→1 | brightcanvas 100, digitaljunction and evenhorizon 94.9 | meshvector 137→167 |
| wideharborcrest | 2→2 | quietvalleycrest 100, wideharborcrest 97.9, trueharborcrest 91.6 | alternatives remain #1 and #3 |

Separate diagnostic using the known sites' menu type, both header layouts, navigation, logo and CTA, desktop alignment and both footer compositions. With these added to both matchers, digitalplain ranked 199→2, digitalplainpro 186→100, brightkernel 275→67 and meshvector 107→87. This uses implementation-derived clues unavailable in the original designs. Extra sections still cost nothing, so webspotix ties despite three extras.

Source retrieval excludes self. Each cell gives rank or score within that source's query.

| Source | Top two (score) | Other related ranks |
| --- | --- | --- |
| digitalplain | smoothcorner 56.6, digitalplainpro 53.7 | brightkernel #13 |
| digitalplainpro | digitalplain 61.1, smoothcorner 52.2 | brightkernel #11 |
| brightkernel | ironpayload 51, questbrand 45.8 | digitalplain #3, digitalplainpro #7 |
| brightcanvas | brightstack and calmprotocol 39.8 | meshvector #4 |
| meshvector | vectorgrid 75.5, blueprintform 62.2 | brightcanvas #23 |
| wideharborcrest / quietvalleycrest | each other 82.5, trueharborcrest 58.2 | reciprocal |
| trueharborcrest | quietvalleycrest and wideharborcrest 58.2 | tied |

Wideharborcrest → quietvalleycrest scored 90 header, 90 menu, 71.4 footer, 77.8 FAQ, 84.2 Privacy and 81.8 carousel. Digitalplain's leader smoothcorner scored only 12.3 for carousels. Brightcanvas → brightstack scored 77.4 menu but 8 footer. Shared header.js contributes to two components. Sparse profiles, greedy rail assignment and missing columns limit conclusions. No general gain established. Proposed next step is independent human reuse labels and component-specific comparisons.

Five similarity and 13 existing fingerprint/matching tests passed, plus type checking, both CLI modes and production build.

### Stage 26.6 — Catalogue-wide experimental fingerprints

**Architecture decision.** Codex through MCP is the primary consumer for family-aware retrieval, component compatibility, section matching and reusable source discovery. Keep extraction and future matching in reusable, independently testable modules. CLI access supports development and verification. Keep fingerprints outside public assets and browser bundles. Preserve web functionality and shared structural metadata correctness without requiring interface parity for agent-only capabilities.

All four focused tests passed. Ten named batches produced one sorted v1 snapshot in ignored `discovery/component-fingerprints.json` (192.98 s, 3,554,139 bytes). All 296 unique outputs and local HEADs matched indexed revisions. No project or component failures. 17 projects had partial or unknown components.

| Component | Present | Partial | Absent | Unknown |
| --- | ---: | ---: | ---: | ---: |
| Header, menu and footer (each) | 295 | 1 | 0 | 0 |
| Carousels by project | 183 | 9 | 104 | 0 |
| FAQ | 175 | 9 | 109 | 3 |
| Privacy HTML source | 269 | 4 | 23 | 0 |

Missing conventional SCSS paths explain line-puzzle's partial shell. FAQ unknowns are citygaminghub, coregamehub and eternalquestgamehub. Honey-adventure has HTML source despite indexed PDF Privacy. Of 352 Swiper calls, 348 had complete file sets and four partial. All 322 indexed instances linked uniquely. Treat 30 additional calls as source-only evidence. Presence does not prove deployment.

**Distribution.** Stage 26.1 menu and header key plus desktop/mobile footer composition yielded 88 combinations (54 singletons). Top five 127/296 (42.9%), top ten 167/296 (56.4%). Largest groups were fullscreen/right with multi-row → stacked footer (51), dropdown/right with stacked → stacked (27) and fullscreen/distributed without logos with multi-row → stacked (26).

Exact header JS had 45 hashes (28 singletons), FAQ JS 18 (11 singletons). Largest clusters spanned 42 projects in 17 visual groups and 70 in 33 respectively. Normalized Swiper JS yielded 242 hashes (189 singletons) vs 244 exact. Digitalplain, Pro and brightkernel still share normalized gameplay. Wideharborcrest and quietvalleycrest gallery scripts match while trueharborcrest differs. The largest normalized menu tree merged 84 dropdowns and 64 fullscreen menus including greenanchor and datavector. One footer tree spanned 100 sites with two or three legal links including datavector and bluecanyon. Proposed next step is to check unmatched calls and unconventional paths, and require behavior and link-role evidence alongside markup before retrieval integration.

### Stage 26.5 — Offline component extractor

Added named-only `npm run fingerprints` with v1 JSON under discovery. Separate current visual metadata and per-component committed source hashes, normalized JS/HTML, responsive SCSS hints and partial organization. No production imports or catalogue writes.

Stage 26.4 sample only, 30/30 paired headers, menus and footers, 42 Swipers in 24 projects (all linked), 15 FAQs and 28 HTML Privacy pages. Remaining components absent, no extraction failures. Final local invocation took 3.48 s and wrote 382,236 bytes. Digitalplain trio gameplay normalized together. Wideharborcrest and Quietvalleycrest gallery scripts matched while Trueharborcrest stayed distinct. Greenanchor and Datavector shared menu markup but differed in scripts and menu type. Datavector and Bluecanyon shared footer structure while retaining two vs three legal links. Nine identical FAQ scripts.

Type checking passed. After correcting the HTML fixture to use list children, all four focused tests passed on rerun (`node --test tests/fingerprints.test.ts`). No production build required. Conventional filenames, lexical SCSS and scope-insensitive aliases limit generalization. Proposed next step is to validate additional source layouts before broader extraction.

### Stage 26.4 — Footer and independent fingerprint validation

The user identifies footer type alongside mobile menu and header type as a primary visual family indicator. Stage 26.1 supports this hypothesis (32% to 61% footer composition agreement among equal-length pairs). Reused the 15 originals and selected three new local repositories per Stage 26.2 group, in table order: blueprintform/brandaxo/clearharbor, aurenor/autobase-it/autospoton, bluecanyon/creativeroute/epic-match, agency-locu/calmledge/goldenform, clearpacket/ecospotway/ecounitix. All new HEADs matched indexed revisions, with clean tracked source paths.

- **Footer evidence.** No exact footer HTML or SCSS pairs in the original 15. Wideharborcrest and quietvalleycrest share normalized markup, store link, horizontal legal links, bottom copyright and 24/120px mobile/desktop padding. Trueharborcrest adds images. Brightkernel moves its left logo to center on mobile. Digitalplainpro moves inline copyright below links. Only 4/30 have desktop logos. No indexed non-legal footer navigation, so navigation variants remain unvalidated.
- **Independent replay.** New instances matching any original, exact → Stage 26.3 normalized: header JS 7→7/15, header HTML 0→8/15, menu HTML 0→12/15, FAQ JS 4→4/7, Swiper JS 2→2/24, dedicated Privacy header HTML 4→5/5, Privacy imports 11→14/14 (whole page vs import order). Normalization added structural matches, little JS recall. Brandaxo shares header JS with greenanchor and plainvector across fullscreen/dropdown menus. Of 45 menu DOM matches, 20 crossed menu types.
- **Visual vs implementation.** Of 225 new–original pairs, 45 matched menu and paired header signatures. Adding desktop/mobile footer composition retained 15. Exact header JS agreement rose from 11/45 to 5/15, losing six code matches. Footer DOM matched 8/15 new sites (38 pairs, 26 same composition). Requiring matching ordered display, direction, alignment and grid declarations retained 9 pairs, all composition matches but six differed in legal count (e.g. datavector vs bluecanyon, two vs three). Aurenor and greenanchor also share 160px desktop gutters and vertical links. Digitalplain and clearpacket share 76px footer padding on desktop despite different base gutters, but one extra text-align declaration split them. Footer evidence narrows visual reuse candidates, not proof of shared project architecture.

**Recommendation.** Pilot versioned records keyed by revision, component role/instance and path, with raw SHA-256, normalized DOM or JS digest, and responsive layout/control facts. Reuse saved visual fields. Retain legal counts, link roles and local padding overrides separately. Skip common infrastructure, whole-style equality and rigid declaration order. Parse changed partials, scripts and component SCSS offline, bucket by role and digest, then compare candidates. About 1.16 MB across 491 inputs for 30 sites (~11 MB at 296 if representative). Expected linear read/parse cost plus candidate comparisons. Ready for a shadow pilot only. Validate labeled reuse pairs and navigation-rich exceptions before ranking integration. No production edits, tests, builds or browser work.

### Stage 26.3 — Offline component fingerprint pilot

Compared the same 15 local repositories in memory. SHA-256 over raw bytes versus normalized representations, compared only within component and file role. Excluded reset, mixins, breakpoints and shared infrastructure. Missing files never match. Counts below are unordered file pairs, including same-project Swiper instances.

- **JS.** Compare parsed syntax without positions, comments or raw literal spelling. Rename ordinary identifiers and DOM lookup strings by first occurrence, retaining API properties, event names, controls and options. Header matches stayed at 14 pairs. Combining exact header.js with close-button presence, menu top and transform recovered the same three clusters: Digitalplain trio + brightcanvas + meshvector, greenanchor + plainvector, and the Wideharborcrest trio. These identify shared menu behavior, not identical desktop headers.
- **Carousels.** Across 18 Swiper scripts, 3 exact pairs became 5. Normalization recovered brightkernel gameplay alongside digitalplain and digitalplainpro despite helper-name capitalization. Masking spacing and speed raised this to 7, joining trueharborcrest to wideharborcrest and quietvalleycrest (8 vs 16px gap). Keep tuning differences visible. The shared script pattern does not establish slide dimensions.
- **HTML.** Parse ordered tags, role/type/expanded attributes and class relationships, retaining Swiper classes. Ignore copy and asset URLs, rename other classes by occurrence, collapse adjacent repeated subtrees. Header pairs rose from 1 to 10 and menu pairs from 1 to 11. Four false menu equivalences joined greenanchor/plainvector dropdowns (72px top) to datavector/logicvector fullscreen menus (0). Script and CSS checks separate them. Conversely brightkernel's strict menu tree missed its script peers. FAQ scripts matched 21 pairs (7 of 8 files identical), markup only 6. Share accordion logic separately from styling.
- **Privacy and SCSS.** Ordered Privacy imports matched 31 pairs vs 5 exact page pairs. Dedicated header markup rose from 9 to 13 pairs, including a changed SVG reference in brightcanvas. Import order alone splits green-anchor from other full-navigation pages. No exact or strict token matches across 78 component stylesheets after removing comments, spacing and class names. Masking most declaration values while retaining layout and motion properties recovered all three Wideharborcrest menu pairs. Use only as supporting evidence.

**Proposed integration.** Store optional versioned fingerprints per revision, component instance and file role, with paths and explicit option differences. Prefer exact matches, then corroborate normalized JS with markup and behavior-critical CSS. Keep partial imports separate from navigation semantics. Validate on independent positive and negative pairs before indexing. Identifier normalization lacks scope resolution, and this selected sample cannot establish general precision. No production or source edits, tests, builds or browser work.

### Stage 26.2 — Targeted local source validation

Inspected selected HTML, SCSS and JS in 15 local repositories. HEAD matched the indexed revision in all 15, with no tracked differences in the inspected paths. Purposive sample, no catalogue-wide inference. Padding below is per side on the base desktop container, not measured section geometry.

| Stage 26.1 group | Local sample | Source evidence |
| --- | --- | --- |
| Fullscreen, right | digitalplain, digitalplainpro, brightkernel, stonepath | First three share a separate close button, fixed right slide-in menu and byte-identical header.js despite 32/68/82px padding. Stonepath uses a different menu without that slide-in, 64px. |
| Dropdown, right | green-anchor, greenanchor, plainvector | Last two share header.js, 72px menu offset and 160px padding. Green-anchor uses setMenuOpen, 96px offset and a 1152px container with 16px padding. Both approaches yield 1120px inner width at the cap. |
| Fullscreen, distributed | datavector, logicvector, bounce-mania | Logo-free navigation, 80px padding. First two wrap the header background. Bounce-mania adds updateHeaderState and a separate menu button wrapper. |
| Dropdown, center | wideharborcrest, quietvalleycrest, trueharborcrest | 120px padding, 48px menu offset. Identical header.js, observer.js and Privacy header markup. First two also share exact header and menu HTML and gallery.js. |
| Fullscreen, center + CTA | brightcanvas, meshvector | 50/64px padding. Both share the Digitalplain trio's exact header.js and slide-in markup pattern despite different desktop navigation. |

**Architecture vs appearance.** All 15 share byte-identical breakpoint, mixin and reset files, fixed headers, separate header/menu partials and component SCSS. Fourteen use 375/1440px container caps. Shared 375/768/1440px breakpoints discriminate poorly. Header and section overrides matter (digitalplain header 122px vs base 32px). No identical menu SCSS files. Geometry reinforces some subgroups but splits shared code and collides across groups. The five visual groups both split and combine implementations.

- **Carousel.** Digitalplain and Pro share gameplay.js, Swiper wrappers, custom arrows/dots and a 1→3 slide switch disabling touch at 1440px. Datavector uses the same switch without those controls. Wideharborcrest uses fixed 293px gallery slides, desktop auto sizing and arrow handlers. Trueharborcrest changes slide width and mobile gap.
- **FAQ and Privacy.** Seven of eight FAQ scripts are identical across four groups. All eight use .is-visible and button-driven accordions with varied wrappers and height styling. Plainvector adds sprite handling. Eight Privacy pages load a dedicated return header, six reuse main navigation and bounce-mania supplies policies.pdf. Policy typography, background wrappers and spacing vary even where partials match. Neither feature is required.

**Proposed follow-up.** Retrieve by component as well as project. Prefer exact script matches, then compare menu DOM, open/close handlers and transforms, Privacy partial imports, and Swiper controls plus breakpoint behavior. Use effective widths and local padding only as supporting evidence. Validate on held-out user-confirmed pairs before merging groups or indexing fingerprints. No source changes, measurements, tests or builds.

### Stage 26.1 — Offline template family pilot

Grouped 296 saved records by mobile menu type and each header's composition, navigation type and alignment, logo and CTA positions. Both headers are single-row on 290 sites. Two menu types cover 279. Header details alone give 26 groups (top five 249), adding menu gives 48 (25 singletons, top five 193 or 65.2%, ten needed for 80%). These are structural candidates. Coverage depends on grouping and does not establish the number of source templates.

The largest groups share horizontal desktop and collapsed mobile navigation, left logos and no header CTA unless specified.

| Menu / desktop navigation | Projects | Recurring evidence | Example |
| --- | ---: | --- | --- |
| Fullscreen / right | 74 | 51 multi-row desktop and stacked mobile footers | digitalplain |
| Dropdown / right | 56 | 27 stacked footers at both widths | green-anchor |
| Fullscreen / distributed, no logos | 26 | 26 multi-row / stacked footers, 22 full-width heroes | datavector |
| Dropdown / center | 19 | 16 return-only Privacy pages, 14 with 9–10 sections | wideharborcrest |
| Fullscreen / center, right desktop CTA | 18 | 9 split heroes, 11 without carousels | brightcanvas |

Among equal-length project pairs, adding the same group raised observed agreement on paired footer composition from 32% to 61%, Privacy format 85% to 96%, HTML Privacy navigation 61% to 76%, known hero layout 40% to 50%, carousel state mix 32% to 37% (285 complete records), and partial count 34% to 55%. FAQ presence stayed near 53%. Exact ordered non-footer layout agreement reached just 1%, purpose sequence 7%. Unknowns occur in 184 layout and 292 purpose sequences. Menu alone was more informative than headers for footers, less for Privacy navigation. Descriptive associations favor large groups, not proof of shared code.

Calibration replay using known implementations as proxies, original ranks including the target. Same group and section count brought digitalplainpro from 222/296 to 8/12. Both Digitalplains and brightkernel share five sections, a right-opening fullscreen menu, full-width hero, 11 partials and static desktop groups with single-slide mobile dots and centered arrows. Pro has one instance versus three and a different footer. Brightcanvas shares its group and length with eight alternatives including lowprofile (#42), but none of its previous top three. Wideharborcrest retains quietvalleycrest and surfaces quietpacket (#7) among seven alternatives. Requiring its hero label would lose quietvalleycrest. No demonstrated improvement in reuse quality yet.

**Proposed next step.** Compare a parallel family shortlist with user-confirmed project and section matches. Keep FAQ and Privacy optional. All records name src/index.html. Partial counts cannot establish shared organization. Inventory gaps in container widths, page and section padding, FAQ markup and behavior, Privacy styling, partial paths and recurring CSS/JS before considering targeted extraction. Metadata only, no production changes, measurements, tests or builds.

### Stage 25.2a — Retrieval and ranking investigation

Replayed the unchanged Stage 24.1 and 25.1 profiles on 296 saved records. Ranked each project's shared matcher result by score, coverage and full name before the usual top-ten cutoff. Ranks include the original. Reviewed saved desktop and mobile previews for both Digitalplain projects and selected desktop alternatives. Plaintrail had no independent profile.

- **Digitalplain.** `digitalplainpro` ranked **222/296**, score **39.6%**, coverage **68.6%** (220 higher scores, three tied on score). Hero purpose and the two-column grid matched. In zero-based profile order, section 2's three-column grid aligned to About (full-width image), section 3's three-column testimonial grid to FAQ (accordion, wrong purpose), and section 4 FAQ went unaligned. Both requested three-column counts and CTA were unknown. Confirmed weight 10 plus 35% of 11 unknown out of 35 gives 39.6%. The ordered alignment skipped How It Works to match Features. The screenshot shows FAQ is present.
- **Classification.** Both have a background hero and FAQ accordion. `digitalplain` (267th, 31.9% score, 74.3% coverage) has Features, How It Works and Testimonials classified as carousels with unknown columns. All three are static on desktop (4, 3, 3 fully visible), interactive on mobile (one visible). Pro has only the How It Works carousel (3 to 1), followed by an indexed two-column Features grid and About instead of Testimonials. Similar styling masks differences in order and mobile behavior.
- **Scope.** Of 322 saved instances, 174 in 110 projects are desktop-static and mobile-interactive. 173 in 109 projects map to carousel sections with unknown columns, all slides fully visible and no peeking. These are review candidates, not confirmed errors. Of these, 48 in 39 projects show four slides. Digitalplain Features is visibly 2×2 despite four visible slides. Saved counts and declarations lack row coordinates. They establish responsive state, not reliable grid layout or column count.
- **Ranking.** Extra candidate sections cost nothing. Nine of Digitalplain's ten best alternatives and all ten of Brightcanvas's exceed five sections. Webspotix scores 100% while skipping three. Digitaljunction and Evenhorizon both score 93.8% at full coverage with one reversed image placement each, skipping one and five sections respectively. The sparse Brightcanvas profile omits visual style, mobile arrangement and section roles beyond hero. Its first-place original does not establish alternative quality.
- **Wideharborcrest.** None of its ten best alternatives exceeds nine sections. Seven have unknowns. Brandriver (#5, 81.9% score, 77.6% coverage) gets about 7.8 percentage points from six unknowns. Quietpacket (#7, 79.3%, 95.3%) shares the game theme but differs in card counts and lacks an aligned progression block. The original's below versus full-width contact art mismatch remains ambiguous. No independent labels establish the closest alternative.

**Proposed priorities.** (1) Preserve mobile carousel evidence and flag static desktop groups for visual review. Require row geometry or screenshot confirmation for columns. (2) Capture supported purposes, mobile variants and intended section count from Figma, distinguishing appearance from behavior. (3) Evaluate a skip-cost tie-breaker for complete profiles and separately compare reorder-tolerant retrieval and unknown credit against human shortlists. Avoid penalizing omissions in partial profiles. No matcher or data changes, live measurements, tests or builds.

### Post-Stage 22 release smoke test

No release blockers found at 8a0c976. Reused Stage 22.6 test, type-check and build results. Chromium served the existing build under /catalogue/ and showed 296 projects, 16 with a split hero and exactly one carousel, then 296 after reset. CLI and connected MCP search returned the same 16 names. The equivalent v1 profile returned the same ten projects in order via CLI and MCP, led by bonusjet (100% score and coverage on those two criteria). The bundled CLI profile still ranked digitalharvest first (92.6% score, 88.6% coverage).

Deferred documentation improvement (proposed) — connect the README’s Figma guidance, profile examples and tool reference in one worked selection example. Separate visible structure from inferred DOM and interactions, use exact filters only for requirements, then review coverage, differences and unknowns. Compare shortlisted screenshots and inspect the source before choosing a base. A perfect score on two criteria leaves styling and reuse effort untested.

### Stage 22.6

Both widths and all criteria bind to one instance. An augmenting path can reassign a broad requirement to free a specific match. Only current complete evidence establishes an exact count. Partial records can still prove individual matches. Unknowns never prove negative criteria. Each design requirement scores as a unit, sharing a four-point budget with count, reduced to two extra points alongside the legacy component. Profiles without carousel preferences retain their scoring.

The initial suite passed 108/109. Restored omission of unavailable carousel metadata in CLI JSON. All 19 affected and new tests then passed, covering the failed regression and three new tests (112 distinct tests across runs). Verified same-instance and distinct matching, stale and partial evidence, CLI and MCP ranking parity, cross-interface result names, keyboard focus, advanced controls, resize to 320px and reset in Chromium. Type checking, production build and whitespace checks passed. The existing 296 projects and 322 instances remain intact. Prior metadata matched Git after excluding backfilled additions. Screenshots were unchanged. No new measurements or physical device tests.

### Stage 22.5

All 19 retries succeeded (18 complete, progrider partial). All 296 records pass schema validation and match version, revision and deployed URL. 285 complete, 11 partial, zero missing, stale, pending, failed or queued. Four projects have unresolved initializers, four have unmatched controls and three have uncertain pager mappings. These partial records all contain positive evidence.

192 projects have 322 Swipers. 104 have confirmed absence. Projects by instance count (0/1/2/3/4/5/6/7) total 104/111/48/22/8/2/0/1. Logicvia has seven. Content is mixed in 125, images in 113 and text in 84. Gallery (101), testimonials (63), features (36) and gameplay (27) lead. 49 roles are unknown.

Desktop component detection agrees on 190 positives and 104 negatives. Joy-royal-mania samples and pricing and evil-rush gallery are hidden on desktop and interactive on mobile, explaining both additional positives. Across instances, 130 are interactive at both widths, 174 change from static to interactive and 14 from hidden to interactive. Four desktop interactions become static (upunitex, candy-quest) or hidden (idlekime, oink-games) on mobile.

| Instance counts | Desktop | Mobile |
| --- | --- | --- |
| Interactive / static / hidden | 134 / 174 / 14 | 318 / 2 / 2 |
| Full slides (slides × views) | 1×14, 2×24, 3×91, 4×101, 5×41, 6×34, 8×2, 9×1 | 1×317, 2×1, 5×2 |
| Partial none / both / left / right | 195 / 64 / 17 / 32 | 151 / 165 / 0 / 4 |
| Centered / autoplay observed / loop observed | 30 / 8 / 2 | 315 / 10 / 7 |
| Swipe / drag successful | 120 / 120 | 317 / 318 |
| Functional arrows / absent | 101 / 207 | 87 / 233 |
| Below / middle / above | 57 / 38 / 6 | 77 / 10 / 0 |
| Grouped center / opposite / grouped right / unknown | 52 / 43 / 5 / 1 | 72 / 12 / 3 / 0 |
| Arrows flank pager / both present | 5 / 6 | 46 / 46 |
| No pager / dots / bars / custom | 300 / 5 / 3 / 0 | 234 / 71 / 10 / 5 |
| Center / distributed (all below and clickable) | 8 / 0 | 85 / 1 |
| Indicators (count × views) | 2×1, 3×4, 4×1, 5×1, 6×1 | 3×25, 4×20, 5×26, 6×12, 7×1, 8×1, 10×1 |
| Active color / scale / size / opacity / custom (overlap) | 7 / 0 / 2 / 0 / 2 | 67 / 50 / 13 / 3 / 2 |
| Slide / group / progress / unknown | 5 / 1 / 2 / 0 | 80 / 1 / 0 / 5 |

Hidden layouts exclude geometry and controls. Behavior and active centering apply to interactive views only. Stillcorner desktop reviews have unknown loop behavior (declared group size six for six slides). Widezone desktop gallery has unknown swipe and drag. Logicvia desktop process has unknown arrow arrangement but two groups for five slides at three per group. Outerprotocolway mobile locations has three groups of two. Line-puzzle play is the only confirmed moving window (three dots for eight slides). Five mobile mappings and window states remain unknown across acheckabout, agency-locu and midoutline. Webspotix FAQ has the sole distributed pager. Both desktop loops are in runes-master. Groovy-galaxy mobile gallery accepts drag but did not swipe.

Removing only newly added analyses reproduced the entire HEAD catalogue by deep comparison, including the 29 earlier records. Git reported no screenshot changes across 1,456 tracked WebPs. Reused Stage 22.4 verification. No bulk rerun or new independent browser audit.

### Stage 22.4

All 109 tests passed. Type checking and the production build passed. The 15-project validation reused existing catalogue data and did not recapture screenshots. An independent Chromium pass enumerated wrappers without source IDs and checked options, content, rectangles, styles, indicator assignments, transitions, boundary navigation and emulated touch and mouse input at both widths.

The positive sample covered acheckabout, epic-merge, jewel-blaze-kingdom, everblast, triple-hidden-match, matching-mystery-dragonland, neonflare, netbyteix, midoutline, clearhollow, plainmarket and sparkle-fantasy. Unitnode, fieldvista and amberbridge had no carousel evidence in source or either rendered view.

| Field | Agreement and coverage on the tested deployments |
| --- | --- |
| Presence and instance counts | 15/15 each. 31 instances in 12 projects |
| Slide counts and image/text hints | 31/31 each. Role hints reviewed against section labels and content. Three galleries lacked headings |
| Slides per view, group size, loop setting, touch permission, mouse simulation | 56/56 each against effective runtime options. Five hidden views and one desktop list without Swiper excluded |
| Layout state | 62/62. Desktop had 16 interactive, 10 static and 5 hidden. All 31 mobile views were interactive |
| Full count and partial neighbors | 57/57 visible views each at settled positions. 27 had partial neighbors |
| Active centering | 47/47 interactive views |
| Arrow presence, placement, arrangement, flanking pagination | 57/57, 22/22, 22/22 and 8/8 respectively |
| Pagination type, placement, alignment, count, active appearance | Type agreed on 57/57 including absence. Other fields agreed on 20/20 each |
| Arrow navigation and pager clickability | 22/22 and 20/20. Clickability checks movement on a tested destination |
| Pager mapping and windowing | 16/20 resolved and agreed per field. 14 individual and 2 progress displays. No confirmed moving windows |
| Boundary wrap, touch swipe, mouse drag | 47/47 each. Four mobile loops and no desktop loops. All 47 responded to both inputs |
| Autoplay | Runtime checks agreed on 47/47. 12 advanced, 16 declared but inactive, 19 without enabled autoplay. Declaration alone matched movement on 31/47 |

- Acheckabout destroys its process Swiper on desktop but leaves four visible cards, now classified as static. Its three mobile loop pagers selected the preceding logical slide on last-dot clicks. Midoutline features lost its active marker beyond slide three of six. Mapping and windowing stay unknown for these four pagers. Sparkle-fantasy's unmatched features initializer was excluded from counts.
- Everblast and triple-hidden-match desktop galleries show start, interior and end. Distinct clicks selected different slides under the same middle marker. Waiting for a scale transition resolved a false movement signal at the sparkle-fantasy boundary. Rechecked neonflare desktop gestures on the exposed image after controls intercepted input. Rechecked acheckabout and jewel-blaze-kingdom geometry after settling.
- Retained all 33 prior instances unchanged after checking IDs, revisions, URLs, paired geometry and behavior traces. The catalogue has 29 v2 records, 26 positive and three confirmed empty. Five partial records retain diagnostics without retries. Unrelated metadata matched Git and screenshots were unchanged.
- The 15-project run took 46 seconds. The incremental dry run queued 267 projects with zero pending retries. Cached desktop evidence covers 165 of these and 252 sections. Extrapolating by section and browser-project counts gives about 6–11 minutes before overhead. Allow 8–15 minutes under similar conditions. Full backfill was not run. See README for the PowerShell command.

### Stage 22.3

All 105 tests passed. Reran the three behavior regressions after refining geometry readiness. Type checking, the production build and whitespace checks passed. Chromium input was emulated. No physical devices were tested.

All 14 projects and 33 IDs retained their source evidence. Tested 7 desktop and 33 mobile interactive views. The 23 static and 3 hidden views remained unchanged and inapplicable. No sibling index changed across recorded interactions. Agreement compares observed outcomes with the indicated evidence on this pilot, without independent device testing.

| Field | Desktop | Mobile | Agreement and limitations |
| --- | --- | --- | --- |
| Arrow navigation | 5/5 | 13/13 | All 18 visible sets advanced and returned. Other views lacked applicable arrows. |
| Pagination clickability | 3/3 | 27/27 | All 30 visible pagers moved on a nonactive click. One had inconsistent destinations. |
| Mapping | 2 slide, 1 group | 25 slide, 1 group, 1 unknown | 29/30 resolved against runtime group size, active marker and destination. |
| Indicator window | 3 fixed | 25 fixed, 1 moving, 1 unknown | 29/30 resolved. Line-puzzle reassigned the three visible targets from 0–2 to 1–3 after selecting slide index 2. |
| Loop | 2 yes, 5 no | 3 yes, 30 no | 40/40 matched runtime settings at both boundaries. Runes-master wrapped on both widths and agency-locu only on mobile. |
| Autoplay | 1 yes, 6 no | 1 yes, 32 no | 40/40 matched runtime running state. Only 22/40 agreed with declaration presence. |
| Touch swipe | 7/7 | 33/33 | 40/40 agreed with runtime touch permission after frame-paced gestures. |
| Mouse drag | 7/7 | 33/33 | 40/40 agreed with movement and simulated mouse settings. |
| Partial neighbors | 30/30 | 33/33 | All 63 initial samples agreed with saved views and all 63 equivalent positions agreed with Stage 22.2. |

- Of 20 interactive views declaring autoplay, only agency-locu advanced unaided at both widths. The remaining 18 lacked a loaded autoplay module and stayed still during their delay-based observation. The other 20 lacked configured or running Swiper autoplay and used runtime evidence only.
- Logicvia desktop process jumped from index 0 to 2 for the final three-wide group of five. Outerprotocolway mobile jumped to 4 for the last pair. Agency-locu mobile selected index 8 when clicking dot 9 (zero-based), and dot 1 left index 0 unchanged. Its clickability means at least one click moved the rail. Mapping and windowing remain unknown.
- Rechecked logicvia mobile geometry after waiting for running slide transitions. A 300 ms FAQ margin transition had briefly displaced the middle slide. Eight mobile first-position previews correctly gained a left neighbor at interior snaps. Full-box counts matched Stage 22.2 in all 63 visible views.
- On runes-master desktop the 1.45× active character box exceeded the hidden-overflow wrapper by 6.35 px. The text range ended 0.90 px inside and the image 69.05 px inside. The strict count stays at two full boxes with three readable characters. Scroll the window directly because centering the element can scroll the clipping ancestor itself.

### Stage 22.2

All 102 tests passed, including the geometry and pilot input regressions. Type checking, production build and Git whitespace checks passed.

Desktop had 7 interactive, 23 static and 3 hidden instances. All 33 mobile instances had interactive geometry. Two runs produced identical JSON (SHA-256 `363dcdf8f482cd8fcdd8cd327329cc69574d8381626f9b92df2b5268d0b5114d`). Source evidence, including megacorezen's two diagnostics, was preserved. Compared 28 saved full-page views and a separate inspection of rendered rectangles, snap positions and computed CSS. These are pilot agreement checks on the same sites, not independent accuracy estimates.

| Field | Agreement / reviewed | Unknown or inapplicable out of 66 |
| --- | --- | --- |
| State | 66/66 DOM layout review | 0 |
| Fully visible slides | 62/63 saved, 63/63 DOM | 3 hidden |
| Partial neighbors | 55/63 saved, 63/63 DOM | 3 hidden |
| Active slide centered | 40/40 DOM | 23 static, 3 hidden |
| Arrows visible | 63/63 saved and DOM | 3 hidden |
| Arrow placement | 18/18 saved | 45 absent, 3 hidden |
| Arrow arrangement | 17/17 saved | 1 unresolved, 45 absent, 3 hidden |
| Arrows surround pagination | 13/13 saved | 53 without both controls |
| Pagination type including none | 63/63 saved | 3 hidden |
| Pagination placement | 30/30 saved | 33 absent, 3 hidden |
| Pagination alignment | 30/30 saved | 33 absent, 3 hidden |
| Indicator count | 30/30 saved and DOM | 33 absent, 3 hidden |
| Active appearance | 30/30 computed CSS | 33 absent, 3 hidden |

- Eight mobile stills show only the next slide where the interior position exposes both neighbors. These are three smoothcorner, three brightorbit, neonjack and cloudhubon rails. On runes-master desktop the scaled character box extends about six pixels beyond its clipping ancestor. Three characters are readable but only two boxes fit completely.
- Logicvia's desktop process section has one fully transparent arrow at the first position. Pair arrangement remains unknown. Its two bars occupy a separate row. Crystal-quest desktop grids fit despite multiple snap points. Line-puzzle and joy-royal-mania use separate desktop content in place of hidden rails.
- All 66 views leave autoplay, loop, swipe and drag unknown. All visible pagers leave clickability, mapping and windowing unknown. Stills cannot establish those behaviors.

### Stage 22.1 and earlier

- Stage 22.1 checked the 14 named deployments in README. Matched 33 instances against 30 cached desktop sections, including one extra on line-puzzle and two on joy-royal-mania. Found 30 declarations with a 1440px breakpoint, 15 arrow pairs, 27 pager candidates and 11 pagers between sibling arrows. All viewport slots remained null. Thirteen scans completed without diagnostics. Megacorezen retained three instances and reported two unmatched control selectors.
- All 100 tests passed, including seven new carousel regressions. Type checking and production build passed. The pilot inspected HTML and entry scripts only. Deployed revisions are not independently verified. Dynamic or unsupported implementations can be missed. Source order cannot establish visual placement or behavior.

- Stage 21.6 passed all 93 tests, type checking and the production build. Ordered results agreed across core, web, CLI and MCP. Desktop multi-column returned 18, mobile wrapped legal links 7, four legal links plus no CTA and a centered mobile logo 3, combined store badge, social, copyright, header and Privacy criteria 21, social links 7 and mobile contact with centered legal links and copyright 27.
- Two profiles gave identical top-ten names, scores and coverage across core, CLI and MCP. Eventqela and evenhorizon ranked first respectively. CLI and MCP inspection and comparison matched saved v2 and v3 evidence. Checked missing, stale, null and false evidence and correlated scoring weights.
- Chromium checked mobile chips, reset, resizing and comparison at 320–1440 px. All 80 production select values matched catalogue counts under a subpath. Desktop panel bounds passed from 701 to 1920 px with one dropdown open at a time. On narrow layouts an open dropdown can cover lower controls until dismissed. Physical devices remain untested. Catalogue SHA-256 and the combined content and timestamp hash of all 1,456 WebPs were unchanged.

- Stage 21.5 checked saved images and rendered links. Megacorezen has a left desktop and centered mobile wordmark. Joy-royal-mania, agency-locu and codemo use empty address or hours links. All four now have no navigation. Agency-locu's desktop contact details and legal links form parallel columns. Eventqela retains vertical navigation at both widths and no functional social links. Stillcorner, coregamehub and webflowio confirmed wrapped navigation, mixed real and placeholder links, and genuine social destinations respectively.
- Desktop/mobile navigation counts are none 274/275, horizontal 6/1, vertical 15/17, wrapped 1/3 and unknown 0/0. Dry run queued zero. Only 13 measured fields changed across five projects. Unrelated metadata and all 1,456 WebP contents and timestamps were unchanged. All 91 tests passed, with the eight footer tests rerun after refining contact geometry. Type checking and the production build passed.

- Stage 21.4 compared all 520 original pilot attributes with v1. Only the version changed. All 15 Stage 21.3 pairs were unchanged. Removing footer metadata reproduced the Git catalogue data. All 1,456 WebPs retained the Stage 21.3 combined content and timestamp hash.
- Counts below cover 296 projects per width. Navigation accounts for all six null values across 7,696 measurements.

| Footer attribute and category order | Desktop | Mobile |
|---|---|---|
| Composition (single-row, stacked, multi-row, multi-column) | 71 / 70 / 138 / 17 | 0 / 268 / 23 / 5 |
| Navigation (horizontal, vertical, wrapped, none, unknown) | 6 / 15 / 2 / 270 / 3 | 1 / 17 / 4 / 271 / 3 |
| Legal layout (horizontal, vertical, wrapped) | 233 / 63 / 0 | 113 / 176 / 7 |
| Legal count (2, 3, 4) | 103 / 190 / 3 | 103 / 190 / 3 |
| Legal alignment (left, center, right, distributed) | 16 / 87 / 154 / 39 | 56 / 216 / 10 / 14 |
| Logo (left, center, right, none) | 40 / 10 / 0 / 246 | 20 / 29 / 0 / 247 |
| Copyright (inline, top, middle, bottom, none) | 91 / 5 / 1 / 199 / 0 | 2 / 7 / 8 / 279 / 0 |
| Copyright alignment (left, center, right) | 64 / 200 / 32 | 31 / 251 / 14 |
| Present (contact, social, store badge, CTA) | 44 / 7 / 21 / 25 | 44 / 7 / 21 / 25 |
| Background (solid, transparent, translucent, gradient, image) | 234 / 32 / 10 / 7 / 13 | 236 / 32 / 10 / 7 / 11 |

- Screenshot and DOM spot checks found one navigation candidate per width on megacorezen (home title), joy-royal-mania and agency-locu (empty-href address links). Direction is unresolved. Eventqela's three empty-href social labels count toward wrapped navigation and lack social destinations. Claruno hides its logo on mobile. Truepathway places copyright above its bottom mark. Epic-merge wraps mobile legal links below copyright. No right logo or absent copyright was detected. Spot checks do not establish catalogue-wide accuracy.

- Stage 21.3 compared 30 saved views with rendered geometry, destinations and CSS. Initial agreement was 381/390. Composition was 28/30, legal alignment 29/30, CTA 26/30 and background 28/30. Logo position, navigation, legal layout, legal count, copyright placement, copyright alignment, contact, social links and store badge each scored 30/30. After refinement all 13 fields agreed on 30/30 with no unresolved values. This second comparison reused the calibration sample.
- Webflowio and match-luna-nune had social destinations that made CTA evidence uncertain. Logicvia paints a short gradient behind legal links. On mobile, eco-byte-io's centered logo sits above an offset contact group and autobase-it distributes legal links with flex spacing. Three mobile legal groups wrapped, five projects had social links and econestgen had translucent paint. Clearhollow and econestgen put copyright in the middle on mobile. No right-hand logo or absent copyright appeared in the new live sample. Right branding is fixture-tested.
- All 90 tests, type checking and production build passed. Offline sync fixtures verified legal deferral, retention across classification and sync, failed mobile replacement, independent retry and cache reuse. Hosted Actions remain unverified.
- Dry runs queued zero of the 15 new projects and 281 overall (261 missing, 20 v1), with zero legal refreshes required. All 20 original records remain unchanged. Their stored fields cannot establish v2 equivalence without the underlying DOM and CSS. No bulk run or screenshot recapture. Removing the 35 footer objects reproduced the Git catalogue data. The combined content and modification-time hash for all 1,456 WebPs stayed unchanged.

- Stage 21.2 compared 20 saved desktop/mobile pairs with rendered text and link geometry, destinations and CSS. Each field has 40 observations. These are calibration results on the same projects used to refine the rules.

| Footer field | First pass | Final |
|---|---:|---:|
| Composition | 35/40 | 40/40 |
| Logo position | 38/40 | 40/40 |
| Navigation | 40/40 | 40/40 |
| Legal layout | 40/40 | 40/40 |
| Legal alignment | 39/40 | 40/40 |
| Legal link count | 40/40 | 40/40 |
| Copyright placement | 40/40 | 40/40 |
| Copyright alignment | 40/40 | 40/40 |
| Contact | 40/40 | 40/40 |
| Social links | 40/40 | 40/40 |
| Store badge | 40/40 | 40/40 |
| CTA | 38/40 | 40/40 |
| Background | 40/40 | 40/40 |

- Mobile alignment changes in northgrove, digitalsector and ironmeadow no longer split stacks. Brightobject's mobile legal pair spans 78% and stays centered. Coregamehub's nested wrapper duplicated the logo and its empty navigation hrefs made CTA evidence ambiguous at both widths. These also affected mobile composition. All ten discrepancies were resolved. No unknown pilot values remain.
- Desktop had 7 single-row, 4 stacked, 5 multi-row and 4 multi-column footers. Mobile had 17 stacked, 2 multi-row and 1 multi-column (softmotionway). Midledger paints an image over a gradient. Five projects have transparent footer CSS over page paint. Neonjack links to the store through a text CTA. Only clarero supplied social links. Wrapped legal lists, right logos, absent or top/middle copyright and translucent backgrounds lack live pilot coverage.
- All 87 tests passed. After a test-only DOM typing fix, all five footer tests, type checking and the production build passed. The named repeat queued zero. Removing only the 20 new objects reproduced the prior catalogue data. All 1,456 WebP contents and modification times retained their combined hash. Rebuilt entries can lose pilot fields until retention is implemented.

- Stage 20.7 passed 82 tests, type checking and the production subpath build. Core, web, CLI and MCP returned identical ordered project names for stacked desktop (6), floating mobile (22), mobile blur plus fullscreen menu (14), combined navigation, CTA and logo (23), and scroll, blur, CTA and Privacy criteria (9). CLI and MCP ranking agreed with core on a two-viewport profile. Tested stale, missing and false evidence.
- Chromium checked chips, reset, selections across resizing and panel bounds at widths from 320 to 1440 px. Physical devices remain untested. Catalogue SHA-256 and the combined hash of all 1,456 WebP contents and timestamps stayed unchanged.

- Stage 20.6 found 14 field changes across 13 projects. Reversing those changes and version updates in memory reproduced the exact Stage 20.4 catalogue SHA-256. Desktop right CTAs rose from 21 to 31 (absent 275 to 265), blur from 33 to 35 (fastspotway and prismexa), and absent logos from 73 to 74 (oink-games removed the only right logo). Mobile left logos rose from 215 to 216, resolving the only unknown on matching-mystery-dragonland. All other distributions and measurements were unchanged.
- Alongside oink-games, nine additional right CTAs appeared. Existing desktop screenshots confirmed download or Get the Game controls on meshvector, vectorgrid, clearprotocol, calmprotocol, brightstack, brightcanvas, plaintrail, windtrail and quietstone.

- Stage 20.5 passed 81 tests, type checking and the production subpath build. New Chromium fixtures cover wide brand links, local store badges, inner blur, zero blur and preservation of outer scroll changes.

- Stage 20.5 verified matching-mystery-dragonland's left mobile logo, oink-games' right desktop download action and absent desktop logo, and desktop blur on fastspotway and prismexa. All other measurements in the 12-project sample matched v2, including prismexa's transparent-to-solid transition. Reverting only those five fields and the version changes in memory reproduced the prior catalogue hash. All 1,456 WebP contents and timestamps matched. The named repeat queued zero. The dry run queued 284 older records. Bulk remeasurement remains pending.

- Stage 20.4 counts in desktop/mobile order. Single-row 290/296, stacked 6/0. Horizontal 288/0, multi-row 4/0, collapsed 4/296. Alignment left 6/0, center 94/0, right 147/0, distributed 45/0, inapplicable 4/296. Logos left 216/215, center 6/1, right 1/0, absent 73/79, unknown 0/1. Right CTA 21/0, absent 275/296.
- Solid 194/191, gradient 10/10, translucent 33/34, image 45/42, transparent 14/19. Blur 33/32, floating 28/22. The same 11 projects changed from transparent to solid at both widths. Fixed 295/295, sticky 1/1. Independently confirmed line-puzzle uses sticky CSS and stayed at y=0 at scroll offsets 0, 120, 650 and 250 at both widths.
- Screenshot and DOM spot checks found the only unknown on matching-mystery-dragonland mobile (wide logo link). On desktop, oink-games counts a Google Play badge as a right logo. Fastspotway and prismexa omit blur on inner navigation surfaces. Recorded v2 labels remain unchanged.

- Stage 20.3 checked 12 new projects across 24 desktop/mobile views against stored screenshots, rendered geometry and CSS at the top and three scroll offsets. Version 2 fixed two desktop cases. Calmharbor paints its stacked rows separately, and STP-8293-fusionpowerway.com uses a small decorative SVG in Home. All 11 fields matched review after refinement. All 24 views were fixed with unchanged backgrounds and no blur. Non-fixed positioning remains unverified on live deployments.
- Remeasured the 18 pilot projects for v2. Only the version changed. Both named repeats queued zero, the catalogue dry run queued 266, and unrelated metadata and all 1,456 WebP contents and timestamps were unchanged. Seven focused tests, type checking and the production subpath build passed. Offline sync fixtures covered clean runners, invalidation, failed mobile refresh, retry and no-op repeats. Full backfill and hosted sync remain unverified.

- Stage 20.2 passed 77 tests, type checking and the production subpath build. A repeat queued zero. All other catalogue fields matched HEAD and all 1,456 WebP hashes and timestamps were unchanged.
- Compared 36 views against existing images and rendered DOM. Composition, logo position and navigation arrangement agreed in 36/36. Desktop had 17 horizontal menus and one collapsed (altaro). Silentshore stacked its logo above horizontal links. All mobile menus collapsed. Three desktop headers had right-side actions. Wideframe and claruno highlighted Contact after footer scrolling. The highlight followed other sections during inspection, resolving both apparent CTA discrepancies.
- All pilot headers were fixed. Three desktop and two mobile surfaces floated. Groweno used translucent blur. Bounce-mania changed from transparent to solid in both views. Same-category color changes and vertical and wrapped links were verified in fixtures. These are calibration results. Other positioning modes and less common CTA styles still need live validation.

- Stage 19.5 passed 74 tests, type checking and the production subpath build. Chromium verified switching, lazy loading, failed image handling and mixed HTML/PDF comparison. Checked widths from 320 to 1440 px with green-anchor, honey-adventure and digitalplainpro. Verified MCP local file URLs and remote subpaths with an HTTP fixture. MCP relies on metadata and does not fetch images.
- Catalogue and all 1,456 screenshot contents and timestamps remained unchanged.

- Stage 19.4 decoded all 272 WebPs at 1440 × 900, checked for blank images and matched each path, mode, revision and Privacy URL. Privacy images total 25,637,404 bytes. All 1,456 screenshots total 236,160,208 bytes. The 1,184 landing images and eight pilot captures matched the pre-backfill content and timestamp hashes.
- Visually reviewed six images per navigation group across the file-size range, including text, arrow and close controls. No obvious capture failures appeared. Stoneway has low text contrast. Visual review was sampled and covers the opening viewport only.

- Stage 19.3 passed 72 tests, type checking and the production subpath build. Offline fixtures covered same-run legal analysis and capture, PDF skips, deferred refresh, retained files on failure, independent retries, missing files and a no-op repeat.
- The Stage 19.3 dry run queued 264 HTML projects and preserved the catalogue and all 1,192 existing images. Backfill verification followed in Stage 19.4.

- Stage 19.2 passed 71 tests, type checking and the production subpath build. All eight WebPs decoded at 1440 × 900 and showed the expected header or return control on visual review. Brandriver retains low-contrast text. Content below the viewport is intentionally excluded. Honey-adventure's PDF was skipped.
- Repeats queued zero and preserved the catalogue and all 1,192 images. The 1,184 landing captures retained their original hashes and timestamps. Only the eight pilot records gained Privacy metadata relative to Stage 18. The new images total 759,664 bytes, down 92% from Stage 19.1. The sample mean of 94,958 bytes projects to 25.83 MB for 272 HTML projects.

- Stage 19.1 passed 71 tests, type checking and the production subpath build. Captured 16 views across full headers (green-anchor, brandriver, coregamehub, line-puzzle), text links (unitnode, eco-byte-io) and icons (digitalplainpro, brightcanvas). Skipped honey-adventure's PDF. Every image decoded and matched rendered width and height through the footer. Reviewed headers, center samples and footers. Brandriver has low-contrast text. Mobile used Chromium emulation.
- Only eight records gained capture metadata. All 1,184 existing WebPs retained contents and timestamps. A current repeat queued zero and preserved the catalogue and all 1,200 WebPs. The pilot used 9,484,160 bytes. Projecting the mean to 272 pairs gives 322 MB, or 112 MB using the median. Two long pages account for 79% of bytes. Digitalplainpro mobile reached 15,872 of WebP's 16,383 pixels.

- Stage 18.4 passed 69 tests, type checking and the production subpath build. All pages of web, CLI, MCP and core results agreed by full name and order for full (182), return-only (90), not-applicable (24), Privacy PDF with aggregate Mixed (1) or PDF (23), HTML return-only with fullscreen menu (38) and PDF with full header (0).
- Verified responsive controls at 1440, 1024, 701, 375 and 320px, including mobile chip removal and reset. Catalogue and 1,184 screenshot contents and modification times were unchanged. No new live legal inspection was performed.

- Stage 18.3 passed 67 tests, type checking and the production subpath build. All 296 records are current with 182 full, 90 return-only and 24 PDF Privacy pages. The initial unknown, jewel-blaze-kingdom, has seven bare fragments matching its landing header and section IDs. Retried only that record after adding the comparison. Link functionality remains unverified.
- The legal repeat queued zero. An isolated sync replay of the recorded 358-repository listing without inspection caches queued zero in every stage. Catalogue, sync state and 1,184 WebPs retained contents and timestamps. Existing metadata matched the pre-backfill snapshot. Hosted CI was not run.

- Stage 18.2 passed 64 tests, type checking and the production subpath build. Full headers matched green-anchor, coregamehub and line-puzzle. Text and icon returns matched unitnode, digitalplainpro and brightcanvas. PDF fragments matched prismexa (1/3) and honey-adventure (1/7, aggregate Mixed).
- Removing the eight additions reproduced the original catalogue. All 1,184 screenshot files retained contents and modification times. Static analysis cannot resolve script-only navigation. No automatic sync, filters or full backfill.

- Stage 17.3c passed 57 tests, type checking and the production subpath build. Across 296 projects the last three Stage 17.2 queries returned identical full-name sets in web, CLI, MCP and core (4 web pages and 8 MCP pages). The Features/About 3- or 4-column grid plus separate left/right split with 6–9 sections returned 16. Carousel and fullscreen menu with a three-column grid and exactly 7 sections returned 8. Carousel and fullscreen menu with separate grid and accordion layouts returned 45.
- Together with earlier checks, all ten Stage 17.2 queries agree across the four paths. Chromium verified single, multiple, duplicate and complex chips at 1440, 375 and 320px. At each phone width, 45 controls and options scrolled into reach above the fixed actions. Catalogue and sync-state SHA-256 hashes remained unchanged.

### Stage 17.3b verification

- Stage 17.3b passed 57 tests, type checking and the production build under `/landing-page-catalogue/`. Playwright Chromium checked 1440, 1024, 768, 375 and 320px. Seven controls fit one row at 1440px. The first card remained at 243px on both phone widths. Verified overflow, dropdown switching, scrolling, keyboard focus, chip removal, range errors, zero matches, reset, pagination, selection retention and resizing. Saved 27 screenshots outside the repository.
- All 19 result pages across nine production queries matched the shared engine in order. Three-column grids returned 112 projects, including 19 Features, 6 About, 24 Testimonials, 1 Gallery and 2 Hero matches. Two distinct grids including a three-column grid returned 82, then 63 with 6–9 sections and 32 with Carousel also required.
- Catalogue and sync-state hashes were unchanged. Grid column options reflect measured card grids in the loaded catalogue. Browser checks used simulated Chromium viewports.

### Stage 17.3a verification

- Stage 17.3a passed all 56 tests, type checking and the production build under `/landing-page-catalogue/`. Playwright Chromium verified 1440, 1024, 768, 375 and 320px with no horizontal page overflow. At 1440px all six toolbar controls aligned in one row. The first card started at 243px on both phone widths.
- Checked individual and combined filters against shared counts, chip removal, reset, sort, pagination, comparison, focus, keyboard dismissal, scroll locking and resizing with active filters. Saved 25 screenshots outside the repository. Verification used Chromium viewport sizes. Structural filters remain outside the web UI.

### Stage 17.2 verification

- Stage 17.2 passed 56 tests, type checking and the production build. Compared complete project names across core, CLI JSON and 37 MCP result pages for 10 queries on 296 projects. All six reference counts matched (112, 19, 6, 24, 1, 2). Two distinct grids including a three-column grid returned 82. A bounded Features/About grid plus split returned 16. Two combined carousel and fullscreen-menu queries returned 8 and 45.
- Verified the PowerShell example, invalid inputs and compatibility of both MCP component parameters. Catalogue and sync-state hashes were unchanged. Existing MCP sessions need a restart to load the new schema. The web interface remains unchanged.

### Stage 17.1 verification

- Stage 17.1 passed all 54 tests, type checking and the production build. A separate in-memory check matched exhaustive enumeration for all 65,536 four-constraint, four-section candidate patterns.
- Read-only checks across 296 current projects confirmed 112 three-column card grids by project. Requiring the purpose on the same grid yielded 19 Features, 6 About, 24 Testimonials, 1 Gallery and 2 Hero projects. Project sets agreed with a direct section scan. Catalogue and sync-state hashes were unchanged.
- Unconfirmed section labels, placement or column evidence cannot establish a known value.

### Stage 16 verification

- Stage 16 passed 47 tests, type checking and the production build. Offline fixtures covered revision and URL changes, legacy data, missing analysis, clean runners, capture and measurement retries, explicit CLI remeasurement and zero browser launches on a current repeat.
- Two live local syncs on 2026-12-18 each discovered 358 repositories (332 Pages, 26 without Pages), with 296 accepted, 25 rejected, 10 excluded and 1 needing review. Both exited 0 with no failures, retries, captures, analyses or menu measurements.
- Run 1 skipped 321 candidates and inspected only the newly Pages-enabled catalogue itself. It lacked landing-page evidence, so sync added a needs-review check to `sync-state.json` and updated three discovery files. Run 2 skipped all 322 candidates and preserved every monitored SHA-256 and modification time, including sync state and discovery files.
- Both runs preserved all 296 project records, the catalogue file and 1,184 WebPs. All views, structural analyses and applicable menus were current. Complete unversioned v1 measurements retained 232 null directions, 5 null header visibility values, 158 not-applicable backdrops and the unknown backdrop for logicvia.
- Hosted execution remains unverified. Without matching tree evidence or prior same-revision analysis, source facts remain unavailable. Deployment-only changes at the same URL and revision still need explicit refreshes.

### Stage 15 verification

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

## Template family hypotheses and proposed follow-up

The user's experience suggests 4–5 dominant template families may cover 80–90% of projects, with mobile menu type potentially the strongest indicator. Test both hypotheses without assuming a family count or forcing every project into a group.

Start offline with saved catalogue metadata. Assess visual structure and source architecture separately, then check where they agree.

- **Visual structure and behavior.** Compare menu type, desktop and mobile header composition, desktop container widths and horizontal page and section padding, ordered section layouts, carousel layout, controls and responsive behavior, FAQ layout, footer composition and Privacy Policy page structure, styling and navigation.
- **Source architecture.** Compare HTML partial organization, accordion implementations and recurring CSS and JavaScript patterns. Check whether similar layouts share reusable code.

Treat absent FAQ or Privacy Policy sections as optional and distinguish absence from unknown evidence. Inventory missing measurements before proposing extraction or backfill. Evaluate whether family evidence improves base project selection and retrieval of individual reusable sections against user-confirmed examples.

## Proposed next stage

Stage 31.3 (proposed) — Simplify advanced Carousel and Structure controls with progressive disclosure while preserving matching semantics.

Stage 30.3 (proposed) — Review duplicate IDs and unresolved asset links before extending the mapper.

Stage 22.7 (proposed) — Calibrate carousel preferences with additional design profiles and review unresolved interaction evidence.

Evaluate footer weights with independent design profiles and verify the Footer group on physical touch devices.

Evaluate header preferences with independent design profiles and check the Header group on physical touch devices.

Check Privacy preview controls on physical touch devices and in additional browsers.

Review legal search preferences with additional design profiles.

Check the structural controls on physical touch devices and in additional browsers.

Evaluate adaptive sampling for narrow exposed regions such as logicvia. Verify the documented MCP registrations in both clients and calibrate rankings with independently authored profiles. Hosted workflow execution remains unverified.

## Archived README reports

### Section source pilot and full index

The eight-project pilot mapped HTML and styles for all 55 rows, scripts for 15 and assets for 46. No ambiguous identities appeared in this sample.

The supplied full index covered 296 projects and 2,446 indexed rows including footers. Of these, 2,378 were confirmed, 55 partial and 13 ambiguous. The offline audit checked paths and line bounds at the indexed revisions. Those checks cannot establish complete dependency coverage.

### Ten-project pilot

The sample covers short and long sites, HTML, PDF and mixed documents, image-heavy games and a consulting site. Counts below were checked against rendered content blocks. The table reports desktop DOM hero layouts. All ten had fixed headers and successful open-menu captures.

| Repository | Sections | Detected hero | Additional signals |
| --- | ---: | --- | --- |
| green-anchor | 5 | full-width | carousel |
| unitnode | 6 | other | accordion |
| amberbridge | 5 | full-width | accordion |
| fieldvista | 6 | split | accordion, CTA |
| openmeadow | 9 | centered | carousel, accordion |
| ironmeadow | 6 | full-width | carousel |
| consultana | 13 | centered | CTA |
| honey-adventure | 10 | centered | accordion |
| bounce-mania | 6 | full-width | carousel |
| master-arc-force | 8 | full-width | accordion |

Section counts agreed on 10/10 sites. The detector labelled 43 of 74 content blocks and all ten footers. The other 31 blocks include custom gameplay and business categories. Fieldvista has a separate image beside text. Unitnode achieves a visual split with a right-aligned background. Amber Bridge uses one cover image, so its visual composition stays unknown. Four projects used initialized Swiper instances and six had FAQ controls that changed state when clicked.

Desktop review found 11 CTA placements. The original rules matched five. The revised rules matched three on Fieldvista and eight on Consultana, including the header store link, three plan buttons, a case-study link and a library link missed previously. The same two sites had CTAs in both runs. This small sample informed the rules and cannot establish catalogue-wide accuracy. Translated labels, late-rendered content, custom controls and artwork inside backgrounds remain limitations.


### Container geometry backfill

The eight Stage 28.1 pairs were promoted from the ignored pilot report without a browser visit. Stage 28.3 subsequently added only the nine missing static desktop tracks. The report is no longer required. Wideharborcrest Contact retains different title/body widths on desktop (1200/1440) and mobile (343/375), with null summary content.

The initial backfill reached 296 current projects after 288 new measurements and 10 successful retries in about 13 min 45 s. The final dry run queued zero. Of 5,484 regions, 5,358 have a single effective width. The remaining 124 sections have conflicting paths and two header observations have transforms. Fourteen mobile sections lack an unambiguous index. New visits captured 737 slide boxes across 167 static track observations. No layout classifications changed.

### Carousel queue estimate

This updates `public/data/catalogue.json` locally. The Stage 22.4 dry run queued 267 projects, including 165 with cached desktop carousel evidence. Allow roughly 8–15 minutes on the pilot machine. The estimate extrapolates from 46 seconds for 15 projects with 31 instances. Network latency, newly discovered mobile-only sections and autoplay timers affect the duration. Run the dry run again after indexing to see pending work.

### Privacy capture verification

Append `--dry-run` to count jobs without launching Chromium or writing files. Stage 19.4 verified 272 HTML captures, 24 skipped PDFs and zero pending captures.

### Expanded pilot results

Reviewed the saved 296-project menu contact sheet. Rechecked the original ten and added twenty across visual patterns. The following are the additional projects.

| Type | Additional projects |
| --- | --- |
| Dropdown | unitnode, goldenform, silentwindow, coregamehub, globity |
| Fullscreen | brandriver, growlix, maxtrix |
| Drawer | softmotionway, gamerloo, mentaium |
| Partial drawer | eco-byte-io, idleka, claruno, color-rush-mania, eventqela, master-arc-force |
| Popover | marketingze, eventtoxi |
| Modal | line-puzzle |

Manual review of saved views agreed with 20/20 additional and 30/30 combined type labels. These examples informed the rules, so this measures agreement on the pilot. It cannot estimate accuracy across the other 266 projects. Direction was measurable for 13 (11 right, 2 from below). Backdrop was confirmed for one, undetected for 23 and unknown for six. Paired closed/open review gave 24 visible headers, two hidden and four unresolved. Static screenshots cannot independently establish motion or layer structure. The pilot included no observed left or top origins.

### Full catalogue verification

All 296 current records have a known menu type. The snapshot contains 158 fullscreen menus, 121 dropdowns, 7 partial drawers, 5 drawers, 4 popovers and 1 modal. No classification required a retry.

| Measurement | Recorded values | Unknown |
| --- | --- | ---: |
| Opening origin | 59 right, 4 bottom, 1 top, 0 left | 232 |
| Separate backdrop | 1 present, 136 absent, 158 not applicable | 1 |
| Original header | 224 visible, 67 hidden | 5 |

### Backdrop pilot

The pilot reviewed paired saved screenshots and rendered DOM layers for 20 projects across all six types. All 16 sampled negative records remained absent. Four of these used blur on the menu itself (openmeadow, megacorezen, autospoton and match-xise). Only line-puzzle had a separate painted wrapper. Brightcanvas, growlix and clickorizon covered the viewport, making an outside backdrop inapplicable.

The other sampled negatives were goldenform, silentwindow, coregamehub, quietcrest, goldenframe, neonjack, windledger, softmotionway, fast-zoneer, mentaium, match-mania and marketingze.

### Final backdrop verification

All 296 projects have an explicit `backdropStatus`. The web, CLI and MCP filters agree on all four groups. Only `line-puzzle` has a separate painted backdrop. The 136 absent results include panels that blur their own backgrounds. All 158 fullscreen menus have no sampled outside region and are classified as not applicable.

The remaining project, `logicvia`, has a 375 x 739 dropdown at (8, 75) in a 390 x 844 viewport. Every sampled point falls inside the panel. Its status changed from a legacy negative to unknown because there is insufficient evidence to confirm absence. Unknown is a completed result. Check for a missing status field when selecting projects to retry.

Paired screenshot and rendered DOM checks covered 16 projects across all menu types and statuses. The verification established coverage and filter consistency. The small number of positive examples limits conclusions about accuracy on other sites.

## Stage 31.3 panel measurements

Chromium panel bounding heights in CSS pixels, measured with one expanded blank requirement, advanced options closed and no chips. Mobile uses the panel inside the existing full-screen dialog. Values exclude the trigger and fixed dialog actions.

| Viewport | Carousel before | After | Structure before | After |
| --- | ---: | ---: | ---: | ---: |
| 1440 x 900 | 656.5 | 384.5 | 272 | 250 |
| 390 x 844 | 1490.5 | 553.5 | 585 | 472 |

At 1440, 1280, 1024, 768, 390 and 320 px the production panels fit horizontally. Both advanced groups opened together exposed all 45 carousel selectors. Two populated rows collapsed without horizontal overflow. At 320 px the basic carousel fields stack and the panel still requires vertical scrolling.

## Stage 31.4 - Lightweight browsing data

Vite development and npm postbuild share validation, exclusion filtering and a compact projection. All 296 built records matched in order and content after omitting only containerAnalysis. The built full catalogue matched the canonical file byte for byte. Ordered results across all pages matched for two-column grids (83), carousel components (190), drawer menus (5) and HTML privacy pages (272).

| Local measurement | catalogue.json | browse.json |
| --- | ---: | ---: |
| Bytes | 17,941,503 | 1,908,810 |
| Estimated gzip bytes | 928,503 | 81,162 |
| Median JSON.parse | 87.5 ms | 13.0 ms |

Node 24.12.0, default gzipSync and 21 timed parses per string after three warmups. Timings exclude I/O and validation. Hosted compression and device timings can differ.

Chromium loaded only browse.json for catalogue data in development under /index-test/ and in production preview under /nested/site/ at 1440 and 390 px. The full endpoint remained separately accessible. Browser tests covered filtering, responsive controls, previews and comparisons.

Type checking and npm build passed. The full suite passed 139/140 including the exclusion fixture. The privacy test intentionally reloads, so its network assertion now checks distinct endpoints across requests. All five browsing tests passed on rerun.

## Stage 31.5 - Preview navigation and comparison

Type checking and all six browsing tests passed. A filtered A?Z fixture covered 26 matches, navigation in both directions across positions 24/25, first and last boundaries, keyboard focus, a missing mobile image, selection changes and the three-project limit. Preview and grid comparisons retained the chosen view. Privacy checks covered session reload, PDF, stale and failed captures. Network assertions covered on-demand image loading.

Chromium checks at 320, 375, 660, 768, 960, 1024 and 1440 px verified horizontal overflow for three columns on narrow layouts and side-by-side display on wide layouts. Scrolling to the last column updated the counter. Physical touch and other engines remain unverified. UI-only scope excluded the full suite and production build.

## Stage 31.6 - Project selection

Type checking and all seven Chromium browsing tests passed. Header navigation keeps focus on the chosen arrow or the available arrow at a boundary. Bottom pagination returns focus to the first preview. Tests covered filtered page counts, selection retention, long names, missing metadata, one page, no matches and an empty catalogue.

At 320 px all 296 cards across 13 pages fit within two metadata lines (39 px maximum). The page indicator matched the picker throughout. Complete scans supplied 285 exact carousel counts. First-card heights matched baseline at 320, 360, 390, 701, 768, 1024 and 1440 px. The first card still started at 173 px on 320 and 390 px screens and 140 px at 1024 and 1440 px. Full suite and build skipped for UI-only work.

## Stage 31.7 - Compact cards

Chromium measured all 296 cards across 13 pages at each width. Values are CSS pixels rounded to one decimal. Thumbnail sizes measure the rendered image, excluding the button border. The final column counts cards with two metadata lines before and after.

| Viewport | Columns | Thumbnail before | Thumbnail after | Card height before | Card height after | Two lines |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 320 | 1 | 277.6 x 173.5 | 295.6 x 184.7 | 319.2 | 288.7 | 296 to 0 |
| 390 | 1 | 342.7 x 214.2 | 360.7 x 225.4 | 359.9 | 329.4 | 296 to 0 |
| 640 | 2 | 268.6 x 167.9 | 286.6 x 179.1 | 313.6 or 340.6 | 283.1 or 305.6 | 296 to 4 |
| 768 | 2 | 328.1 x 205.1 | 346.1 x 216.3 | 350.8 | 320.3 | 296 to 0 |
| 1024 | 3 | 285.4 x 178.4 | 303.4 x 189.6 | 324.1 | 293.6 | 296 to 0 |
| 1280 | 3 | 364.8 x 228.0 | 382.8 x 239.2 | 373.7 | 343.2 | 296 to 0 |
| 1440 | 4 | 296.5 x 185.3 | 314.5 x 196.6 | 331.1 | 300.6 | 296 to 0 |

No card overflow. All images retained 8:5 proportions. At 280 px, checked after implementation only, 168 cards wrapped without overflow. Accordion labels matched all 172 positive component records and stayed absent on the 13 FAQ-only projects. Type checking and all eight browsing tests passed. Full suite and production build skipped for UI-only changes.

## Stage 32 - Cline and OpenRouter

Stage 32.1 found that Cline’s local stdio configuration fits the existing Node server. Absolute script paths allow startup from another workspace. All eight tools return structured content and equivalent JSON text. Full project analysis can consume substantial context, so the assessment recommended limits of one or two for shortlists.

The user reported these manual results from Cline with OpenRouter.

| Tool | Reported result |
| --- | --- |
| `search_projects` and `get_project` | Found and inspected digitalplain |
| `match_visual_family` | arczone scored 100 with 100% coverage |
| `match_sections` | bonusjet and clearpacket each scored 100 with 100% coverage. Results included HTML line ranges, styles, scripts and asset references. |

Nested criteria and retrieval from the private source index worked in the reported results. Exact execution logs, model-specific reliability, token consumption and discovery of all eight tools were not independently verified.

Stage 32.3 documented [Cline setup](../README.md#configure-cline-with-openrouter) and added the required `scripts/section-source-index.ts` module to the lightweight installation list. The mapping data remains optional. No server changes were justified. Verification was limited to `git diff --check` without repeating runtime tests.

### Stage 32.3 cycle close

Active development paused at Stage 32.3. The next 3–5 real landing-page projects will inform whether MCP token use or implementation ranking needs attention. No immediate Stage 33 work is scheduled.

Deferred proposals include duplicate IDs and unresolved assets (Stage 30.3), carousel calibration (Stage 22.7), header, footer and legal profile evaluation, and adaptive sampling for narrow exposed menu regions. See [earlier proposals](#proposed-next-stage).

Known limitations include conflicting section widths, transformed headers, ambiguous mobile section links and incomplete source mappings. Evidence for separate menu backdrops remains sparse. Similarity calibration and template-family hypotheses remain experimental. Physical touch, other browser engines, hosted workflows and client registrations still need independent verification.
