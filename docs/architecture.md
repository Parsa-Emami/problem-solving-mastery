# Implementation and operations

## Browser application

A build-free ES module app keeps the GitHub Pages deployment portable. `site/data/` holds the source curriculum, calendar, baseline and published index. `site/model.mjs` owns scoring, gate eligibility, backup merging and review rules. `site/app.mjs` renders those rules and dialogs, with names and notes inserted as text. Progress never leaves the browser in normal use and exports are local JSON files.

The UI uses original implementations of a silk-style WebGL shader, a cursor spotlight, and a scroll progress indicator, following these 21st.dev references. [Silk shader](https://preview.21st.dev/%40jakob.visintin.dev/components/background) · [Spotlight bento grid](https://news.21st.dev/%40my/components/bento-grid) · [Scroll progress](https://dev.21st.dev/%40skyleen77/components/scroll-progress)

The shader pauses offscreen and while the tab is hidden. A Canvas 2D version runs when WebGL is unavailable, with a CSS gradient as the final fallback. Reduced-motion preferences disable animation and smooth movement.

## Release and deployment

The workflow validates curriculum and solution harness tests. On the default branch it checks the current local date in Asia/Tehran and publishes any missing dates, then builds the exact published revision with GitHub Pages. Scheduled publication is normally 08:17 Tehran time. The workflow can also be dispatched manually. Committing and deploying in the same workflow allows the dashboard to update even when the bot commit does not trigger a new workflow.

Release files use calendar dates as identities and are never overwritten by the publisher. The index advances monotonically. After week 24, daily transfer drills come from the same curriculum under changed constraints; the core progress denominator stays 144. Normal daily releases require no API keys. GitHub defines availability and timing for the hosted scheduler.

## Publishing changes

Update the curriculum source and run `node --test` plus `python3 -m unittest discover -s tests -p 'test_*.py'`. Keep existing curriculum IDs stable so browser backups remain valid. Add independent automated checks when adding executable solutions. Use synthetic input for writeups, benchmarks or local simulations.
