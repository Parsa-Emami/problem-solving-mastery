# Principal 90 verification

## File inventory

| Area | Files |
| --- | --- |
| Data | `site/data/principal/{catalog,bridge,weeks,index}.mjs` |
| Persistence and scoring | `site/model.mjs`, `site/principal-model.mjs`, `site/browser-store.mjs` |
| User interface | `site/{app,index,styles,workbench,principal-views,principal-workbench}` |
| Native exercises | `labs/principal/` |
| Validation | `tests/principal.test.mjs`, `tests/browser/principal.spec.mjs`, `tests/test_principal_labs.py`, migrated backup roundtrip in the legacy browser suite |
| Publication | `scripts/build-site.mjs`, `scripts/verify-live-routes.mjs`, `.github/workflows/release.yml` |
| Operations | `README.md`, `docs/audit-principal-90.md`, `docs/principal-90.md`, this checklist |

## Checks

- [x] 16 JavaScript tests including v1 and v2 migration/merge, curriculum references and sequential review and capstone gates.
- [x] 5 Python tests, including deterministic synthetic cache failure policy and benchmark input equivalence.
- [x] 11 Chromium browser tests across both tracks, including budgets, hints, delayed retests, both backup schemas, draft restoration and dialog focus return.
- [x] Automated axe tags for WCAG 2.0, 2.1 and 2.2 levels A/AA on applicable routes and dialogs.
- [x] Reflow at 320, 768 and 1440 px, keyboard opening and Escape dismissal, visible focus, labeled inputs and a reduced-motion browser context.
- [x] Local build at the Pages repository base path, four hash routes for Principal 90, one direct exercise route and a 320 px RTL layout check.
- [x] SQL fixture run against embedded PostgreSQL with two actual query plans and a rollback.
- [ ] Physical assistive-technology and touch-device review. Axe and Chromium checks provide scoped evidence.
- [ ] Three consecutive successful scheduled publication checks after the Pages retry fix.
- [ ] Public Principal 90 route and exact revision confirmation after merge.

## Performance

Compressed byte counts are summed per module. The baseline uses main at `a329cf6`. The branch measurement uses the candidate after implementation. The build rejects application gzip totals above 150,000 bytes or curriculum totals above 65,000 bytes.

| Metric | Baseline | Principal 90 candidate |
| --- | ---: | ---: |
| Application JS gzip | 18,604 bytes | ~35,500 bytes |
| Curriculum JS gzip | 21,470 bytes | 41,196 bytes |
| Median local DOMContentLoaded, seven fresh Chromium contexts | 104 ms | 91 ms |

Both timing samples served versioned static assets over localhost under the repository base path with reduced motion. The medians describe this run and will vary with browser and network conditions. The larger catalog remains split into reference, weekly and bridge modules.

## Release procedure

1. From a clean checkout run `npm ci --ignore-scripts`, `npm test`, the Python unittest suite, `npm run build` and `npm run test:browser`.
2. Verify the PR checks. Confirm three consecutive successful scheduled runs for the repaired release workflow before merging the curriculum expansion.
3. On main, the workflow catches up the daily archive and binds the Pages build to the resulting revision. If the manifest and assets already match, the publication job verifies them without a repeated deployment request.
4. Verify `release.json` against the intended source and use the browser smoke step to open Workspace, Practice, Roadmap, Progress and `#exercise/PSM90-DIAG-CODING` on Pages.
5. If the build is faulty, revert the release commits on main, verify the resulting revision and let the existing release workflow publish it. Learner backups stay in the local browser. Keep the v2 backup when rolling back and restore it from a v2-capable release.

The successful [CI fixture fix](https://github.com/Parsa-Emami/problem-solving-mastery/pull/1) and [Pages retry fix](https://github.com/Parsa-Emami/problem-solving-mastery/pull/2) are tracked separately from the curriculum expansion.
