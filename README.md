# Landing Page Catalogue

Page Index is a static catalogue built with Vite and vanilla TypeScript. Search matches any part of a repository's full name, ignoring case and surrounding whitespace. The grid links to each repository and to its website when available.

## Browsing and comparison

The grid shows 24 projects per page, newest first. Sort by creation time or repository name in either direction. Unknown dates sort last. Combine search with creation year and legal format. The count covers all matches. Changing a control returns to page one. Reset filters restores the initial search, filters and sort.

On desktop, use the hero selector and the grouped controls beside search. **Components** requires every checked component (Carousel, Accordion or CTA buttons). Accordion uses the existing `accordion` evidence. A section labelled `faq` alone does not qualify. **Mobile menu** groups type, opening edge, backdrop and header visibility. Open **More filters** (General on mobile) for **Legal pages** and creation year. Legal format, Privacy Policy format and Privacy Policy navigation have separate removable chips. Use Enter or Space to open a group, Tab to move between controls and Space to toggle a checkbox. Escape returns focus to the group button. Clicking or moving focus outside closes the dropdown.

At 700px and below, **Filters** opens a full-screen dialog with collapsible General, Hero, Components, Carousel, Structure, Mobile menu, Header and Footer groups. Changes apply immediately. **Show N projects** returns to the grid. Closing with × or Escape also keeps changes. The reset and result buttons stay visible while the groups scroll.

Group buttons show active selection counts. Remove individual filters using the chips below the toolbar. **Clear all** and **Reset filters** restore the default search, filters and sorting while preserving comparison selections. Resizing preserves the current filters.

### Filter by page structure

Open **Structure** below the desktop toolbar or inside **Filters** on mobile. Choose a layout, grid column count, image placement or section purpose. Selections in one field are alternatives. All populated fields in a requirement must match the same section. **Add requirement** asks for another distinct section, in any order. Blank requirements have no effect.

For example, select **3** under Grid columns and **Features** under Section purpose. Add a requirement and select **Split text/image** and **Right** for an additional split section with its image on the right. Grid columns come from measured card grids and imply Card grid automatically. Clear columns before choosing other layouts, or clear non-grid layouts to enable columns. The interface offers known values only.

Min and Max are inclusive whole-page section counts, including the hero and excluding the footer. Leave either blank for an open bound. Negative, fractional or reversed ranges show an error and are ignored until corrected. Other filters stay active.

Each populated requirement and the range contribute one chip and one count. Chips summarize selections, such as **6–9 sections** or **Features · 3-column grid**. Alternatives use “or”. Repeated requirements have separate, individually removable chips and need distinct sections. Requirement numbers appear only in the expanded panel. **Clear structure** leaves search, other filters, sorting and comparisons intact. Escape closes an open checkbox list before closing the surrounding panel or dialog.

Open a thumbnail to inspect Desktop, Mobile, Mobile menu or Privacy Policy. Only the active view loads full screenshots. Full size opens the original WebP in a new tab. Close or press Escape to return to the same grid position.

**Privacy Policy** shows the first 1440 × 900 desktop viewport for a current HTML capture. Use the Privacy Policy link to read the complete document. PDF policies show a placeholder and a direct link, including any page fragment. Each comparison column uses its own document format. Unavailable images keep the document link when known. Switching views never embeds a live site or PDF.

Check Compare on two or three projects, even across pages or filters. The selection bar lets you remove individual projects or clear all. Comparison switches all columns together. Scroll horizontally on narrow screens. Missing captures have placeholders. Search and selection live in memory and reset on reload.

## Local setup

Use Node.js 24.12 or newer and npm. Run these commands from the project root and open the local URL printed by Vite.

```sh
npm ci
npm exec -- playwright install chromium --only-shell
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm test` | Run offline tests, including Chromium menu fixtures and catalogue browsing under a subpath |
| `npm run screenshots -- repo-name` | Capture or retry one project, or supply several names separated by spaces |
| `npm run screenshots -- --force repo-name` | Refresh all four views for one project |
| `npm run screenshots -- --privacy repo-name` | Capture the first 1440 × 900 desktop viewport of a named HTML Privacy Policy |
| `npm run screenshots -- --privacy --all` | Capture pending Privacy desktop views only. Append `--dry-run` for a read-only count |
| `npm run screenshots` | Process landing screenshots incrementally for all catalogue projects |
| `npm run sync` | Discover repositories and refresh landing screenshots, structural analysis, mobile menus, legal analysis and Privacy captures incrementally |
| `npm run menus -- repo-name` | Remeasure menus for 1–30 named projects, including current results |
| `npm run analyse -- repo-name another-name` | Analyse selected deployments with Chromium, skipping current records |
| `npm run containers -- --all --dry-run` | Count indexed projects needing container geometry. Omit `--dry-run` to refresh them |
| `npm run legal -- --all` | Process missing, outdated or failed legal analyses only. Substitute repository names for `--all` to limit the selection |
| `npm run catalogue -- search "split hero faq"` | Find projects matching every word |
| `npm run catalogue -- match design-profile.json --json` | Rank up to ten reusable projects against a design |
| `npm run catalogue -- inspect repo-name` | Inspect one record |
| `npm run catalogue -- compare repo-one repo-two` | Compare two or three records in the requested order |
| `npm run discover` | Read public repository metadata for the configured source account |
| `npm run discover -- --gh` | Refresh discovery with the GitHub CLI session |
| `npm run classify` | Inspect deployed projects and source trees, write the report and populate the catalogue |
| `npm run classify -- --pages-only` | Use public page HTML and any cached trees without GitHub API calls |
| `npm run catalogue -- add repo-name` | Include a discovered Pages project |
| `npm run catalogue -- remove repo-name` | Exclude a discovered project |
| `npm run build` | Create the production site in `dist/` |
| `npm run preview` | Serve the latest build locally |

## Read-only MCP server

The [official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) runs locally over stdio. The client launches Node. GitHub Pages serves static data only. No token, browser installation, web server or repository write access is needed.

### Install once

Use Node.js 24.12+ and npm. An existing development checkout with `npm ci` is ready. For a lightweight installation, copy `package.json`, `package-lock.json`, `core/`, `scripts/mcp.ts`, `scripts/similarity.ts` and `scripts/implementation-index.ts`, preserving the paths. Run `npm ci --omit=dev` there. Remote mode needs no `public/` files. Alternatively, once the server is present on the remote branch, use a sparse checkout from a parent directory.

```sh
git clone --filter=blob:none --no-checkout https://github.com/YevhenKharchenko/landing-page-catalogue.git
cd landing-page-catalogue
git sparse-checkout set --cone core scripts
git checkout
npm ci --omit=dev
```

Set `CATALOGUE_URL` to the final public HTTP(S) URL ending in `/data/catalogue.json`. The server loads and validates it once at startup, with a ten-second timeout and no redirects. Restart the server to refresh. Invalid or unavailable sources fail startup. Screenshot links are resolved relative to the site root above `data/`, preserving the Pages subpath. Images are never downloaded by the server.

Omit the variable for local mode. This reads `public/data/catalogue.json` relative to the installed script and returns `file:` links for successful captures. Those links require the local images and a client that can open local files. Availability comes from the snapshot, without checking each file.

### Configure Codex and Claude Code

Replace the sample absolute script path with the path on your machine, such as `C:/Projects/landing-page-catalogue/scripts/mcp.ts` on Windows. Use an absolute path to Node too if the client lacks Node on its PATH. Run the relevant registration command once. Launch the client from any other project and check `/mcp`. The server never reads the calling project's working directory.

