# Project progress

## Completed stages

1. **Foundation.** Vite and vanilla TypeScript serve a searchable grid from versioned JSON. Relative paths support GitHub Pages subpaths.
2. **Discovery.** Octokit paginated all 358 public repositories. Discovery reports stay separate from the public catalogue. GitHub Pages was enabled on 331 repositories.
3. **Classification and management.** Inspected all 331 deployed trees without errors. Cached source and page evidence yielded 296 accepted, 35 rejected (including 10 manual exclusions) and 0 awaiting review. Add/remove commands persist overrides in `catalogue.config.json` and leave source repositories untouched.
4. **Screenshot pilot.** Playwright and Sharp generated desktop, mobile, open-menu and thumbnail WebPs for five projects. Captures run sequentially, retry failures and preserve previous images. The grid lazy-loads thumbnails and links to full-size views.

## Verification and limitations

- All 18 tests, TypeScript checks and the production build passed. Browser checks verified lazy loading and full-size links under a repository subpath.
- The pilot produced 20 images totaling 4.51 MB in 61 seconds. All five menus opened. Unusual controls, delayed content and very tall pages may still cause failures.
- Review found no evidence for adding two more projects to reach the expected 298. The catalogue remains at 296.

## Proposed next stage

After approval, capture the remaining 291 projects, review failures and spot-check image quality. The five-project sample suggests about 267 MB of WebPs for the full catalogue.
