# Landing Page Catalogue

Page Index is a static catalogue built with Vite and vanilla TypeScript. Search matches any part of a repository's full name, ignoring case and surrounding whitespace. The grid links to each repository and to its website when available.

## Local setup

Use Node.js 24.12 or newer and npm. Run these commands from the project root and open the local URL printed by Vite.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm test` | Run Node's test runner against the schemas and search logic |
| `npm run build` | Create the production site in `dist/` |
| `npm run preview` | Serve the latest build locally |

## Configuration

`catalogue.config.json` is user-maintained and stays outside the public site. Version 1 requires `schemaVersion: 1`, a `sourceAccount` (GitHub account name or `null` while unset), and two arrays, `include` and `exclude`. Use full `owner/name` strings. A name may appear only once across both lists, ignoring case.

These lists reserve manual overrides for future discovery. Changing configuration has no effect on the current grid. No credentials are needed.

## Catalogue format

The site reads `public/data/catalogue.json` at runtime. The file starts with `schemaVersion: 1` and an empty `projects` array. Each project requires all fields below. Use JSON `null` for unavailable nullable values.

| Field | Version 1 value |
| --- | --- |
| `fullName` | Unique GitHub `owner/name`, compared case-insensitively |
| `repositoryUrl` | Canonical `https://github.com/{owner}/{name}` URL |
| `deployedUrl` | Verified HTTP or HTTPS website URL without credentials, or null |
| `createdAt` | UTC creation timestamp with seconds and a trailing Z, or null |
| `lastIndexedRevision` | Nonempty source revision string or null |
| `indexingStatus` | `unknown`, `pending`, `indexed`, or `failed` |

`core/catalogue.ts` defines the types, runtime validators and search function. The frontend in `src/` shows a load error if the catalogue fails validation. Test fixtures stay in `tests/`.

## GitHub Pages

Vite uses a relative base so the contents of `dist/` can be hosted at the domain root or a repository subpath. Keep the directory structure intact and serve over HTTP or HTTPS. The public JSON is available at `./data/catalogue.json` relative to the site entry page.

This stage has no deployment workflow, discovery, synchronization, CLI, screenshot generation, MCP or AI integration. The directories `scripts/` and `public/screenshots/` are placeholders. The catalogue remains empty until real records are supplied.