[Codex MCP configuration](https://developers.openai.com/codex/mcp/) supports the CLI or a user-level entry in `~/.codex/config.toml`.

```sh
codex mcp add catalogue --env CATALOGUE_URL=https://yevhenkharchenko.github.io/landing-page-catalogue/data/catalogue.json -- node "/absolute/path/landing-page-catalogue/scripts/mcp.ts"
codex mcp list
```

Equivalent TOML for users configuring the CLI or IDE directly

```toml
[mcp_servers.catalogue]
command = "node"
args = ["/absolute/path/landing-page-catalogue/scripts/mcp.ts"]

[mcp_servers.catalogue.env]
CATALOGUE_URL = "https://yevhenkharchenko.github.io/landing-page-catalogue/data/catalogue.json"
```

For [Claude Code](https://code.claude.com/docs/en/mcp), use user scope for access across projects.

```sh
claude mcp add --env CATALOGUE_URL=https://yevhenkharchenko.github.io/landing-page-catalogue/data/catalogue.json --scope user --transport stdio catalogue -- node "/absolute/path/landing-page-catalogue/scripts/mcp.ts"
claude mcp get catalogue
```

Use direct Node invocation for clients. For manual stdio testing from the checkout, `npm run --silent mcp` suppresses the npm banner. The process waits for MCP messages on stdin. Stdout carries only protocol messages and startup errors go to stderr.

### Tools

| Tool | Example arguments | Result |
| --- | --- | --- |
| `search_projects` | `{"query":"card grid 3 columns","heroLayout":"split","limit":5}` | Total, offset and project summaries |
| `get_project` | `{"name":"fieldvista"}` | Index metadata and current analysis, or null analysis if unavailable |
| `compare_projects` | `{"names":["fieldvista","digitalharvest"]}` | CLI comparison fields for two or three distinct projects in order |
| `match_design` | `{"profile":{"schemaVersion":1,"sections":[{"layout":"card-grid","columns":3}]},"limit":5}` | Scores, coverage, matched and unknown field paths, and differences |
| `match_sections` | `{"criteria":{"purpose":"features","layout":"card-grid","columns":3}}` | Individual sections with scores, evidence and project links |
| `match_visual_family` | `{"profile":{"schemaVersion":1,"mobileMenuType":"fullscreen","desktopHeader":{"logoPosition":"left"},"mobileFooter":{"composition":"stacked"},"heroLayout":"split"},"limit":3}` | Visual similarity, coverage, evidence highlights and counts |
| `match_implementation` | `{"name":"digitalplain","limit":3}` | Source compatibility, coverage, component summaries and index scope |
| `get_screenshots` | `{"name":"fieldvista"}` | Available desktop, mobile, mobile-menu, thumbnail and Privacy Policy screenshot links |

All eight MCP tools include `screenshots.privacy` when the desktop Privacy capture has successful, current metadata. It resolves relative to the public directory as a local `file:` URL or a remote HTTP(S) URL under the catalogue subpath. The server reads metadata without fetching images. CLI JSON search, inspection and comparison retain the current relative capture record in `privacyScreenshots.desktop`. PDF, stale, pending, failed and missing captures are omitted. Use `privacyUrl` from search, inspection or comparison for the document itself.

Each result includes repository, deployed website and screenshot URLs for each returned project. Missing websites are null. Failed and unavailable shots are omitted. Names accept `owner/name` or an unambiguous short name. Search and `match_design` default to 10 results. The two experimental similarity tools default to 5. All accept limits of 1–10. Search accepts an empty object or any combination of `query` (CLI terms), `year` (four-digit string or `Unknown`), `legalFormat`, `heroLayout`, `mobileMenuType`, `mobileMenuDirection`, `mobileMenuBackdrop`, `mobileMenuHeaderVisible`, `component`, `sort` (`newest`, `oldest`, `az`, `za`) and a zero-based `offset`. Both design tools take the [v1 design profile](#design-profile-schema-v1) inline with at most 50 blocks. No tool accepts a local path or data source override. The server exposes no modification tools.

Similarity results summarize up to eight matches, five differences and five unknowns per candidate.

#### Match individual sections

Call `match_sections` with a nonempty `criteria` object and optional `limit` (1–10, default 5). Ranking uses the public catalogue alone. Each line below is a separate request.

```jsonl
{"criteria":{"purpose":"features","layout":"card-grid","columns":3}}
{"criteria":{"layout":"card-grid","columns":2,"desktop":{"carousel":{"state":"static"}},"mobile":{"carousel":{"state":"interactive"}}}}
{"criteria":{"layout":"split-text-image","imagePlacement":"right","desktop":{"width":1120}}}
{"criteria":{"mobile":{"leftGutter":25.5,"rightGutter":25.5,"height":413,"carousel":{"visibleSlides":1,"arrows":true,"pagination":"dots"}}},"limit":3}
```

Use any combination of `purpose`, desktop `layout`, `columns` and `imagePlacement` from the design section vocabulary. Omit unknown facts. Both `desktop` and `mobile` accept effective content `width`, `leftGutter`, `rightGutter`, section `height` (CSS pixels) and a `carousel` object using the existing carousel viewport fields. A section needs a unique viewport link for geometry or carousel evidence. Mobile links must agree with the desktop identity. If several carousel instances share a section, their attributes remain unknown.

Results in `sections` identify each row by `fullName` and zero-based `sectionIndex` in `analysis.sections`, with DOM `id` when linked. The indexed footer is eligible. Multiple rows may come from one site. Links point to the repository, deployment and available project screenshots. An optional local index adds [source references](#stage-302--private-source-references-in-match_sections) after ranking.

Each requested field has equal weight. `score` is the percentage of possible points earned. Exact matches earn one point. Geometry credit decreases linearly to zero at the larger of 32 px or 20% of requested width, 48 px or 30% of requested height, or 16 px or 50% of the requested gutter. Nonexact measurements appear in `differences` with their expected and actual values. `matches` and `unknown` list field paths. Missing values earn no points and reduce `coverage`, the percentage of fields with known evidence. Zero-credit rows are omitted. Ties favor more exact matches, then coverage, project name and section index.

#### Choose a base from screenshots

This workflow uses catalogue MCP with a stdio client such as Codex or Cline. It is an alternative to Figma MCP. Desktop and mobile landing screenshots are enough to start. Open-menu, component-state and Privacy screenshots improve the comparison.

1. Build one [v1 design profile](#design-profile-schema-v1) from visible structure. Record viewport widths, section gutters, menu bounds, header visibility, footer layout and Privacy navigation. Keep measurements outside the profile when the schema has no matching field. Omit uncertain behavior and formats.
2. Run `match_design` for ordered desktop blocks alongside `match_visual_family` for the menu, header and footer. Use the same profile and `limit: 5`. Compare ranks, coverage and differences. **Scores across retrieval modes are not directly comparable.**
3. Check the combined shortlist against the screenshots. Match sections individually, including desktop grids that become single-card mobile carousels. Verify widths, controls and wrapping in promising source files before choosing an indexed base.
4. Run `match_implementation` with the base's `name` and `limit: 5`. It excludes the seed. Check component evidence and estimate what must change. Shared menu scripts can coexist with incompatible carousels or footers.

**Ready-to-use agent prompt**

> Use only the attached screenshots as target design evidence. Skip Figma MCP and browser automation. Ignore names, domains, filenames and textual identity. Describe visible geometry, menu, header, footer, hero, ordered sections, responsive grids and carousels, and Privacy navigation. Flag unknowns. Run catalogue MCP match_design and match_visual_family with the same v1 profile and limit 5. Choose an indexed seed on structural evidence, then run match_implementation with its name and limit 5. Inspect source for at most five repositories total. Report each top five separately, the best base, two alternatives, reuse effort, component differences, unique discoveries and missing metadata. Separate visual fit from code compatibility. Never compare scores across modes. Keep the review read-only.

Only implementation matching requires a private [v1 fingerprint file](#experimental-offline-fingerprints). Generate it with development dependencies or copy an existing file to `discovery/component-fingerprints.json` beside the scripts directory. To use a separate snapshot, set `CATALOGUE_FINGERPRINTS` to its absolute path in the server environment. This applies even with `CATALOGUE_URL`. Each source query reads the file locally. Check `indexed` (current records including the source), `excluded` (unusable index entries) and `catalogueSize`. Missing or invalid files, stale sources and empty comparison pools produce tool errors. Refresh the index against matching revisions. Other tools remain usable.

Search also accepts [Privacy Policy filters](#legal-page-filters) and [section constraints and count bounds](#structural-search-in-cli-and-mcp). The optional `components` array requires every listed component. If both `component` and `components` are present, all requirements apply.

## Deterministic metadata and search

Search, inspect and compare read only `public/data/catalogue.json`. Use an unambiguous short name or `owner/name`. Add `--json` for an array of records (search and compare) or one record (inspect). Use npm's silent flag to suppress its command banner when piping to tools.

```sh
npm run --silent catalogue -- search "split hero carousel faq" --json
npm run --silent catalogue -- inspect unitnode --json
npm run --silent catalogue -- compare fieldvista openmeadow --json
```

CLI search matches all case-insensitive words across repository names, section labels, layout, detected components, technologies, partials and legal format. Punctuation separates words. An empty result is valid. Web search retains repository substring matching. Combine the hero layout and component selectors to narrow the grid. Unanalysed projects remain visible by default.

The optional `analysis` object is cached by extractor version, indexed tree revision and deployed URL. The read-only CLI returns `analysis: null` for missing or stale results. The grid also ignores stale data. Sync fills missing analyses even for unchanged accepted projects, refreshes stale analyses and retries `analysisPending` failures. Use `npm run analyse -- --all` for a desktop-only pass. Add `--force` to refresh selected records after deployment-only changes. Failed loads preserve earlier evidence and exit with code 2.

When the local inspection cache lacks a matching tree, desktop analysis retains structure and Vite evidence from the same source revision. It measures browser technologies afresh. Without either source of tree evidence, structure remains null and Vite cannot be confirmed. Analysis makes no additional GitHub requests.

- `sections` records visible top-level sections, section-like blocks and the site footer in order. IDs, class names, accessible labels and headings provide evidence. Unknown blocks retain their position. `sectionCount` excludes the footer, nested sections, dialogs and cookie banners. It is null when no blocks are recognised.
- Extractor v2 aligns `sectionLayouts` one-to-one with `sections`, including the footer. Each entry has a primary `layout` (carousel, accordion, card-grid, split-text-image, centered-text, full-width-image or unknown), `imagePlacement` and `columns`. Layout detection uses desktop geometry and controls independently of section names. Mixed sections favour interactive components, then grids, splits, centered text and full-width imagery. Variable-width grids can have null columns. Null placement means the main image position is uncertain or unavailable.
- `heroLayout` describes the desktop DOM at 1440 × 900 and drives the web filter. `heroBackground` flags a large image-bearing CSS backdrop. `heroVisualLayout` records only layouts supported by geometry, such as a narrow background painted beside text. The composition inside full-width artwork stays unknown. CLI search includes block layouts, placement and columns. A query like `split hero` requires a DOM split in the hero.
- `analysis.mobileMenu` is optional on existing records. See the [mobile menu classification](#mobile-menu-classification) for detection and query examples.
- `components` uses true for detected features and null for unconfirmed ones. Signals include slider initialization, accordion markup, fixed or sticky navigation and successful revision-matched mobile-menu captures. `ctaCount` counts visible desktop controls, including repeated placements. Detection combines English action wording with button, styling or app-store evidence. Null means none confirmed. The detector does not test conversion flows.
- `structure` contains index paths and the HTML partial count from revision-matched local inspection evidence, or null. `technologies` lists observed HTML, CSS, script, ES module and Swiper evidence. Fresh tree inspections also check for Vite configuration. Older caches may omit build tools. The separate `legalFormat` field remains authoritative.

For a single block, combine a layout phrase, placement, column count and optional section label. For example, `card grid 3 columns` and `three-column card grids` require one three-column grid. `features split text image right` requires the image on the right in the features split. Standalone carousel and accordion terms remain project-wide component searches. Use a profile for constraints across multiple blocks.

### Stage 28.3 — Desktop grids with mobile carousels

The structural, carousel and container extractors recheck desktop `analysis.sectionLayouts` after a successful refresh. A desktop `carousel` can become a `card-grid` when a single instance is static on desktop, interactive on mobile and linked to the same section in both views. The correction requires current records with no pending refresh, matching track and section identities, all slides measured and no partial desktop slides.

Columns come from the first measured row. Cards must have comparable widths (within 5%), align at their tops or vertical centers within 2 CSS pixels, and have consistent horizontal spacing without significant overlap. Later rows must line up. A shorter final row may be left-aligned, centered or right-aligned. Stacked, staggered or conflicting arrangements keep their existing classification.

Digitalplain Features has four desktop cards arranged in two rows of two. Its mobile carousel remains interactive. The following query combines the desktop section filter and a project-level carousel requirement. These filters are evaluated independently.

```sh
npm run catalogue -- search --section "purposes=features gridColumns=2" --carousel "role=features desktop.state=static mobile.state=interactive"
```

Web and CLI structural filters and MCP `search_projects` and `match_design` use the corrected rows. Carousel instance data, component flags and matching weights are unchanged. The initial correction updated 157 sections in 102 projects and left 17 candidates unchanged.

### Legal page filters

| CLI search flag | MCP search or design profile key | Values |
| --- | --- | --- |
| `--legal-format` | `legalFormat` | `HTML`, `PDF`, `Mixed`, `Unknown` |
| `--privacy-format` | `privacyFormat` | `HTML`, `PDF`, `Unknown` |
| `--privacy-navigation` | `privacyNavigation` | `full`, `return-only`, `not-applicable`, `unknown` |

All selected filters must match. The aggregate format combines source and deployment evidence. Privacy filters read only current legal analysis. Missing or stale evidence matches the corresponding unknown filter. PDF Privacy pages use `not-applicable`. For example, `honey-adventure` has aggregate `Mixed` and Privacy `PDF`.

```sh
npm run --silent catalogue -- search --privacy-format HTML --privacy-navigation return-only --mobile-menu-type fullscreen --json
npm run --silent catalogue -- search --legal-format Mixed --privacy-format PDF --json
npm run --silent catalogue -- compare honey-adventure unitnode --json
```

Pass the camelCase keys directly to MCP `search_projects`. CLI search, inspect and compare and their MCP equivalents expose current `legalAnalysis`, `privacyFormat`, `privacyNavigation`, `privacyUrl`, `termsFormat` and `termsUrl`, including PDF fragments. Stale results return null for these fields. Older CLI records without legal analysis omit them. Terms navigation is never inferred. Restart running MCP servers to load new code and schemas.

### Structural search in CLI and MCP

Use one quoted `--section` argument per required section. Separate attributes with spaces and alternatives with commas. Repeat the flag to require another distinct section. PowerShell examples use `npm.cmd` and single quotes to keep each argument intact.

```powershell
npm.cmd run --silent catalogue -- search --section 'purposes=features gridColumns=3' --json
npm.cmd run --silent catalogue -- search --section 'purposes=features,about gridColumns=3,4' --section 'layouts=split-text-image imagePlacements=left,right' --min-sections 6 --max-sections 9 --json
npm.cmd run --silent catalogue -- search carousel --mobile-menu-type fullscreen --section 'gridColumns=3' --min-sections 7 --max-sections 7 --json
```

The second query requires a three- or four-column grid in Features or About, plus a separate split section with an image on either side. The last query combines project-wide metadata text and menu filters with a grid and exactly seven non-footer sections. Text terms do not bind to a particular structured constraint. Put attributes that must occur together in one `--section`.

For MCP `search_projects`, pass `sectionConstraints` as an array of objects. This example adds two required components to the second CLI query.

```json
{
  "sectionConstraints": [
    { "purposes": ["features", "about"], "gridColumns": [3, 4] },
    { "layouts": ["split-text-image"], "imagePlacements": ["left", "right"] }
  ],
  "minSectionCount": 6,
  "maxSectionCount": 9,
  "components": ["carousel", "accordion"],
  "limit": 10,
  "offset": 0
}
```

| Section attribute | Accepted values |
| --- | --- |
| `layouts` | `card-grid`, `split-text-image`, `centered-text`, `full-width-image`, `carousel`, `accordion`, `unknown` |
| `gridColumns` | Positive integers. Only card grids qualify. If specifying layouts, include `card-grid`. |
| `imagePlacements` | `left`, `right`, `above`, `below`, `alternating`, `both-sides`, `background`, `full-width` |
| `purposes` | `hero`, `about`, `features`, `gallery`, `faq`, `testimonials`, `contact`, `unknown` |

Use nonempty arrays of distinct values in MCP and at least one attribute per constraint. Repeating a whole constraint is valid. Both interfaces include heroes, exclude footers and allow sections in any order. Unknown labels match only explicit `unknown` selections or unrestricted attributes. Missing or stale analysis cannot establish a match.

`--min-sections` / `minSectionCount` and `--max-sections` / `maxSectionCount` are optional inclusive nonnegative integers. The minimum cannot exceed the maximum. MCP `components` accepts `carousel`, `accordion`, `burger menu`, `sticky header` and `cta`. To collect all MCP results, keep the filters fixed and advance `offset` by the number of returned projects until it reaches `total`.

### Structural filters in TypeScript

`filterProjects` and `browse` in [core/browse.ts](core/browse.ts) accept `StructuralFilters` alongside existing options. This example finds projects with 5–9 sections, a three- or four-column Features grid and a separate split section with an image on the right.

```ts
import { filterProjects, type StructuralFilters } from './core/browse.ts'

const filters: StructuralFilters = {
  minSectionCount: 5,
  maxSectionCount: 9,
  sectionConstraints: [
    { purposes: ['features'], gridColumns: [3, 4] },
    { layouts: ['split-text-image'], imagePlacements: ['right'] },
  ],
}
const matches = filterProjects(catalogue.projects, filters)
```

Each `SectionConstraint` accepts arrays of `layouts`, `purposes`, `gridColumns` and `imagePlacements`. Any selected value within an array can match. All populated attributes must match the same section. Each nonempty constraint needs a distinct section, in any order. Repeating a constraint requires another matching section. Empty arrays and blank constraints have no effect.

Heroes qualify and footers are excluded. Grid columns require a card grid even when no layout is selected. The optional count bounds are inclusive and apply to the project's full non-footer count. Explicit filters require current analysis and positive evidence for the requested values. A missing or unknown attribute cannot confirm a known value.

CLI and MCP validate constraints before calling the shared filters. Web controls, text search and ordered design-profile ranking retain their existing behavior.

### Experimental offline fingerprints

Run from the catalogue root after npm ci with Git and existing local checkouts. Supply a quoted semicolon-separated list of parent directories, then 1–30 catalogue names. The first matching repository directory wins.

```powershell
npm.cmd run fingerprints -- "D:/Projects;C:/Projects" digitalplain digitalplainpro brightkernel
```

The script reads Git blobs at each indexed revision without checkout or network access. It replaces only the ignored `discovery/component-fingerprints.json` with the selected projects. Schema v1 sorts projects by full name and omits timing and absolute paths. A missing repository or revision gives project state `unknown`. An unreadable revision gives `failed`. Both set a nonzero exit code. Inspect component states separately.

- `visual` copies current paired headers, mobile menu, footers and supporting layout, Privacy and carousel evidence. Null means unavailable.
- `implementation` groups files by component, with paths relative to src. Header and menu share header.js. Privacy records ordered page imports and the header choice. PDF means the HTML implementation is absent. Swiper instances use script path and call index, declarations, script-level control hints and a visual ID for unique selector matches.
- `raw` is SHA-256 of committed bytes. `normalized` hashes JS syntax with local and selector aliases or HTML element structure with repeated sibling subtrees collapsed. Link roles and ordered imports remain separate. Component SCSS rules retain selector and media context, positioning, spacing and behavior. Shared resets, mixins and base files are excluded.

Component states distinguish present, partial (some evidence missing), absent (no corresponding component indicated), unknown and failed. Only conventional src partials, component SCSS and JS filenames are supported. Missing FAQ evidence can be misleading for inline implementations. CSS rules are source hints, JS aliases are scope-insensitive and HTML ignores copy. Identical fingerprints do not establish functional or visual equivalence. The experimental source CLI and MCP tool read this file. Sync and the web catalogue do not use it.

### Stage 30.1 — Offline section source maps

From the catalogue root, install the project dependencies and make Git available on PATH. Pass a quoted list of checkout parent directories followed by catalogue names or owner/name pairs. The first matching checkout wins. The pilot command in PowerShell is

```powershell
npm.cmd run section-sources -- "D:/Projects;C:/Projects" digitalsector schemenode lowtrail digitalplain digitalplainpro green-anchor greenanchor wideharborcrest
```

Named runs replace `discovery/section-sources.json`. For subsequent catalogue-wide indexing, run the following separately. It selects indexed projects and writes `discovery/section-sources-all.json`, leaving the pilot report intact.

```powershell
npm.cmd run section-sources -- "D:/Projects;C:/Projects" --all
```

Both outputs are Git-ignored. The command uses local Git trees and blobs at the catalogue revision with lazy fetching disabled. It never checks out files or executes site code. A missing checkout, unreadable revision or stale structural analysis produces a failed project. Partial runs list failed names in `failed` and exit 2. If no project succeeds the previous report stays in place.

**Schema v1.** Look up a record by `projects[].fullName`, `revision` and zero-based `sections[].sectionIndex` in the indexed structure, including the footer. Check the deployment `url` before reuse. Section `id` and `purpose` describe the indexed identity. Repeated purposes are allowed. Project and section issues record gaps. The report stores references and evidence only.

- `html` holds repository-relative file paths and one-based inclusive line ranges for inline sections or loaded partials. Multiple sections can point to different ranges in the same file.
- `styles` records matching class or ID selectors in reachable CSS and SCSS, including shared rules and the pilot's Vite global Sass imports. A selector indicates a source relationship, without proving that a rule wins the cascade.
- `scripts` records imported modules with matching literal DOM lookups or a uniquely linked Swiper initializer. `carouselIds` refer to current carousel instances. `accordionClick` indicates a matching selector and click listener in a module for an indexed accordion.
- `assets` lists verified paths from markup and scoped CSS URLs. Sprite fragments share one file. Remote URLs are excluded. An empty array means no supported direct link was found.

An unambiguous ID with supporting evidence and no detected gaps is `confirmed`. A weaker class or carousel link, missing expected evidence or unresolved imports can yield `partial`. Conflicting identities are `ambiguous` with candidate locations only. No identified root gives `unknown`. Confirmation does not guarantee exhaustive dependencies. Dynamic imports, computed selectors, generated markup, complex Sass, unconventional entry points and assets outside the scanned tree can escape detection.

The eight-project pilot mapped HTML and styles for all 55 rows, scripts for 15 and assets for 46. No ambiguous identities appeared in this sample.

### Stage 30.2 — Private source references in match_sections

The MCP server reads `discovery/section-sources-all.json` relative to the installation on each section query. To use a different v1 file, set an absolute path in the server environment. For example, in PowerShell run

```powershell
$env:CATALOGUE_SECTION_SOURCES = 'D:\Indexes\section-sources-all.json'
npm.cmd run --silent mcp
```

This local file is optional even with `CATALOGUE_URL`. Only configure it for clients allowed to see repository-relative paths. It stays outside the public site. The server never opens referenced files or returns source text. Missing, unreadable or malformed indexes leave ordinary results intact. Revision, deployment URL, section index, purpose and DOM identity must agree before attaching a mapping. No source evidence changes the score, coverage or order.

For `confirmed` and `partial` mappings, `source` includes `state`, HTML paths with inclusive line ranges, stylesheet and script paths, up to three asset paths and the total `assetCount`. Partial mappings can omit dependencies. For `ambiguous` or `unknown`, only the state is returned. When no current mapping is available, `source` is omitted. Example for Digitalplain Features

```json
{"state":"confirmed","html":[{"path":"src/partials/features.html","line":1,"endLine":85}],"styles":["src/scss/components/features.scss","src/scss/common/_base.scss"],"scripts":["src/js/features.js"],"assets":["src/img/sprite.svg"],"assetCount":1}
```

The supplied full index covered 296 projects and 2,446 indexed rows including footers. Of these, 2,378 were confirmed, 55 partial and 13 ambiguous. The offline audit checked paths and line bounds at the indexed revisions. Those checks cannot establish complete dependency coverage.

### Experimental offline similarity

Run either command from the project root for ten explained JSON results.

```sh
node scripts/similarity-cli.ts design design-profile.json
node scripts/similarity-cli.ts source digitalplain
```

Design mode accepts the same v1 profile as the existing matcher. It reuses the catalogue's ordered alignment and visual facts. No fingerprint file is required. Relative budgets in scripts/similarity.ts are 24 for menu, 22 each for header and footer, 16 for sections, 6 each for hero, carousel and other features, and 4 for legal evidence. Sparse primary groups receive less weight. An aligned static carousel showing all slides without clipping earns half grid-layout credit, with no inferred column count.

Source mode compares current local v1 fingerprint records from discovery, excluding the source. Each requested component has equal weight. File signals include exact bytes (1), normalized structure (2), stylesheet rule overlap (2), imports (2) and link roles (1) where available. Swiper options weigh 2. Instances pair greedily without reuse in source order. The two modes never combine scores or enforce family membership.

Only requested evidence contributes. Scores are earned percentages of requested weight. Missing candidate evidence earns no credit and lowers coverage. Confirmed absence is a known mismatch. Partial records contribute available fields. No comparable evidence means no rank. Source comparisons are directional and indicate reuse leads, not drop-in compatibility.

### Matching a design

Run the checked-in [fieldvista example](design-profile.json) from the repository root. Remove `sourceProject` when starting a new design. Use the second command for pure JSON on stdout.

```sh
npm run catalogue -- match design-profile.json --json
npm run --silent catalogue -- match design-profile.json --json
```

The CLI reads local files only. In TypeScript, pass the JSON value through `parseProfile` from `core/profile.ts`, then call `rankProjects(projects, profile)` from `core/match.ts`.

#### Design profile schema v1

Use a JSON object with the following exact keys and case-sensitive values. Only `schemaVersion` is mandatory, plus at least one known design characteristic. Omit uncertain fields or use null for scalar design attributes. Unknown keys and duplicate components are rejected.

| Field | Value |
| --- | --- |
| `schemaVersion` | Number `1` |
| `sourceProject` | Optional `owner/name` to exclude, case-insensitive |
| `mobileMenuType` | `fullscreen`, `drawer`, `partial-drawer`, `dropdown`, `popover`, `modal`, `unknown` |
| `mobileMenuDirection` | Opening origin, one of `left`, `right`, `top`, `bottom` |
| `mobileMenuBackdrop` | `present`, `absent`, `not-applicable` or `unknown`. Booleans remain aliases for present and absent. |
| `mobileMenuHeaderVisible` | Boolean for the original header remaining visible |
| `desktopHeader`, `mobileHeader` | Optional [header criteria](#header-filters-and-design-preferences) for each viewport |
| `desktopFooter`, `mobileFooter` | Optional [footer criteria](#footer-filters-and-design-preferences) for each viewport |
| `heroLayout` | `centered`, `split`, `full-width`, `other`, `unknown` |
| `sections` | Array of objects in desktop reading order, including repeated blocks |
| `sections[].purpose` | `hero`, `about`, `features`, `gallery`, `faq`, `testimonials`, `contact`, `footer`, `unknown` |
| `sections[].layout` | `split-text-image`, `card-grid`, `centered-text`, `full-width-image`, `carousel`, `accordion`, `unknown` |
| `sections[].columns` | Positive integer counting simultaneous desktop columns |
| `sections[].imagePlacement` | `left`, `right`, `above`, `below`, `alternating`, `both-sides`, `background`, `full-width` |
| `components` | Array of requested features from `carousel`, `accordion`, `burger menu`, `sticky header`, `cta` |
| `legalFormat` | `HTML`, `PDF`, `Mixed`, `Unknown` |
| `privacyFormat` | `HTML`, `PDF`, `Unknown` |
| `privacyNavigation` | `full`, `return-only`, `not-applicable`, `unknown` |

When reading a Figma frame or screenshot, use the desktop view closest to 1440 px wide. Record one block per top-level section, grouping repeated cards together. Mark the hero with `purpose: "hero"` if describing its block details. Use the expected desktop DOM arrangement for `heroLayout`. If artwork alone suggests a split, leave that field out. Include interactions or legal formats only when supported by evidence or requested by the brief. A static image rarely establishes sticky behaviour or document format.

#### Reading results

Each known legal preference weighs 2. When the aggregate and Privacy formats repeat the same preference, only the Privacy format scores. A distinct aggregate preference such as `Mixed` scores separately. Requesting PDF Privacy and `not-applicable` navigation earns one format score. HTML format and full or return-only navigation are separate preferences. Profiles without Privacy preferences retain their original scoring.

The JSON array contains project names, repository and deployment URLs, `score`, `coverage`, `matches`, `differences` and `unknown`. Each observation gives the requested field, expected and actual values, weight and, for aligned blocks, a zero-based `candidateSection` index into the inspected project. Profile indices are also zero-based.

The engine maximizes weighted agreement over distinct candidate blocks in order. It can skip extra blocks for free. A requested block that cannot be paired in the best sequence appears as `unaligned` and earns zero. Only explicit footer requests can use the footer. Unknown profile attributes and entirely unknown rows contribute no weight. Hero layout weighs 8, each block layout 6, menu type and components 5 apiece, each other menu field 2, columns and placement 3 each, legal format 2 and purpose 1. Names and page copy do not contribute.

Scores are percentages of requested weight. Confirmed matches earn full credit, conflicts earn zero and unconfirmed metadata earns 35% as a heuristic. Coverage reports the percentage outside the unknown group. Projects with zero coverage are omitted. Ties favour coverage then repository name. The first ten results may include weak matches. Check the evidence before selecting a base. Scores measure requested structure and detected functionality, with no assessment of source quality, visual styling or the cost of removing extra sections.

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

## Header filters and design preferences

Open **Header** to filter the landing page at desktop and mobile widths. Each selection has a removable chip labeled with its viewport. The **Mobile menu** group describes the opened menu. Combine both groups to select a closed header layout and a menu interaction independently.

CLI search accepts one quoted list per viewport. Every supplied criterion must match.

```powershell
npm.cmd run --silent catalogue -- search --desktop-header "composition=stacked" --json
npm.cmd run --silent catalogue -- search --desktop-header "navigation=horizontal navigationAlignment=center cta=true" --mobile-header "logoPosition=left navigation=collapsed" --json
npm.cmd run --silent catalogue -- search --mobile-header "backdropBlur=true" --mobile-menu-type fullscreen --json
```

MCP `search_projects` accepts the same fields as objects. CLI JSON and MCP search, inspection and comparison include current `headerAnalysis` when available. Restart existing MCP sessions to load the new schema.

```json
{
  "desktopHeader": { "background": "transparent", "backgroundChanged": true, "backdropBlur": false },
  "mobileHeader": { "cta": false },
  "privacyFormat": "HTML"
}
```

| Criterion | Values |
|---|---|
| `composition` | `single-row`, `stacked` |
| `logoPosition` | `left`, `center`, `right`, `none` |
| `navigation` | `horizontal`, `vertical`, `multi-row`, `collapsed`, `none` |
| `navigationAlignment` | `left`, `center`, `right`, `distributed` |
| `background` | `solid`, `transparent`, `translucent`, `image`, `gradient` |
| `cta`, `backdropBlur`, `floating`, `backgroundChanged` | `true` or `false` for a visible action, backdrop blur, inset surface or scroll change |

Categorical fields also accept `unknown` for explicitly unresolved measurements. Missing or stale records satisfy no explicit header filter. A null measurement never satisfies `false`. Collapsed or absent navigation has no applicable alignment. Positioning remains inspection metadata.

For CLI design profiles and MCP `match_design`, add either or both header objects to the v1 profile. Omit unspecified preferences. Each known header preference weighs up to 2 points, with a combined maximum of 4 split equally across both viewports' requested fields. Unknown preferences contribute no weight. Missing evidence uses the standard 35% credit and reduces coverage. Existing profiles keep their scores.

## Footer filters and design preferences

Open **Footer** in the toolbar or mobile Filters dialog. Desktop and mobile criteria are independent and all selected conditions must match. Remove a viewport-specific chip to clear one condition or use Clear all. Expand **Footer details** in a landing preview or comparison column to inspect both widths. Legal layout describes links in the footer. Use **Legal pages** for document formats and Privacy navigation.

CLI search accepts one quoted list of space-separated conditions per width.

```powershell
npm.cmd run --silent catalogue -- search --desktop-footer "composition=multi-column" --json
npm.cmd run --silent catalogue -- search --mobile-footer "legalLayout=wrapped" --json
npm.cmd run --silent catalogue -- search --desktop-footer "legalLinkCount=4 hasCTA=false" --mobile-footer "logoPosition=center" --json
```

Use these same criteria as objects in MCP `search_projects` or as optional preferences in a v1 CLI or MCP design profile. For example, remove `schemaVersion` from this profile to use it as an exact search.

```json
{
  "schemaVersion": 1,
  "desktopFooter": { "hasContact": true, "navigation": "vertical" },
  "mobileFooter": { "legalLayout": "vertical", "legalLinkCount": 3, "hasStoreBadge": false }
}
```

| Criterion | Selectable values |
|---|---|
| `composition` | `stacked`, `multi-row`, `multi-column`, plus `single-row` on desktop |
| `logoPosition` | `left`, `center`, `none` |
| `navigation` | `horizontal`, `vertical`, `wrapped`, `none` |
| `legalLayout` | `horizontal`, `vertical`, plus `wrapped` on mobile |
| `legalAlignment` | `left`, `center`, `right`, `distributed` |
| `legalLinkCount` | 2, 3 or 4 as a number |
| `copyrightPlacement` | `inline`, `top`, `middle`, `bottom` |
| `copyrightAlignment` | `left`, `center`, `right` |
| `hasContact`, `hasSocialLinks`, `hasStoreBadge`, `hasCTA` | `true` or `false` |
| `background` | `solid`, `transparent`, `translucent`, `gradient`, `image` |

Options without catalogue examples are deferred. The web form also hides choices absent from its loaded snapshot. CLI JSON and MCP search, inspection and comparison expose current `footerAnalysis`, including compatible v2 records. Restart existing MCP sessions to reload the schema. Missing, stale and null evidence cannot satisfy explicit criteria, including `false` and `none`.

Design matching shares up to four points across both footer widths. Each requested feature group receives an equal share capped at two points, split equally across its requested fields and widths. Legal layout, alignment and count form one group. Copyright placement and alignment form another. CTA and store badge share a third. Each remaining attribute forms its own group. Missing evidence receives 35% credit and reduces coverage. Omit unspecified preferences. Profiles without footer criteria retain their previous weights and scores.

## Carousel filters and design preferences

Open **Carousel** to select an exact project count or describe an instance. Start with role, content and the desktop and mobile layouts. Expand **Advanced controls and behavior** for each width to refine navigation, pagination and gestures. The choices come from current measurements for that width. Blank rows have no effect. Remove a requirement with its chip or reset the form. Expand **Carousels** in a landing preview or comparison to read each instance's paired measurements.

Every condition in one requirement must hold on the same instance, including both widths. **Add carousel requirement** requires another distinct instance. Order is irrelevant. For example, the following query needs a carousel hidden on desktop with mobile dots and a separate pricing carousel.

```powershell
npm.cmd run --silent catalogue -- search --carousel "desktop.state=hidden mobile.pagination=dots" --carousel "role=pricing" --json
npm.cmd run --silent catalogue -- search --carousel-count 0 --json
```

Use the same field names in shared `filterProjects` options and MCP `search_projects`. This example also requires exactly two instances.

```json
{
  "carouselCount": 2,
  "carousels": [
    { "desktop": { "state": "hidden" }, "mobile": { "pagination": "dots" } },
    { "role": "pricing" }
  ]
}
```

| Scope | Criteria |
| --- | --- |
| Project | `carouselCount` is an exact nonnegative integer. Use `--carousel-count` in the CLI |
| Instance | `role` is a section hint such as `gallery` or `testimonials`. `content` accepts `images`, `text` or `mixed` |
| Desktop or mobile | `state` (interactive, static, hidden), `visibleSlides` (fully visible count), `partialSlides` (none, left, right, both), `centered` |
| Arrows | `arrows`, `functional`, `arrowPosition` (above, middle, below), `arrangement` (grouped-center, grouped-right, opposite-sides), `surroundPagination` |
| Pagination | `pagination` (none, dots, bars, custom), `position` (below), `alignment` (center, distributed), `indicatorCount`, `activeStyle` (one observed effect among color, scale, size, opacity, custom), `represents` (slide, group, progress), `windowed`, `clickable` |
| Observed behavior | `loop`, `autoplay`, `swipe`, `drag` |

Use boolean values for flags. CLI paths are case-sensitive and space-separated within each repeated `--carousel` argument. Controls and behavior belong inside `desktop` or `mobile`. The raw `carouselAnalysis` in CLI JSON and MCP inspection and comparison retains nested controls and separate source declarations.

Missing, pending, stale, failed or inconclusive evidence cannot satisfy a filter, including a negative condition. A partial record can prove a matching instance. Only complete analyses establish exact counts, including zero. Static and hidden layouts do not imply disabled gestures. **Components → Carousel**, free-text search and the legacy MCP component filters still use independent desktop evidence.

For CLI `match` and MCP `match_design`, add `"schemaVersion": 1` to the example or include either optional field in an existing profile. Each distinct requirement contributes one combined preference. The count and requirements share at most four points, at most two per item, with a combined cap of two extra points when the profile also requests the legacy carousel component. Unknown evidence uses the existing coverage and scoring rules. Profiles omitting both fields retain their previous ranking.

## Stage 22.1 — Carousel source analysis

After `npm ci`, supply 1–14 catalogue names or owner/name identifiers. The command prints a JSON array of `{ fullName, carouselAnalysis }` and leaves the public catalogue unchanged. No token or browser is needed. For example, run the 14-project source pilot with

```powershell
npm run --silent carousels -- green-anchor smoothcorner logicvia neonjack runes-master line-puzzle joy-royal-mania agency-locu cloudhubon webspotix outerprotocolway brightorbit megacorezen crystal-quest
```

The runner reads deployed HTML, inline JavaScript and directly linked scripts within the deployment directory. It rejects redirects and skips external scripts. It does not execute site code, follow module imports or load stylesheets. The extractor uses parse5 and Vite's JavaScript parser. No sync, filters, screenshots or runtime measurements are involved.

### Reading carouselAnalysis v1

- `version`, `revision` and `url` identify the extractor and indexed project snapshot. The revision is the catalogue's tree SHA. Deployment contents can drift independently. `currentCarouselAnalysis` requires matching version, revision and URL and ignores failed reports.
- `status` describes source coverage. `complete` means the supported scan finished without diagnostics. `partial` retains matches alongside `issues`, including unmatched selectors or skipped scripts. `failed` means the landing page was unavailable and sets exit code 2. An empty result only describes matches within this scan. Missing analysis, empty candidate arrays and nulls cannot establish runtime absence.
- Each entry in `carousels` belongs to one matching container. Its project-local `id` is a structural CSS path based on the unmodified HTML, including hidden siblings. It is shared by both viewport slots even for repeated selectors. Recompute after markup changes. `sectionIndex` is zero-based in source section order and can differ from visible desktop order. `selector` records the initializer target.
- `library`, `slideCount`, `role` and `content` describe source evidence. Count direct slide children excluding marked duplicates. Roles use container and section names and headings. Content hints use image tags and text. Background artwork, generated slides and semantic purpose can remain unresolved.
- `declared.base` stores literal Swiper settings. `declared.breakpoints` holds sparse overrides keyed by minimum width or ratio, alongside `breakpointsBase`. Omitted fields are unspecified at that level. Null means unresolved. Options cover slide sizing, grouping, spacing, centering, direction, initial slide, speed, movement, looping, autoplay, overflow, navigation and pagination. A declared delay or clickable flag does not prove functionality.
- `candidates.arrows` and `candidates.pagination` list source paths scoped to the instance. `indicatorCount` counts recognizable static indicators. `surroundsInMarkup` records whether two sibling arrows flank the pager in source order. CSS may hide or rearrange them. Generated indicators and slide groups need separate verification.
- `mobile` and `desktop` stay null during source extraction. The schema reserves these views for measured state, full and partial slides, centering, controls, loop, autoplay, swipe and drag. It includes `pagination.alignment`, active styling, clickability, slide/group mapping, windowing and `arrows.surroundPagination`. See `core/carousel.ts` for the exact types.

The supported pattern is a literal class or ID target, a single direct Swiper wrapper with static slides and a global Swiper constructor, Swiper import or the pilot's minified vendor alias with slide settings. Complex selectors, computed options, conflicting initializers and other libraries can remain unresolved. Custom control conventions are heuristic. The existing desktop component flag and section layouts remain independent.

## Stage 28.2 — Incremental container geometry

With Chromium installed as described in Local setup, select all indexed projects or supply 1–20 repository names or owner/name pairs. The following examples show a queue check, an incremental backfill, a named update and a forced refresh.

```sh
npm run containers -- --all --dry-run
npm run containers -- --all
npm run containers -- digitalsector schemenode
npm run containers -- lowtrail --force
```

The CLI and sync write optional `containerAnalysis` pairs to `public/data/catalogue.json`. Both skip current records unless `containerAnalysisPending` is true. Named `--force` also refreshes current records. Add `--dry-run` to count jobs without visiting sites or saving data. The CLI rejects `--all --force` and empty selections. Run only one writer per checkout.

The shared browser prepares each landing page in fresh desktop (1440 × 900) and mobile (390 × 844 touch) contexts. Both views must succeed and validate before replacement. Failures retain prior evidence, set the pending flag and produce exit code 2. Successful pairs clear the flag. Reclassification carries the pair and pending flag forward. The container command writes no images and does not refresh other analyses.

### Reading container geometry v1

- Each project's `containerAnalysis` has its own `version` (1), `revision` and `url`. All three must match the extractor, indexed revision and deployment URL for evidence to be current. A deployment can change independently of these keys.
- `desktop` and `mobile` each contain the measured `viewport`, nullable `header` and `footer`, and visible `sections` in local DOM order. Each region records its DOM `id`, detected `kind`, rendered border-box `height`, nullable `content` and wrapper `paths`. The zero-based `sectionIndex` refers to current `analysis.sections` including the footer. Desktop requires agreement with the indexed kind sequence. Mobile requires a unique shared ID and matching kind, or a unique known kind when both IDs are absent. Unresolved links and headers use null. Repeated kinds alone cannot establish identity across widths.
- Each path runs from region to content wrapper. Layers record `element`, rendered `borderWidth`, viewport-spanning `fullWidth`, CSS color/image background evidence and `computedPadding` on all four sides. Padding is resolved CSS in pixels, separate from measured dimensions. Source declarations, vertical margins and painted pixel coverage are not inferred. Background evidence excludes pseudo-elements and separate media.
- `content.width` excludes borders and padding. `left` and `right` measure each gutter from the viewport edge, in CSS pixels. `alignment` describes box position (full-width, center within 1 px, otherwise left or right by smaller gutter). The extractor follows structural containers and single in-flow wrappers, retaining separate title and body paths. A spanning picture alongside a dedicated content wrapper is treated as media. Conflicting path bounds, transforms and overflow outside the viewport can leave content null. Wrapper conventions and decorative siblings can affect selection. Individual text lines and carousel slides may be narrower.
- Optional `staticTracks` stores evidence for already-static Swiper instances from current carousel analysis. Each track retains its carousel `id`, source `sectionIndex` and visible slide boxes in DOM order. Slide `x` and `y` are offsets from the wrapper, with `width` and `height` in CSS pixels. Rows can be examined without replaying the carousel. Hidden slides and unresolved roots are skipped. An empty array means no boxes were retained. Missing evidence (including the eight reused pilot pairs) does not trigger a refresh or establish a layout classification.

The eight Stage 28.1 pairs were promoted from the ignored pilot report without a browser visit. Stage 28.3 subsequently added only the nine missing static desktop tracks. The report is no longer required. Wideharborcrest Contact retains different title/body widths on desktop (1200/1440) and mobile (343/375), with null summary content.

The initial backfill reached 296 current projects after 288 new measurements and 10 successful retries in about 13 min 45 s. The final dry run queued zero. Of 5,484 regions, 5,358 have a single effective width. The remaining 124 sections have conflicting paths and two header observations have transforms. Fourteen mobile sections lack an unambiguous index. New visits captured 737 slide boxes across 167 static track observations. No layout classifications changed.

## Stage 22.2 — Carousel geometry pilot

Run from the repository root with Chromium installed. Use the saved Stage 22.1 source report if available. To create it on a clean checkout, run the first three commands below. The final command reuses that file without fetching source again.

```powershell
npx playwright install chromium
New-Item -ItemType Directory -Force discovery | Out-Null
npm run --silent carousels -- green-anchor smoothcorner logicvia neonjack runes-master line-puzzle joy-royal-mania agency-locu cloudhubon webspotix outerprotocolway brightorbit megacorezen crystal-quest | Set-Content -Encoding utf8NoBOM discovery/stage22-source-pilot.json
npm run carousel-geometry -- discovery/stage22-source-pilot.json
```

The example uses PowerShell 7. The runner accepts one UTF-8 report containing 1–14 distinct catalogue projects with current version, indexed revision and deployment URL. Partial source reports retain their issues. A stale or failed report, an unresolved root or a failed page visit prevents replacement of the previous result. A successful run writes `discovery/stage22-geometry-pilot.json` with the same instances and populated v1 viewport slots. Both files are local and ignored by Git. The public catalogue, source repositories, screenshots, filters and sync are untouched.

### Interpreting geometry

- The shared landing browser measures separate 1440 × 900 desktop and 390 × 844 mobile contexts. It resolves each unmodified source path and checks the initializer selector, retaining hidden responsive siblings. A hidden track has no slide or control measurements, even when a separate static replacement is visible.
- `state` describes layout evidence. A visible, enabled Swiper with multiple available snaps is generally interactive. Locked, disabled, single-snap and fully fitting wrapped layouts are static. A fully fitting rail with movement disabled and no visible controls is also static. Missing runtime evidence can leave state unknown. These classifications do not prove that gestures or controls work.
- The extractor intersects slide rectangles with clipping ancestors and the horizontal viewport. It counts whole boxes within one CSS pixel, deduplicating loop copies with the same Swiper index. A partial neighbor must expose at least four pixels and 4% of its width. Vertical clipping can reduce the full count without adding a left or right neighbor. `centered` compares the active slide midpoint to the rail midpoint within 1% of rail width or two pixels, whichever is greater. Static layouts have no active centering result.
- Controls are measured before repositioning. For eligible horizontal rails with at least three snaps, the extractor temporarily selects an interior snap at zero duration and restores the starting index. It leaves loop tracks and wrapped layouts in place. A saved first slide can show a preview on one side where an interior slide shows both.
- Candidate paths are scoped to the instance or enclosing section. Transparent controls are excluded. Arrow arrangement requires two visible buttons. Flanking requires arrows on the same row as the indicators. Pagination uses rendered shape, contents, alignment and active versus inactive CSS. Compact square indicators count as dots, elongated marks as bars and SVG icons as custom. A missing active comparison stays unknown. Controls created outside the known source paths may be missed.
- Null also covers inapplicable fields. The geometry command leaves behavior unverified. See `PROGRESS.md` for the pilot's field-level review.

## Stage 22.3 — Carousel behavior pilot

With Chromium installed, run the following command against the local Stage 22.2 report. If it is missing, generate it once using the commands above.

```powershell
npm run carousel-behavior -- discovery/stage22-geometry-pilot.json
```

The runner validates both viewport slots and reuses the project, instance and control identities from the input. Each project gets one fresh desktop and one fresh mobile visit. The output is `discovery/stage22-behavior-pilot.json`. It retains `carouselAnalysis` v1 and adds a separate `evidence` array keyed by instance ID. An incomplete pilot leaves the previous file intact. The command does not change catalogue data, run sync or capture images.

### Interpreting the observations

- `evidence` includes initial and equivalent-position geometry, runtime settings, idle observations, interaction traces and issues. Logical and snap indices are zero-based. Movement requires both a logical index change and rendered displacement with stable sibling indices. Inconclusive evidence stays null. Static and hidden instances are inapplicable, as are missing controls. Use the viewport state and control presence to distinguish those cases.
- `autoplay` is checked in view before manual input. A configured or running timer gets a bounded opportunity to advance, based on its delay and transition speed. The observation ends early on movement. Without a configured or running Swiper timer, a negative result uses runtime evidence alone. See `idle.observed`, `idle.running` and `idle.runtime.module` to distinguish these cases. Other custom timers and longer delays can escape detection.
- Autoplay is stopped during manual checks if running. The runner starts each check at the first logical slide, waits for settled frames and restores the original index and running timer afterward. Loop checks use the runtime previous and next methods at both boundaries. `loop` describes observed wrapping, including any equivalent rewind behavior.
- Optional `arrows.functional` requires a next click followed by a previous click returning to the start. `pagination.clickable` records movement after clicking a nonactive indicator. `represents` and `windowed` additionally require evidence from the resulting active indicator, logical destination, snap grid or changing indicator targets. A working click can still have an unresolved mapping. Only selected destinations are probed.
- `swipe` and `drag` use separate Chromium touch and mouse input at **both** viewport sizes. Pointer delivery is checked before interpreting a stationary result. These checks establish behavior for the tested gesture, not physical device compatibility.
- Geometry comparisons reuse the initial and interior positions separately. Site transitions are disabled only during the geometry comparison. The page scrolls without intentionally shifting nested clipping ancestors. Vertical overflow evidence compares the transformed slide box with the ancestor boundary, text ranges and image bounds.

## Stage 22.4 — Incremental carousel indexing

After `npm ci` and `npm exec -- playwright install --with-deps chromium --only-shell` on Linux, or `npx playwright install chromium` on Windows, use the catalogue writer from the repository root. The earlier pilot commands still produce separate v1 research reports. The writer needs no token, input report or existing screenshot.

Inspect the queue without network requests, browser launches or writes, or refresh up to 20 projects by name.

```powershell
npm run carousel-index -- --all --dry-run
npm run carousel-index -- neonflare midoutline
npm run carousel-index -- neonflare --force
```

The PowerShell command for the remaining backfill is

```powershell
npm run carousel-index -- --all
```

This updates `public/data/catalogue.json` locally. The Stage 22.4 dry run queued 267 projects, including 165 with cached desktop carousel evidence. Allow roughly 8–15 minutes on the pilot machine. The estimate extrapolates from 46 seconds for 15 projects with 31 instances. Network latency, newly discovered mobile-only sections and autoplay timers affect the duration. Run the dry run again after indexing to see pending work.

### Freshness and interpretation

- The writer and sync share the same queue. Only indexed projects with missing, stale, failed or pending v2 evidence run. Version, tree revision and deployment URL must match. The named `--force` option covers deployment-only changes. Classification and sync preserve existing records and retry flags. A failed page, script request or measurement retains prior data, marks `carouselAnalysisPending: true` and causes exit code 2. Run the same command again to retry. Sync reports `carouselFailures` separately.
- The v2 shape retains v1 source and viewport fields. Each matched instance requires both viewport records. `carouselPresence` returns true for a current match, false for a complete empty result and null for unresolved empty results, stale, missing or pending evidence. Absence covers supported patterns. Dynamically imported or unsupported widgets can escape the source scan. A conflicting cached desktop detection makes an empty scan partial. The existing `analysis.components.carousel` and legacy component searches remain independent of the dedicated Carousel filters.
- Persistent ambiguity is recorded with `status: "partial"` and `issues`. It does not schedule endless retries. Within a measured view, false means negative evidence. Null is inapplicable for absent controls and static or hidden behavior, and unknown for unresolved applicable fields. For example, a clickable pager may have an unknown destination mapping. `progress` means the active marker tracks start, interior and end positions. Its click handler may still target an individual index.
- Four source workers feed a workload-ordered browser queue. Empty source scans skip Chromium. Three workers share one browser and use fresh desktop and mobile contexts. Geometry and behavior share each visit. Only interactive views receive input. Indexing skips the timer wait when the Swiper autoplay module is missing and temporarily sets manual transition speed to zero after idle observation. It restores the instance settings and isolates neighboring timers. This is a Swiper check and cannot rule out unrelated custom timers. See `PROGRESS.md` for the validation results.

## Landing footer analysis

With the existing npm dependencies and Playwright Chromium installed, pass 1–20 project names to measure live landing pages. This command writes catalogue metadata only. For example, to check the original pilot queue without making requests or writing files, run

```sh
npm run footers -- green-anchor windobjectflow digitalplainpro northgrove digitalsector midoutline brightcanvas midledger clearharbor brightobject quietvalleycrest neonjack cleartrail consultaro ironmeadow softmotionway coregamehub mentaium eventlo clarero --dry-run
```

Omit `--dry-run` to measure queued projects. Named runs also accept `--force`. A matching extractor version, indexed revision and deployment URL skips a record unless pending. Sync and classification retain previous results and retry flags when rebuilding entries. Only a successful pair of visits replaces the previous measurement. A failed visit sets `footerAnalysisPending: true`. Retry with the same command. Partial failures return exit code 2.

The footer CLI first refreshes missing, stale or pending legal analysis for queued projects. Sync runs its legal stage before footer analysis. Both defer a project if legal refresh fails, preserving previous footer evidence. Legal failures count separately from footer failures. A current legal record may still have unknown document URLs.

For an incremental backfill of indexed projects, run the following in PowerShell from the repository root with no other catalogue writer running. It prints progress and failed project names and saves footer results at the end. The last dry run should queue zero. This command does not run discovery or capture screenshots.

```powershell
npm.cmd run footers -- --all --dry-run
if ($LASTEXITCODE -ne 0) { throw "Footer queue check failed" }
npm.cmd run footers -- --all
if ($LASTEXITCODE -ne 0) { throw "Check the failed projects above and rerun this block" }
npm.cmd run footers -- --all --dry-run
```

Version 2 recognizes additional social destinations, checks alignment before grouping a logo with contact details, and accounts for flex spacing and short gradient strips behind legal links. Version 1 lacks the raw geometry, destinations and CSS needed to establish equivalence. The next incremental run remeasures those records and retains them until replacement succeeds.

Version 3 changes only links that v2 counted as navigation candidates. It ignores blank, whitespace-only and bare `#` destinations in that group. Address and hours text can still contribute to the layout of a contact list with a visible email or phone link. Social labels need a recognized destination to count as social links. A home-linked title or domain wordmark counts as branding. A plain Home link stays in navigation. With one functional navigation link the direction is `null`. With zero it is `none`.

New `footerAnalysis` objects contain `version: 3`, `revision`, `url`, `desktop` (1440 × 900) and `mobile` (390 × 844 with touch emulation). Version 2 remains current only when **both** widths have navigation `none`, since no candidates could change. Revision, URL and pending checks still apply. Missing records are unmeasured. Within a view, `null` means inconclusive or inapplicable, while `none`, zero and `false` indicate observed absence.

| Field | Values and interpretation |
|---|---|
| `composition` | `multi-column`, `single-row`, `multi-row` or `stacked`, using the precedence below |
| `logoPosition` | `left`, `center`, `right` or `none`. Use the visible brand mark inside a link. Decorative art alone is insufficient. |
| `navigation`, `legalLayout` | `horizontal`, `vertical`, `wrapped` or `none`. A single link has no measurable direction. |
| `legalAlignment`, `legalLinkCount` | Left, center, right or `distributed` and the number of distinct visible legal destinations, preserving PDF fragments |
| `copyrightPlacement`, `copyrightAlignment` | `inline` when sharing a band with another group, otherwise `top`, `middle`, `bottom` or `none`. Alignment is `left`, `center` or `right`. |
| `hasContact`, `hasSocialLinks` | Email text, mail or telephone links and recognized social destinations within the footer |
| `hasStoreBadge`, `hasCTA` | A graphical store control counts as both. A text-only download button counts as a CTA. |
| `background` | `image`, `gradient`, `solid`, `translucent` or `transparent` from footer CSS and large inner layers. Images take priority over gradients. Ancestor paint is excluded. |

The extractor requires one visible page footer or contentinfo landmark. It scopes controls to that landmark and checks current non-pending Privacy and Terms URLs before using link labels and filenames. It measures visible text and marks, including content above the viewport in tall footers. Alignment uses the group midpoint with the middle 40–60% of viewport width classified as centered. A distributed horizontal legal group spans at least 80% of the viewport with gaps of at least 10% each. The span threshold falls to 75% for three or more items in a matching `space-between` flex row.

Composition uses bounding boxes of functional groups, so vertical links inside one group can share a band with other groups. Two boxes share a row when their vertical overlap exceeds 25% of the shorter height.

1. Two side-by-side vertical groups sharing a band give `multi-column`, even with an additional copyright row. A logo above contact details can form one column when their horizontal ranges overlap.
2. If every group shares a row with every other group, use `single-row`.
3. Otherwise use `multi-row` if any groups share a row, legal links are distributed, or a horizontal legal group and copyright are the only groups and have different alignments.
4. Remaining sequences are `stacked`. For a lone group, multiple horizontal items give `single-row`, other multiple items give `stacked` and one item gives `null`.

These rules describe rendered geometry at two widths. Single-purpose icons, unusual branding, unrecognized external links, localized wording, ambiguous PDFs and layered paint can require review. See [pilot verification](PROGRESS.md) for agreement and coverage.

## Landing header analysis

With Playwright Chromium installed, run a named sample of 1–20 projects.

```sh
npm run headers -- silentshore altaro groweno bounce-mania
```

The command visits the landing page at 1440 × 900 and 390 × 844 with the mobile menu closed. It writes optional `headerAnalysis` metadata. The CLI and sync skip records matching the independent extractor version, indexed revision and deployment URL unless pending. Named runs also accept `--force`. A failed visit retains prior evidence and sets `headerAnalysisPending` for retry. Both views must complete before replacement. Version 2 accounts for separately painted stacked rows and small decorative icons inside text links.

Version 3 uses the visible mark to position wide image-and-text brand links. It treats image controls with store labels or store destinations as actions, including badges linking to a local section. A visible wrapper around all primary links can supply backdrop blur even when the logo sits outside it. The banner retains its own background and scroll measurements.

Version 2 records lack the underlying geometry, badge labels and inner CSS needed to determine which results would change. The next sync or incremental header run therefore remeasures all remaining older records. Current v3 records are reused.

For an incremental header-only backfill from the repository root, use PowerShell with Node and Playwright Chromium installed. Run one catalogue writer at a time.

```powershell
npm.cmd run headers -- --all --dry-run
if ($LASTEXITCODE -ne 0) { throw "Header queue check failed" }
npm.cmd run headers -- --all
if ($LASTEXITCODE -ne 0) { throw "Check the failed projects above and rerun the same command" }
npm.cmd run headers -- --all --dry-run
```

`--all` selects indexed projects needing analysis. It prints numbered progress and names failures, saves results at the end of the run and exits with code 2 for partial failures. A successful repeat should queue zero projects. The dry run only counts jobs. These commands do not run discovery, capture images or require inspection caches.

Each of `desktop` and `mobile` records the following observations.

- `composition` describes the whole header (single-row or stacked). `navigation` describes just the links (horizontal, vertical, multi-row, collapsed or none). A logo above a row of links gives stacked composition and horizontal navigation.
- `logoPosition` and `ctaPosition` use left, center, right or none. CTA detection looks for visually emphasized actions and excludes active section links. `navigationAlignment` uses the link group's midpoint (center within 40–60% of the viewport) or distributed for spans over 80%. It is null for collapsed or absent navigation.
- `positioning` records CSS positioning. `background` estimates the visible surface from the banner, wrappers and large pseudo-elements (transparent, translucent, solid, gradient or image). `backdropBlur` and `floating` separately describe blur and an inset painted surface.
- `backgroundChanged` compares computed color, image, opacity and backdrop filter at the top and after scrolling to 120, 650 and 250 CSS pixels. A color change can keep the same category. `scrolledBackground` records the last changed category or the first comparable category when unchanged. Both are null without a comparable view of the same header.

`none` indicates observed absence. Unresolved categories use `unknown` and unavailable boolean observations use null. A missing or ambiguous banner can yield an unknown view. Geometry, action wording and CSS layers are heuristics. Canvas artwork, animated effects, unusual controls and changes outside the sampled offsets can escape detection.

## Configuration

`catalogue.config.json` is user-maintained and stays outside the public site. Version 1 requires `schemaVersion: 1`, a `sourceAccount` (GitHub account name or `null` while unset), and two arrays, `include` and `exclude`. Use full `owner/name` strings. A name may appear only once across both lists, ignoring case.

Discovery ignores both lists and leaves the public grid unchanged. Classification applies overrides after automatic decisions. The management commands update the lists and catalogue immediately, accept a short name or full name, and remove the opposite override. Repeating a command is safe. Adding requires a known Pages deployment. Delete the corresponding override and rerun classification to restore automatic handling. No command changes source repositories.

## Incremental synchronization

After local setup, set `sourceAccount`, supply a read-only `GITHUB_TOKEN` or sign in with GitHub CLI, then run `npm run sync`. The environment token takes precedence. The local command never runs Git or deploys. Run one writer at a time in a checkout.

Every run lists all pages of public repositories. The tracked `sync-state.json` keeps successful checks outside the public site so clean CI runners can skip unchanged candidates, including rejected ones. Keep it with the generated catalogue. A missing state file rebuilds decisions from available inspection evidence. The sync checks push time, default branch, deployment URL, manual inclusion, indexed revision and status. A push can cause reinspection even when the default tree is identical. Only missing, failed or outdated views need capture. If a deployment changes independently of its URL and source revision, use `npm run screenshots -- --force repo-name`.

Local and scheduled/manual Actions sync run landing screenshots, desktop analysis, mobile menu measurement, legal analysis, Privacy desktop capture, landing header analysis, footer analysis, carousel indexing and container geometry for eligible accepted projects. Each stage checks its own cache, including on unchanged repositories. Sync reports `headerFailures`, `footerFailures`, `carouselFailures` and `containerFailures` separately. A fully current repeat launches no browser and requests no legal documents. A failed open-menu capture defers measurement until capture succeeds. A `not-applicable` capture skips measurement. A source revision or deployment URL change invalidates legal analysis. Privacy capture then checks the current document URL and source revision. A failed legal refresh defers Privacy capture and footer measurement and preserves existing evidence. For deployment-only changes, force the affected views and desktop analysis, then explicitly remeasure the menu, headers, footers, carousels and containers if needed.

Explicit exclusions apply even during discovery outages. Successful rejections remove entries. Missing repositories, unavailable deployments, incomplete inspections and uncertain decisions retain existing entries for review. Use an exclusion to retire a stale entry. Existing image files remain on disk and may still be accessible by URL. New manual inclusions need an accessible Pages deployment and successful inspection. The homepage inspector currently accepts only the owner's HTTPS GitHub Pages host.

The last changed batch and its reasons are in `discovery/sync-inspections.json`. Identical discovery snapshots keep their original timestamp. Exit code 2 reports partial progress. The summary counts `captureFailures`, `analysisFailures`, `menuFailures`, `legalFailures` and `privacyCaptureFailures` separately. Successful work is saved, failed checks remain eligible for retry and previous images survive. Check the printed failures and retry after any rate limit resets. Exit code 1 indicates a fatal error.

## Repository discovery

Set `sourceAccount` in `catalogue.config.json` and run `npm run discover`. Octokit follows GitHub's pagination links with 100 repositories per page. The command keeps all public repositories owned by the account, including forks and archived projects. It sorts by creation time, newest first, with missing dates last. It never checks legal files, applies a date cutoff, clones projects or writes to GitHub.

Public discovery works without credentials. To use authentication, supply `GITHUB_TOKEN` in the shell environment before running the command. Use read-only access and grant Pages read permission if needed for site lookups. The script does not load a .env file. Keep tokens out of configuration and client-side variables.

Open [the local report](discovery/repositories.json) after a successful run. This Git-ignored file stays outside the production build. Its version 1 format includes the account, UTC discovery time, `listingComplete`, summary counts, failures and a `repositories` array. Records include the repository name and URL, description, language, default branch, timestamps, fork and archive flags, homepage and Pages metadata.

- `hasPages` comes from GitHub's `has_pages` flag. It indicates enablement, not build success or current availability.
- For enabled sites, `urlSource: "homepage"` means the supplied repository homepage matches the account's HTTPS GitHub Pages host and expected repository path. Discovery does not probe live sites.
- For missing or nonstandard homepages, discovery requests the Pages API's `html_url` (`urlSource: "pages-api"`). If inaccessible, the deployment URL stays null. A 404 on this endpoint can mean insufficient access.

Incomplete runs exit with code 1 and write `discovery/repositories.partial.json`, preserving the last complete report. Check the command's printed path to identify the current run. If pagination fails, counts cover only fetched repositories. Individual Pages failures leave other records intact. Rate limits stop further requests and include a UTC retry time when GitHub provides one. Rerun after the limit resets or correct the token for authentication errors.

## Classification and review

Start with a complete discovery report. For the full run, supply `GITHUB_TOKEN` or check the active github.com session with `gh auth status`, then run `npm run classify`. Set `GH_PATH` to the executable path if it is outside PATH. Without an environment token the script captures `gh auth token` in memory for Octokit. It never sends credentials to deployed pages. Source inspection uses read-only recursive Git tree requests on the default branch.

The public fallback `npm run classify -- --pages-only` also writes the catalogue. It skips new tree requests, so unlinked documents may go undetected. Live HTML inspection is limited to the owner's HTTPS github.io host and does not follow redirects. The parser checks local document links in static markup, without running JavaScript or checking the destination contents.

The sample included the modular `src/index.html` and footer partials of green-anchor, nexaero and line-puzzle, plus older root-level templates such as goodlyfe. The rules in `core/classification.ts` use the following evidence.

- Pages-disabled repositories are rejected separately. Missing status or URL requires review.
- A footer with multiple sections or a modular source layout plus a legal document supports acceptance. One HTML or PDF document suffices, including shared PDFs with page fragments, alternate filenames and mixed formats. Empty links are ignored.
- Creation dates provide context around the August 2024 sample. A newer modular multi-section site can qualify without legal files. Older projects with legal evidence can still qualify. Coursework and older projects lacking landing-page structure and legal evidence are rejected. Ambiguous evidence goes to review.
- A Vite starter with the default New App Template title, a Vite promo partial, no footer and no legal documents is rejected even if it has several HTML partials.
- The expected 298 is a comparison value only. Overrides take precedence. The report is a snapshot of the last classification run.

Local files under `discovery/` are ignored by Git.

- [Classification report](discovery/classification.json) contains the deployed-only summary, uncertain list and per-repository evidence, reasons, automatic and final decisions for the whole account.
- [Inspection cache](discovery/inspections.json) stores successful evidence by repository, push timestamp, branch and site URL. Rerun discovery before classification to pick up pushes. Remove the cache to force fresh checks if deployment content changes independently. Failed inspections are retried on the next run.

An incomplete authenticated tree pass leaves the catalogue unchanged. Check GitHub CLI access and rate limits before retrying. Manual changes still apply without a network connection when a complete discovery file is available.

## Catalogue format

The site reads `public/data/catalogue.json` at runtime. It contains `schemaVersion: 1` and a `projects` array. Each project requires all fields below. Use JSON `null` for unavailable nullable values.

| Field | Version 1 value |
| --- | --- |
| `fullName` | Unique GitHub `owner/name`, compared case-insensitively |
| `repositoryUrl` | Canonical `https://github.com/{owner}/{name}` URL |
| `deployedUrl` | Verified HTTP or HTTPS website URL without credentials, or null |
| `createdAt` | UTC creation timestamp with seconds and a trailing Z, or null |
| `lastIndexedRevision` | Inspected Git tree SHA or null when unavailable |
| `indexingStatus` | `unknown`, `pending`, `indexed`, or `failed` |
| `screenshots` (optional) | Map of attempted views to capture records, described below |
| `analysis` (optional) | Desktop evidence and optional mobile menu measurement, version and retry state |
| `analysisPending` (optional) | True when desktop analysis needs a retry or initial pass |
| `carouselAnalysis` (optional) | Independently versioned v2 source declarations, carousel instances and paired viewport measurements |
| `carouselAnalysisPending` (optional) | True if the previous refresh failed and should be retried |
| `containerAnalysis` (optional) | Independently versioned v1 header, section and footer geometry for desktop and mobile |
| `containerAnalysisPending` (optional) | True when a container pair needs a retry |
| `legalFormat` (optional) | Detected legal document format |
| `legalAnalysis` (optional) | Independently versioned deployed legal document metadata and Privacy navigation |

Classification also writes optional `legalFormat` from detected legal links and source files. Values are `HTML`, `PDF`, `Mixed` (both detected) and `Unknown` (also used in the UI for absent fields). This describes observed file extensions. It cannot confirm completeness, document content or availability. Older records and manual additions can lack this field until classification runs.

### Incremental legal analysis

After `npm ci`, run `npm run legal -- --all` or `npm run legal -- repo-name owner/another-name` with an existing configured catalogue. The standalone command uses public owner GitHub Pages deployments and needs no token or browser. It follows the same incremental selection as sync. Failed requests preserve previous evidence, set the optional project flag `legalAnalysisPending: true` and return exit code 2. The next successful inspection clears the flag.

Use `legalAnalysis` only when its `version` is 1 and its `revision` and `url` match the project's `lastIndexedRevision` and `deployedUrl`. Missing analysis means unmeasured.

- `privacy` and `terms` each contain an absolute `url` (including query and fragment) and `format` (HTML or PDF), or null when missing or ambiguous. Analysis reuses deployed paths from URL- and revision-matched inspections. Without that cache or with incomplete pairs it reads landing-page links and labels, including shared PDF section links. Source filenames alone cannot establish deployment. For example, `honey-adventure` retains aggregate `Mixed` while both linked documents are PDF.
- `privacyNavigation` is `full` for a primary header with multiple site destinations, `return-only` for a dedicated home link (including icon controls), `not-applicable` for PDF, or `unknown` for missing or inconclusive evidence. Only same-origin HTML Privacy pages are fetched for navigation. Terms navigation is never inferred.

For menus containing only bare fragments absent from Privacy, a matching landing header and corresponding section IDs confirm a copied full menu. This measures layout, not successful clicks. Static parsing recognizes HTML and PDF extensions and does not run JavaScript, verify PDF contents or follow redirects. Deployment-only changes at the same revision and URL can leave evidence stale. A successful but inconclusive inspection remains current with `unknown` navigation.

`core/catalogue.ts` defines the types, runtime validators and search function. The frontend in `src/` shows a load error if the catalogue fails validation. Test fixtures stay in `tests/`.

## Screenshots

The browser install is required for screenshots and the browser tests. The frontend and build work without it. For a limited run, pass repository names or owner/name pairs. Omitting names selects the entire catalogue for landing-page screenshots, including with `--force`. Privacy capture requires explicit names or `--all`. To repeat the initial five-project landing sample, run

```sh
npm run screenshots -- green-anchor brightobject clearharbor nexaero line-puzzle
```

Playwright processes one viewport at a time in a fresh headless Chromium context. It waits for load, fonts and decoded images, scrolls in half-screen steps for lazy content, returns to the top and settles transitions. It reduces motion and hides common cookie banners locally without accepting cookies. Sharp encodes WebPs under `public/screenshots/<owner>/<repo>/`.

| View and filename stem | Dimensions | WebP quality |
| --- | --- | --- |
| `desktop` | Full page from a 1440 × 900 viewport | 80 |
| `mobile` | Full page from a 390 × 844 touch viewport | 80 |
| `mobile-menu` | Open navigation at 390 × 844 | 80 |
| `thumbnail` | 560 × 350 from the desktop viewport | 74 |

Each attempted view has a `status`, relative `path` (or null), source tree `revision` and deployed `url`. Unattempted views are absent. The grid lazy-loads thumbnails and links to full WebPs. Classification carries forward these records. The command skips current successes, retries failed or missing files, and refreshes views when the URL or indexed revision changes. Use `--force` for deployment changes independent of those fields.

Menu detection scores visible controls using ARIA, labels, classes, header placement and icons. Verification requires at least two newly visible, unobscured navigation items on the same page. A missing toggle yields `not-applicable`. A nonworking toggle, timeout or loss of a previously captured menu yields `failed`. Icon-only controls, single-link menus, custom overlays and delayed content can require manual inspection. The viewport budget is 60 seconds, with a scroll guard around 30,000 pixels. WebP dimensions are limited to 16,383 pixels per side. Very tall pages can fail encoding.

The command saves metadata after each project and exits nonzero on capture failures. A `failed` record can retain the last good path because each image is replaced only after successful encoding. Run the same command again to retry. A `success` record describes a completed capture, not a guarantee that every dynamic element rendered correctly.

### Privacy Policy screenshots

Sync now queues pending Privacy captures automatically after legal analysis. To run just the incremental backfill from PowerShell in the repository root, use the following command with Chromium installed. Run one writer at a time.

```powershell
npm.cmd run screenshots -- --privacy --all
```

Append `--dry-run` to count jobs without launching Chromium or writing files. Stage 19.4 verified 272 HTML captures, 24 skipped PDFs and zero pending captures.

The CLI prints `[current/total] owner/name` before each attempt, saves after each project, and reports failed names and a nonzero exit code on capture failures. Rerun the same command after interruptions or failures. Completed views are skipped. A zero queue indicates no pending eligible captures, not visual verification. The `--all` option cannot be combined with names or `--force`.

With the same Chromium installation, repeat the eight-project pilot using

```sh
npm run screenshots -- --privacy green-anchor brandriver coregamehub line-puzzle unitnode eco-byte-io digitalplainpro brightcanvas
```

The command uses current same-origin HTML Privacy URLs from `legalAnalysis`. PDFs, missing documents and stale or pending analyses are skipped, even with `--force`. Refresh missing or stale analysis with `npm run legal -- repo-name`. Redirects and empty or non-HTML pages fail capture.

Each project gets one WebP at `public/screenshots/<owner>/<repo>/privacy/desktop.webp`. Chromium stays at the top of the page and Sharp encodes the 1440 × 900 viewport at quality 80. Only the opening of longer policies is visible. There is no mobile Privacy view. Landing-page screenshots keep their original settings.

The optional `privacyScreenshots.desktop` record tracks status, relative path, indexed revision and Privacy URL. Successful captures include `mode: "viewport-1440x900"`. A missing mode marks a legacy full-page image for replacement. Sync and the capture CLI retry failures, missing files and changes to the revision or Privacy URL independently of landing screenshots. Use `--privacy --force repo-name` for deployment-only changes.

The 272 desktop Privacy images occupy 25,637,404 bytes. All 1,456 screenshots together occupy 236,160,208 bytes.

## GitHub Pages

Vite uses a relative base so the contents of `dist/` can be hosted at the domain root or a repository subpath. Keep the directory structure intact and serve over HTTP or HTTPS. The public JSON is available at `./data/catalogue.json` relative to the site entry page.

Projects without an inspected source revision use `pending`. Discovery alone does not populate the catalogue. The postbuild step also filters excluded entries from the built JSON so config-only pushes take effect immediately.

### Actions workflow

[Catalogue](.github/workflows/catalogue.yml) runs daily at 04:17 UTC and on manual dispatch from `main`. Pushes to `main` go directly to build and deployment. One workflow concurrency group serializes all three triggers. The sync job uses the built-in `GITHUB_TOKEN`, skips the catalogue repository itself unless manually included, and pushes only changed catalogue JSON, sync state and screenshot WebPs. It never force-pushes. A concurrent update to main may require another run.

Build checks out main after sync, type-checks and uploads `dist/`. Deployment runs directly in the same workflow, independent of any push event from the bot. Partial runs publish valid progress and flag the run for retry. Fatal sync or build errors block that deployment.

Before enabling publication, select **GitHub Actions** as the [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Repository rules must permit the workflow to push generated changes to main and the `github-pages` environment to deploy from main. Only the sync job requests contents write access. Only deployment requests Pages write and OIDC permissions. No personal token is required in CI. Pages metadata for other repositories can be unavailable to the built-in token.

## Mobile menu classification

Filter the grid by mobile menu type, opening edge, backdrop and original header visibility. Combine the same filters with CLI metadata queries or use them alone.

```sh
npm run catalogue -- search --mobile-menu-type partial-drawer --mobile-menu-direction right --json
npm run catalogue -- search --mobile-menu-backdrop absent --mobile-menu-header-visible true
npm run catalogue -- inspect line-puzzle
```

Restart the local MCP server after updating the code or catalogue. For `search_projects` pass the following fields directly. For `match_design` put them inside `profile` alongside `"schemaVersion": 1`. CLI match files use the same profile.

```json
{
  "mobileMenuType": "popover",
  "mobileMenuDirection": "bottom",
  "mobileMenuBackdrop": "absent",
  "mobileMenuHeaderVisible": true
}
```

Exact filters require evidence, including when requesting false. The type filter `unknown` includes absent, stale and unresolved classifications. Profile matching ignores unknown requests and scores missing facts using the usual unknown evidence rule. A menu type is independent of the burger component.

### Storage and measurement

Catalogue and profile versions remain 1. Current v2 analysis accepts an optional `mobileMenu`, for example `{"type":"modal","direction":null,"overlay":true,"backdrop":true,"headerVisible":false,"backdropStatus":"present"}`. The last three fields are optional for legacy data. New measurements keep the original `overlay` and `backdrop` booleans in sync. Both are null for unknown and not applicable.

Sync measures missing or incomplete menus, version mismatches and pending retries when analysis and a successful open-menu capture match the project revision and URL. A missing `backdrop`, `headerVisible` or `backdropStatus` needs backfill. Explicit null direction or header visibility, false flags, unknown results and a `not-applicable` backdrop are completed observations.

New measurements set `analysis.mobileMenuVersion` to 1. Complete unversioned measurements count as version 1 without a rewrite. Increasing the menu version invalidates both groups independently of desktop analysis. A desktop refresh retains menu evidence and retry state only for the same revision and URL. Measurement failure keeps the previous matching result, sets `analysis.mobileMenuPending` to true and reports partial success. The next successful measurement clears the flag.

Run `npm run menus -- windledger marketingze line-puzzle` with 1 to 30 explicit names. The command remeasures every named project, including successful records. Select only missing or failed projects for retries. It uses three Chromium workers and requires current analysis and matching successful menu capture metadata. It reuses screenshot preparation, the 390 x 844 viewport and burger verification. It updates only catalogue metadata, preserves prior results on failure and takes no screenshots.

The classifier locates a positioned ancestor shared by newly revealed navigation links. It compares the closed and settled boxes. Direction describes the origin relative to the final position, including upward motion from below. A displacement must exceed 40 px and twice the perpendicular displacement. Hidden or stationary origins remain unknown.

| Type | Rule | Saved views matching the pilot label |
| --- | --- | --- |
| Fullscreen | At least 90% wide and 88% high, with or without a retained header | 6/6 |
| Drawer | Side panel at least 93% high | 4/4 |
| Partial drawer | Shorter side panel with lateral motion or at least 85% height | 6/6 |
| Dropdown | Short panel near the top after ruling out other patterns | 11/11 |
| Popover | Centered inset panel separated from a visible header, narrow or rising from below | 2/2 |
| Modal | Centered inset panel on a separate backdrop or positioned well below the top | 1/1 |

Side panels must be narrower than 90% and within 4% of a horizontal edge. A modal label describes appearance only. Focus trapping and keyboard dismissal are untested. Unresolved geometry yields `unknown`.

### Backdrop status

A backdrop is a separate painted layer over the page outside the open panel. The panel's own solid color, artwork, translucent fill or blur does not count. Chromium compares visibility, geometry and computed paint before and after opening. It also checks a grid of hit targets outside the panel.

| Filter value | Evidence for new measurements |
| --- | --- |
| `present` | A new or changed layer covers at least 85% of sampled outside points with supporting hit, wrapper or pointer-event evidence. A viewport-sized fixed pseudo-element or native modal backdrop can also qualify. |
| `absent` | The panel leaves at least three outside samples, at least 80% retain their original hit targets, and no competing paint evidence was found. |
| `unknown` | Missing or stale data, unresolved geometry, ambiguous layers or insufficient stable outside samples. |
| `not-applicable` | A fullscreen menu leaves no sampled outside region. This is distinct from a confirmed absence. |

Use these values in the web dropdown, CLI `--mobile-menu-backdrop` and MCP `search_projects.mobileMenuBackdrop`. MCP returns the resolved `mobileMenuBackdropStatus`. Search accepts true and false as aliases for present and absent. Profiles ignore unknown requests and score not applicable as a distinct value. A missing `backdropStatus` falls back to legacy backdrop or overlay evidence (true to present, false to absent, null to unknown). Legacy labels are not independently verified by this conversion.

The detector samples a single viewport after settling. Animated backgrounds, stacking contexts, clipped layers, non-interactive elements and transformed pseudo-elements can make the result uncertain. Screenshots alone cannot prove the DOM structure.

Header visibility samples nine points on the original header after opening, excluding menu descendants. A partly exposed header can count when controls or branding remain visible. A narrow ambiguous strip yields null. Hit testing can miss transparent or non-interactive layers.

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
