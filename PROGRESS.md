# Landing Page Catalogue

**Stage 32.4 is complete. Active development is paused. The catalogue is ready for practical use.**

The figures below describe the last recorded catalogue snapshot.

## Proposed priorities

1. Validate catalogue-assisted implementation during the next 3–5 real landing-page projects. Record what was reused and where retrieval fell short.
2. Optimize MCP token consumption only if practical use reveals excessive response sizes or context overhead.
3. Introduce requirement-aware implementation ranking only if existing retrieval proves insufficient for selecting reusable implementations.

See [deferred proposals](docs/HISTORY.md#stage-323-cycle-close) for earlier ideas.

## Where to look

- Read [agent instructions](AGENTS.md) for development and safety rules.
- Use [local setup](README.md#local-setup) for prerequisites and commands.
- See [browsing and comparison](README.md#browsing-and-comparison) for web controls.
- See [MCP](README.md#read-only-mcp-server) for client setup and tool contracts.
- See [catalogue format](README.md#catalogue-format) for public records.
- Use [history](docs/HISTORY.md) for individual stage decisions and verification.
- Search the archive by stage number or topic before reading a report.

## Current state

- 296 public landing pages accepted from 358 repositories reviewed.
- 62 rejected, including 10 manual exclusions. No outstanding discovery reviews at that snapshot.
- Source repositories are read-only. Overrides live in catalogue.config.json.
- Vite and vanilla TypeScript serve a static catalogue under a GitHub Pages subpath.
- Shared filtering and classification live in core/. Ingestion commands live in scripts/.
- The web interface, CLI and read-only MCP server share structural evidence.
- The public endpoint remains data/catalogue.json. The header has no JSON link.
- Private discovery reports stay outside the browser bundle and public assets.

## Indexing and freshness

- Use [incremental synchronization](README.md#incremental-synchronization) for routine updates.
- Sync tracks revisions and stage-specific status. Preserve valid evidence on failures.
- Check version, indexed revision and deployment URL where applicable.
- A completed unknown observation differs from missing or pending work.
- Keep manual overrides separate from generated entries.
- Use named runs for targeted repairs and dry runs to inspect supported queues.
- Scheduled and manual workflows can sync and deploy. Main pushes build and deploy.
- Consult [GitHub Pages](README.md#github-pages) before changing workflow behavior.

## Evidence available

- Analysis covers hero layout, sections, components and mobile navigation.
- Header and footer observations are separate for desktop and mobile.
- Legal format, privacy format and privacy navigation have distinct filters.
- Each project has desktop, mobile, open-menu and thumbnail captures.
- Privacy capture verification recorded 272 HTML captures and 24 skipped PDFs.
- Carousel evidence distinguishes source declarations, geometry and observed behavior.
- Container geometry uses 1440 x 900 desktop and 390 x 844 mobile views.
- Each view covers 296 headers, 2,150 sections and 296 footers.
- Effective widths resolved for 5,358 of 5,484 regions.
- Associate evidence by unambiguous section identity, never by viewport order alone.

## Browsing and retrieval

- Web search matches repository names. Results paginate at 24 projects per page.
- Compare two or three projects across pages and filters with shared screenshot views.
- Structural alternatives within a field use OR. Separate requirements need distinct sections.
- Paired carousel criteria apply to one instance. Extra requirements need distinct instances.
- Use MCP for detailed implementation retrieval, design matching and section search.
- Section search returns five results by default, ten at most. Projects may repeat.
- Local implementation similarity uses a private fingerprint index.
- Optional section source references use a separate private index.
- The default source path is discovery/section-sources-all.json.
- CATALOGUE_SECTION_SOURCES overrides that path. Missing or invalid evidence is optional.

## Recent milestones

### Stage 32.4 - Favicon and focused secrets audit

- Added public/favicon.svg using the UI accent. Production build passed. Offline Chromium loaded the built icon under the Pages subpath at 16×16 and 32×32.
- scripts/sync.ts clears GITHUB_TOKEN after GitHub client setup to prevent browser subprocess inheritance. The focused offline sync test passed.
- No tracked .env files or apparent credential leaks in reviewed code, workflow or scanned assets. Client environment access uses BASE_URL only. No private discovery files found in public/ or dist/.
- No local secret scanner was available for Git history. Hosted logs and screenshot pixels were not inspected. Pattern checks cannot rule out all secrets.

### Stage 32.3 - Cline and OpenRouter

- Added [Windows setup](README.md#configure-cline-with-openrouter) and restored scripts/section-source-index.ts to the lightweight copy list.
- [Manual results](docs/HISTORY.md#stage-32---cline-and-openrouter) cover digitalplain search and inspection, arczone visual matching and bonusjet and clearpacket section matches.
- Nested criteria and private source references worked in the reported results. No compatibility changes justified.
- Exact execution logs, per-model reliability, token use and discovery of all eight tools remain independently unverified.
- Documentation only. Verification limited to `git diff --check`. No runtime tests repeated.

### Stage 31 - Browsing and comparison

- The UI loads lightweight data/browse.json. The full endpoint, CLI and MCP retain container evidence.
- Preview navigation follows the filtered sort order. Card and preview selections share a three-project limit.
- See [payload measurements](docs/HISTORY.md#stage-314---lightweight-browsing-data) and [filter layouts](docs/HISTORY.md#stage-312--compact-header-and-filters).

### Stages 30.1 and 30.2 - Private source mapping

- Eight local pilots preceded validation of the user-generated full index.
- All 296 revisions and 2,446 section identities including footers matched.
- 2,378 mappings confirmed, 55 partial and 13 ambiguous. No failures or unknowns.
- HTML and styles covered 2,433 rows, scripts 504 and assets 1,984.
- All 15,409 file references and 2,468 HTML ranges passed offline checks.
- Current references enrich match_sections after ranking. Stale records are ignored.

### Stage 29 - Section matching

- match_sections ranks individual sections by purpose, layout, geometry and carousel evidence.
- Responses separate missing evidence from differences and include coverage and URLs.
- Existing project matcher weights remain unchanged.

### Stages 28.1-28.3 - Containers and responsive grids

- Eight pilot pairs were reused. The incremental backfill brought coverage to 296 projects.
- Static desktop tracks paired with interactive mobile carousels supplied 174 candidates.
- Measured slide rows corrected 157 desktop layouts across 102 projects.
- Digitalplain Features is a two-column, two-row regression case.
- Structural, container and carousel refreshes preserve corrections when evidence is current.

## Verification and limitations

- Stage 31.7 passed type checking and eight browsing tests. [Card measurements](docs/HISTORY.md#stage-317---compact-cards) covered all 296 projects.
- Thumbnails gained 18 px in width. No overflow at eight widths. Four metadata rows wrapped at 640 px.
- JSON decreased from 17.94 to 1.91 MB. Production preview passed at 1440 and 390 px.
- Chromium comparison checks covered seven widths. Physical touch and other browser engines remain open.
- Width conflicts affect 124 sections. Transforms affect both mergecraft header views.
- Fourteen mobile sections lack a unique link. Keep ambiguous layouts unchanged.
- Repeated IDs and unresolved assets limit source coverage. File checks cannot prove completeness.
- Only line-puzzle had a confirmed separate menu backdrop. logicvia remains unknown.
- Similarity calibration and template-family hypotheses remain experimental.
- Hosted workflow execution and client registrations still need independent verification.
