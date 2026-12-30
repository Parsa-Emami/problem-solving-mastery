# Study recommendations for technical courses

The [workspace](https://parsa-emami.github.io/problem-solving-mastery/#mastery/workspace) offers one suggested action. Expand **How to practise** for a method and time estimate. On a lesson or course outline, use **Ask for a study recommendation**. Opening a suggestion never submits an answer, changes a score, starts a timed attempt automatically or marks a lesson complete.

## How the suggestion changes

- The [course selector](../site/guide/coach-model.mjs) follows an explicit subcourse. A day on the shared engineering calendar identifies the corresponding subject. On Academy and Security overview pages, planner choices and recent activity help choose among the open subjects. A due review can take priority across subjects within that overview.
- The coach first checks for an available seven-day transfer retest or a 30-day professional follow-up in scope. The earlier date wins. Without one, it checks the native course model. Problem solving, principal engineering and interviews each keep their own review queue. An applied check due for recall or correction takes precedence over ordinary lesson work. An unfinished applied draft can take precedence over a fresh lesson. Applied exercises use the [same rules](../site/guide/retention.mjs) as the course library.
- A low rubric rating can change the method suggested for a scheduled review. For instance, 9 out of 20 for correctness prompts a different exercise from 5 out of 5 for explanation, even though 5 is the smaller number. The coach compares fractions within a single recorded attempt. It gives general guidance if the scores are missing, all equal or all at least 85% of their respective maxima. The 85% rule controls the wording only.
- The engineering courses distinguish an incorrect prediction, a missing evidence note and an independent review requirement. The Academy also respects reopened prerequisites. The DevOps workspaces separate network lessons, day records and phase checks. The security workspace uses the existing decision, evidence and policy results. In the three weekly specializations a self-rating below 80 can trigger a voluntary repeat. A rating alone cannot demonstrate independent performance.
- The coach reads the length of a study block from Weekly planner. Change it there to shorten or extend the suggested block. A long lab can span several blocks. For an assessment that requires an uninterrupted attempt, the coach shows the full reservation even when it exceeds that budget. The displayed amounts are estimates, with the weekly planner's 90-minute default when no budget is set. They do not enforce a deadline or claim that the learner is available today.

## Evidence and limitations

[Classroom research on retrieval practice](https://pubmed.ncbi.nlm.nih.gov/33683913/) and a [2025 review of distributed practice](https://www.mdpi.com/2076-328X/15/6/771) inform the use of recall, changed examples and later checks. Neither study validates the specific schedule, thresholds or recommendations in this app.

The coach applies explicit local rules to the current browser notebook. It makes no remote inference calls and displays no raw notes or answer text. The relevant site modules must be available on the device. The coach does not inspect external work, infer a global rank, verify credentials, or merge language progress with technical assessment scores. Language and IELTS practice have separate views.

## Reproduction

Run `node --test tests/course-coach.test.mjs` to exercise the [decision model](../site/guide/coach-model.mjs) and the [widget](../site/guide/coach.mjs). The tests cover all twelve technical workspaces, all forty project subjects, the ten security subcourses, ninety calendar days, dated retests and state preservation.

For a manual check, save a wrong prediction in a Node.js session. Request a suggestion for that course and confirm that it points to the open lesson. Correct the prediction and compare the suggestion before and after saving the evidence. Switch subjects and check that a delayed response from the previous subject does not replace the current one.
