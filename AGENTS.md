# Landing Page Catalogue — Agent Instructions

## Purpose

Build a lightweight, public catalogue of approximately 300 existing landing pages from a GitHub account containing both relevant and unrelated repositories. Humans must be able to browse and compare websites; coding agents must be able to search structured data and identify reusable base projects without cloning every repository.

The catalogue is read-only with respect to source repositories. Adding or removing a catalogue entry must never create, modify or delete the source repository.

## Stack

- Vite, vanilla TypeScript, HTML and CSS for the frontend.
- Node.js and TypeScript for scripts and CLI; npm only.
- JSON for persistent data. Start with native filtering and sorting.
- GitHub REST API (Octokit when needed); Playwright for screenshots.
- GitHub Actions and GitHub Pages for synchronization and static deployment.
- Do not introduce React, a database, backend, paid AI API, vector store or MCP server unless explicitly requested.

## Architecture

Keep ingestion, shared search/filter logic, CLI and frontend separate. Suggested paths:

- `src/`: frontend and UI.
- `core/`: shared types, validation, search and classification.
- `scripts/`: discovery, synchronization and screenshot generation.
- `public/data/catalogue.json`: generated, machine-readable catalogue.
- `public/screenshots/`: generated previews (when implemented).
- `catalogue.config.json`: user-maintained source account and rules.
- `tests/`: tests and isolated fixtures.

Keep the catalogue's data schema stable, documented and usable independently of the UI. Use typed records and a schema version. Identify repositories by full owner/name and retain repository URL, deployed URL, creation date, last indexed revision and indexing status. Add fields for screenshots, layouts and reusable features when implemented. Use null/unknown for unavailable facts; do not fabricate metadata.

## Repository discovery and management

- Source account is configurable; do not guess its identity.
- All target projects are public and deployed on GitHub Pages. Other repositories may also be deployed.
- Fetch all repository pages; use creation date as a prioritization signal, not an arbitrary hard cutoff.
- Use GitHub Pages status, file trees, HTML entry points and legal files/links to classify candidates. Legal pages may be HTML, PDF, mixed, missing or use different paths/names. Do not require identical filenames or both legal files.
- Classify as accepted, rejected or needs review; preserve evidence and reasons for uncertain decisions.
- Resolve deployed URLs from reliable metadata or verify inferred URLs; do not assume every deployment follows the default URL pattern.
- Persist manual include/exclude overrides in configuration, separate from generated data. Overrides take precedence over automatic classification and survive syncs. Explicit add/remove operations must be idempotent.
- Make the CLI support discover/sync/add/remove as the features are implemented. Document commands and provide machine-readable JSON output for search and inspection when added.
- Design synchronization to be incremental, based on source revision and indexing status. Handle API pagination, rate limits and partial failures. Never erase existing valid entries merely because a request failed.
- Do not clone or build hundreds of repositories by default. Use API metadata and deployed pages first.

## Frontend and deployment

- Prioritize a fast, simple, responsive visual catalogue: searchable grid, filters, sorting, repository and website links, and later comparison.
- Do not load full-size screenshots or embed hundreds of live websites at once. Use optimized thumbnails, lazy loading and on-demand previews.
- Build must work under the GitHub Pages repository subpath, not only at the domain root. Do not hardcode the account or deployment URL.
- Keep API calls requiring credentials in scripts or CI; never ship tokens to the frontend.
- Use least-privilege credentials and environment variables; never commit secrets.

## Development rules

- Implement only the requested stage. Prefer small, maintainable changes over speculative features.
- Inspect the repository before changing files. Preserve existing user work.
- Keep dependencies minimal and commit the npm lockfile.
- Use real source data only. Empty states are valid; test fixtures belong in tests and must not masquerade as indexed projects.
- Add focused tests for data validation, filtering, classification and override behavior as applicable.
- Run available tests, type checking and production build before reporting completion. Do not claim commands succeeded unless actually run.
- Update README with setup, commands, configuration and limitations.
- After each development stage, update `PROGRESS.md` with completed work, key technical decisions, verification results, known limitations and the next planned stage. Keep it concise and label unconfirmed plans as proposed.
- Do not commit, push, deploy, change GitHub settings or modify source repositories unless explicitly requested.
- If necessary information is missing, report it and ask rather than inventing data. Summarize changes, checks, limitations and next steps.
