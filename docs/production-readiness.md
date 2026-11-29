# Production verification

Mastery Lab is a static training application for an individual learner. Its public release includes the curriculum, the daily archive and the interface. A learner’s work stays in browser storage. A portable JSON backup carries work between browsers. Gate and mastery results use learner-provided evidence and peer review where the assessment calls for it.

| Area | Checks |
| --- | --- |
| Training curriculum | 24 weeks, 16 practical gates, 144 core sessions, 24 recovery sessions, 30 baseline prompts, 24 weekly reviews, 6 monthly checks and 12 mock interview slots |
| Study workflow | Deep links, search and filters, draft and timebox restoration, prerequisite validation, rubric anchors and retained hint usage |
| Progress integrity | Version-1 backups, newest-record merge, archived review evidence, independent attempt rules, final panel eligibility and prevention of multiple overdue credits on one day |
| Accessibility | Automated WCAG A/AA checks across key views and the exercise dialog, 320 px reflow, keyboard dismissal and focus return, reduced motion and semantic progress controls |
| Runtime | Self-hosted fonts, no runtime package dependencies, same-origin resource policy, text-only notes and a Markdown fallback |
| Release | JavaScript and Python tests, browser checks on the built app, automatic date catch-up, archived item preservation, versioned assets and live revision verification |

## Release verification

1. Run `npm test`, `python3 -m unittest discover -s tests` and `npm run test:browser`.
2. Inspect the verify, publish and Pages jobs for the target revision. The last step requests the public manifest, app, stylesheet and daily index.
3. Check Workspace, a baseline deep link, Practice filters and Progress using a clean browser profile.
4. Release incidents are visible in Actions. A manual dispatch rechecks the current main revision and restores missing daily dates. To reverse a defective application change, revert its commit on main and let the standard workflow publish the corrected revision.

Scheduled workflow delivery follows GitHub's timing. Calendar preview keeps the current exercise readable while its archived release is pending. The final result is an internal training score. See [assessment protocols](../assessments/README.md) for the evidence expected at each checkpoint.
