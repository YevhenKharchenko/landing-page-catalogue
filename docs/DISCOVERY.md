# Repository discovery and management

Catalogue operations are read-only with respect to source repositories. Adding or removing an entry must never create, modify or delete a repository.

## Discovery and classification

- Source account is configurable; do not guess its identity.
- All target projects are public and deployed on GitHub Pages. Other repositories may also be deployed.
- Fetch all repository pages; use creation date as a prioritization signal, not an arbitrary hard cutoff.
- Use GitHub Pages status, file trees, HTML entry points and legal files/links to classify candidates. Legal pages may be HTML, PDF, mixed, missing or use different paths/names. Do not require identical filenames or both legal files.
- Classify as accepted, rejected or needs review; preserve evidence and reasons for uncertain decisions.
- Resolve deployed URLs from reliable metadata or verify inferred URLs; do not assume every deployment follows the default URL pattern.

## Overrides and synchronization

- Persist manual include/exclude overrides in configuration, separate from generated data. Overrides take precedence over automatic classification and survive syncs. Explicit add/remove operations must be idempotent.
- Preserve CLI discover/sync/add/remove commands and machine-readable JSON output for search and inspection. Document command changes in README.md.
- Design synchronization to be incremental, based on source revision and indexing status. Handle API pagination, rate limits and partial failures. Never erase existing valid entries merely because a request failed.
- Do not clone or build hundreds of repositories by default. Use API metadata and deployed pages first.
