# Implementation and operations

## Browser application

A dependency-free ES module app keeps the GitHub Pages runtime portable. A small Node build writes all static assets to a content-versioned path. `site/data/` holds the source curriculum, calendar, baseline and published index. `site/model.mjs` owns scoring, gate eligibility, backup merging and review rules. `site/app.mjs` coordinates the active view. `site/curriculum-router.mjs` resolves routes and loads Principal, DevOps and Interview views and catalogs when opened. The build derives a small exercise index from the catalogs so stored progress can still be validated before the full training content loads. `site/workbench.mjs` handles exercise and evidence forms, `site/progress-backup.mjs` handles portable backups, and `site/browser-store.mjs` persists progress and merges updates across tabs. All user-entered notes are rendered as text. Progress never leaves the browser in normal use and exports are local JSON files.

The UI uses original implementations of a silk-style WebGL shader, a cursor spotlight, and a scroll progress indicator, following these 21st.dev references. [Silk shader](https://preview.21st.dev/%40jakob.visintin.dev/components/background) · [Spotlight bento grid](https://news.21st.dev/%40my/components/bento-grid) · [Scroll progress](https://dev.21st.dev/%40skyleen77/components/scroll-progress)

The shader pauses offscreen and while the tab is hidden. A Canvas 2D version runs when WebGL is unavailable, with a CSS gradient as the final fallback. Reduced-motion preferences disable animation and smooth movement.

The DevOps catalog is lazy-loaded; only its bounded evidence schema is eager. The DevOps state is additive in v2 backups and does not change the existing tracks’ IDs or settings. Gates count only while their prerequisite days and gate evidence remain complete.

## Weekly planning and offline use

The planner normalizes two curriculum choices, days, mode, time budget and start date in a bounded version 2 extension. It reads evidence without writing completion. Timed assessments remain intact. Weekly results use the latest plan, while first-choice case records use the earliest valid timestamp. Case feedback and confidence are separate from portfolio evidence. Older backups start with an empty case log.

The build uses Node and the Python standard library. The offline workbook is derived from the same course objects used by the browser. The lab archive includes only allowlisted repository files. Scheduled interview benchmarks and calibration questions remain in the interactive application. Study guides and individual specializations load on demand, each with a separate compressed size limit.

Offline support is opt-in. A service worker scoped to the project directory precaches the versioned bundle and shell, then confirms that the shell points at the same asset directory. It uses the network first for navigation and the daily feed and the cache first for immutable files. It ignores third-party URLs and unrelated requests. Upgrades rotate only matching project caches. Clearing site data can remove progress and the offline copy. Export JSON first. The hosting origin and localhost have separate browser stores.

## Release and deployment

The workflow validates curriculum and solution harness tests. On the default branch it checks the current local date in Asia/Tehran and publishes any missing dates, publishes from the verified commit when it is still current and deploys the resulting revision to GitHub Pages. The final job checks the live revision manifest and key assets. Scheduled publication is normally 08:17 Tehran time. The workflow can also be dispatched manually. Committing and deploying in the same workflow allows the dashboard to update even when the bot commit does not trigger a new workflow.

Release files use calendar dates as identities and are never overwritten by the publisher. The index advances monotonically. After week 24, daily transfer drills come from the same curriculum under changed constraints; the core progress denominator stays 144. Normal daily releases require no API keys. GitHub defines availability and timing for the hosted scheduler.

## Publishing changes

Update the curriculum source and run `npm test`, `npm run test:browser` and `python3 -m unittest discover -s tests -p 'test_*.py'`. Keep existing curriculum IDs stable so browser backups remain valid. Add independent automated checks when adding executable solutions. Use synthetic input for writeups, benchmarks or local simulations.

The runtime is served with a same-origin Content Security Policy. The variable Manrope and Space Grotesk fonts are self-hosted. Their licenses are included alongside the font files.

## Order API practicum

The shared fixtures and grading functions in `site/data/appsec/` run in the browser and Node 24. They have a separate 22,000-byte compressed budget. Only the small settings validator is needed during backup ingestion. Weeks store first and latest choices, with separate review marks in week eight. The report recomputes scores from current fixtures instead of trusting imported totals. Notes and recall history survive upgrades. The planner can surface missing labs without discarding either.

The offline kit includes the CLI, an editable student file, and the isolated HTTP and SQLite rehearsal. The CLI imports learner code only in explicit `--mine` mode. The service only runs fixed scenarios against a temporary loopback listener using the reference policies. See the [lab guide](../labs/appsec/README.md) for scope and limitations.

## Security and DevOps exercises

The Security tab reuses the curriculum panel and loads its catalog when requested. A small course index in `site/field-state.mjs` validates course IDs before the content loads. `site/data/field/` has its own 48,000-byte compressed content budget. The same source data feeds the planner, lesson views, workbook and local calculator. The build includes the starter and its tests through the archive allowlist.

The additive version 2 field stores a bounded answer history per known case. Each distinct selection keeps its earliest timestamp. A retry preserves the first selection, and the latest evidence note wins independently on backup merge. Never reorder rows or reuse an ID for an incompatible question without migrating masks. A correct selection plus a completed note of at least 30 characters marks a security week recorded. DevOps case checks are separate from day and gate evidence. Notes and scores are self-reported.
