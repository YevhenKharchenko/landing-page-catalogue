# Landing Page Catalogue — Agent instructions

## Start here

- Read PROGRESS.md at task start for current state, limitations and proposed work.
- Inspect only relevant files and documentation before editing. Preserve existing user work.
- Search large files by topic and read only matching sections. Use README.md for usage, configuration and schemas. Consult docs/HISTORY.md only for relevant decisions or verification evidence.
- Read [docs/DISCOVERY.md](docs/DISCOVERY.md) only for repository discovery, classification, overrides, add/remove or synchronization tasks.
- Never dump large generated JSON into context. Use scripts to extract the fields, counts or examples needed.
- Reuse verified results, previous investigations and existing utilities where applicable.
- Implement only the requested scope. Avoid unrelated refactoring and speculative abstractions.
- For bulk extraction, indexing and backfills, provide PowerShell commands for the user to run unless explicitly instructed otherwise.

## Architecture and retrieval

- Keep the public catalogue lightweight. Humans browse and compare sites in the static UI. Agents use the read-only catalogue MCP server first for search, inspection and matching.
- Keep shared types, validation, classification and filtering in core/. Separate ingestion in scripts/ from the CLI, MCP tools and frontend in src/.
- Use match_design for ordered page structure and match_visual_family for visual patterns such as menus, headers and footers. Use the same design profile for both.
- Evaluate implementation compatibility independently with match_implementation and an indexed seed project. Keep rankings separate. Never compare scores across modes or infer code compatibility from visual fit.
- Use match_sections for individual sections. Attach current source references only after ranking. Missing or stale mappings must not affect matches.
- Keep offline indexes and discovery reports private, outside public assets and the browser bundle. Only implementation matching requires revision-matched fingerprints. Section source mappings are optional.
- Use Vite, vanilla TypeScript, HTML and CSS for the UI, Node.js and TypeScript for scripts and CLI, JSON for persistence and native filtering and sorting.
- Use npm only. Keep dependencies minimal and the tracked lockfile current. Use GitHub REST (Octokit when needed), Playwright for screenshots and GitHub Actions for sync and Pages deployment.
- Do not introduce React, a database, backend, paid AI API, vector store or additional MCP server without an explicit request.

## Safety and data integrity

- Treat source repositories as read-only. Catalogue operations must never create, modify or delete them.
- Do not commit, push, deploy, change GitHub settings or modify source repositories unless explicitly requested.
- Keep credentialed API calls in scripts or CI. Use least-privilege credentials via environment variables. Never commit secrets or ship tokens to the frontend.
- Keep public/data/catalogue.json stable, typed, versioned, documented and usable independently of the UI. Retain full owner/name, repository and deployed URLs, creation date, indexed revision, indexing status and existing evidence.
- Use real source data only. Empty states are valid. Keep fixtures in tests/ and out of indexed projects. Use null or unknown for unavailable facts. Ask if required information is missing.
- Sync incrementally by revision and stage status. Check version and deployment URL where relevant. Distinguish completed unknown observations from pending work. Preserve valid records and evidence on failure.
- Keep manual overrides in catalogue.config.json separate from generated data. They take precedence and must survive syncs.

## Frontend

- Preserve responsive search, filters, sorting, repository and website links, and comparison.
- Use optimized thumbnails, lazy loading and on-demand previews. Avoid bulk loading full-size screenshots or embedding hundreds of live sites.
- Support the GitHub Pages repository subpath. Never hardcode the account or deployment URL.

## Verification and handoff

- Add focused tests for affected behavior, including validation, filtering, classification and overrides where applicable.
- Documentation only — run git diff --check.
- Small isolated changes — run relevant tests and applicable checks.
- UI changes — run relevant browser tests and check representative responsive widths.
- Shared logic, schema changes or major milestones — run the full test suite, type checking and production build.
- Rerun failed checks after corrections. Avoid repeating successful checks unaffected by changes.
- Update README.md only when documented usage, configuration, architecture or user-facing behavior changes.
- After each development stage, update PROGRESS.md (about 100–150 lines) with work completed, decisions, verification, limitations and next steps. Label unconfirmed plans as proposed. Append detailed reports and retired milestones to docs/HISTORY.md, preserving evidence.
- Keep completion reports concise. State changes, checks performed and their results, checks skipped, relevant limitations and next steps. Never claim unrun checks passed.
