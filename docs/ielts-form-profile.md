# Measuring the four practice forms

The [diagnostic](../site/ielts/form-profile.mjs) describes what a learner has to read, hear and enter. The four Listening papers and eight Reading papers use the current bank. Academic and General Training share the same Listening and Speaking materials within each form.

## Scope of the comparisons

The [IELTS guide for organisations](https://ielts.org/cdn/ielts-guides/ielts-guide-for-institutions.pdf#page=15) describes a total Reading length of 2,150–2,750 words for either track. The tests here contain three Reading sections and 40 responses in 60 minutes, four Listening parts with ten responses each, two writing tasks in 60 minutes, and three speaking parts within 14 minutes. Writing prompts specify minimum responses of 150 and 250 words. These checks cover the visible format. They do not measure a live interviewer's choice of follow-up questions, the quality of distractors, or the cognitive demand of an argument. The practice Listening clock includes two final minutes to check work on screen. It does not simulate the additional answer-sheet transfer period for paper tests.

We counted features of one [public IELTS modified large-print practice set](https://ielts.org/take-a-test/booking-your-test/access-arrangements), accessed 30 December 2026. The adaptations and the use of one booklet per component limit generalisation. A tally from these booklets is a point of comparison, with no claim of a standard mix for other tests. We excluded extra time, font size and pagination from the comparison. No candidate responses, copyrighted passages or answer strings are redistributed.

| Official sample | Judgement | Selection | Short response | Source for count |
| --- | ---: | ---: | ---: | --- |
| Listening | 0 | 16 | 24 | [Answer key](https://ielts.org/cdn/ielts-access-arrangements-sample-tests/ielts-modified-large-print/ielts-listening-access-arrangement-modified-large-print-answer-key.pdf) |
| Academic Reading | 11 | 18 | 11 | [Answer key](https://ielts.org/cdn/ielts-access-arrangements-sample-tests/ielts-modified-large-print/ielts-academic-reading-access-arrangement-modified-large-print-sample-test-answer-key.pdf) |
| General Training Reading | 10 | 17 | 13 | [Answer key](https://ielts.org/cdn/ielts-access-arrangements-sample-tests/ielts-modified-large-print/ielts-general-training-reading-modified-large-print-answer-key.pdf) |

Count positions, including both positions when order is interchangeable. Judgement covers true/false and yes/no task families with a missing-information option. Selection covers choice and matching codes, including letters entered into text boxes and Roman-numeral headings. Short responses require words or numbers. For example, the Listening selection counts per part are 0, 10, 2 and 4. In the Academic key, positions 24 and 25 are short responses even though their order may vary. These families group several official task types. See the [Academic](https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test) and [General Training](https://ielts.org/take-a-test/preparation-resources/sample-test-questions/general-training-test) samples for examples.

## Reading workload

Each cell under Responses lists judgement, selection and short response counts, in that order. The difference column subtracts the corresponding reference total. A long word contains at least eight letters. Length is a reproducible description of the vocabulary on the page. Familiarity, ambiguity and conceptual complexity require additional evidence.

| Track and form | Words per section | Total | Difference | Long words | Responses |
| --- | --- | ---: | ---: | ---: | --- |
| [Academic sample](https://ielts.org/cdn/ielts-access-arrangements-sample-tests/ielts-modified-large-print/ielts-academic-reading-access-arrangement-modified-large-print-text-booklet.pdf) | 766 / 921 / 894 | 2,581 | — | 497 | 11 / 18 / 11 |
| Academic A | 772 / 881 / 870 | 2,523 | −58 | 463 | 11 / 17 / 12 |
| Academic B | 777 / 888 / 870 | 2,535 | −46 | 506 | 13 / 14 / 13 |
| Academic C | 810 / 896 / 842 | 2,548 | −33 | 410 | 11 / 18 / 11 |
| Academic D | 797 / 917 / 823 | 2,537 | −44 | 459 | 12 / 17 / 11 |
| [General Training sample](https://ielts.org/cdn/ielts-access-arrangements-sample-tests/ielts-modified-large-print/ielts-general-training-reading-modified-large-print-text-booklet.pdf) | 619 / 670 / 935 | 2,224 | — | 393 | 10 / 17 / 13 |
| General Training A | 655 / 634 / 958 | 2,247 | +23 | 311 | 10 / 12 / 18 |
| General Training B | 653 / 623 / 941 | 2,217 | −7 | 297 | 10 / 12 / 18 |
| General Training C | 623 / 628 / 966 | 2,217 | −7 | 326 | 11 / 18 / 11 |
| General Training D | 670 / 647 / 939 | 2,256 | +32 | 255 | 9 / 19 / 12 |

All eight Reading papers fit the published range. The revised Academic papers are 1.3–2.2% shorter than this reference. Their second sections run to 881–917 words against 921 in the sample. A learner preparing for longer texts should also attempt a complete, unfamiliar paper under standard timing. General Training total lengths differ from this reference by at most 32 words, while counts of long words are lower on all four forms. Matching word counts alone would leave these differences and the demand of inference questions unresolved.

### Second comparison after editing

The [IDP Academic Reading Practice Test 2](https://assets.ctfassets.net/unrdeg6se4ke/1nFcZVKRBs7l7lBCT6UEgA/408d63e51bfaa14f87b680d7659c7c7c/AC_RT_2.0_Tasks.pdf) is a different 60-minute paper. We counted 812, 783 and 748 words (2,343 in total), including 481 long words. All four revisions lie between the two examples. They contain 180–205 more words than the IDP paper. Sections 2 and 3 remain longer than in that paper. Its 15 judgement items (1–6, 18–22, 32–35), 13 selections (14–17, 23–26, 27–31) and 12 written responses (7–13, 36–40) illustrate why no single distribution is a universal target.

To reproduce, save sections from PDF pages 2–4, 7–9 and 12–14 with titles, subtitles, labels and list numbers. Remove instructions, folios and credits. Join the split compound on p. 8. Pass the three section paths in order to `node scripts/validation/profile.mjs academic-idp`.

### What changed in Academic Reading

The first edition contained 2,216, 2,215, 2,256 and 2,220 words respectively, 12.6–14.2% below the public example. The second passages were particularly short at 717–749 words. We used these observations to guide [twelve passage extensions](../site/ielts/reading-depth.mjs). The public example influenced the revisions, so the smaller difference is an editorial result. It cannot serve as independent validation.

| Form | Words added | Reasoning added across passages 1, 2 and 3 | Revised item in passage 2 |
| --- | ---: | --- | ---: |
| A | 307 | Spatial distribution, classification of call locations, interview sampling | 10 |
| B | 320 | Uneven preservation, how an error is counted, interruption patterns | 9 |
| C | 292 | Map alignment checks, physical measurement controls, conditional access | 13 |
| D | 317 | Interpreting transport records, observer effects, dependence of historical accounts | 10 |

Each revised item calls for an inference based on new context. The other 39 items per paper retain their keys. Earlier attempts use their original text and key. A learner who has seen an earlier version has prior knowledge of the new paper and should avoid using it as fresh evidence.

## Listening, Writing and Speaking

| Form | Recording time | Approx. words/minute by part | Overall words/minute | Academic Task 1 | Speaking questions by part |
| --- | --- | --- | ---: | --- | --- |
| A | 21:55 | 150 / 134 / 153 / 158 | 149 | Table | 9 / 1 / 6 |
| B | 22:13 | 174 / 144 / 152 / 145 | 153 | Table | 9 / 1 / 6 |
| C | 23:05 | 171 / 162 / 125 / 130 | 146 | Table | 9 / 1 / 6 |
| D | 21:27 | 145 / 177 / 121 / 167 | 154 | Floor plans | 8 / 1 / 5 |

Prior to the response-format revision, forms A–D had 24, 22, 23 and 24 selected answers respectively. We converted 40 choices to short responses and 11 short responses to choices across 160 positions. Every revised form has 16 selections and 24 short responses. The per-part counts still vary. Forms A–D contain 0/5/8/3, 0/4/8/4, 0/4/8/4 and 0/5/8/3 selections respectively, compared with 0/10/2/4 in the large-print example. Replacing a choice with a short response changes guessing opportunities and spelling demands. Recheck the revised questions with new candidates before reporting any effect.

The [IELTS Research Reports Online Series 2023/2](https://ielts.org/cdn/Research/investigating-effect-of-interactive-videos-on-test-takers-performance-suvorov-et-al-june-2023.pdf) identifies two retired Listening papers on p. 12. Appendix A (pp. 42–45 and 52–55) shows 14 selections for A (11–14 and 21–30) and 20 for B (11–30). We counted each position separately, including paired questions and map codes. All three comparison papers required written answers throughout Part 1. This finding informed the revised Part 1 items. The balance between selections and responses elsewhere varies even within these references.

Table 3 on p. 18 gives audio-only sample means of 32.5 (SD 4.41, n = 32) and 30.2 (SD 5.86, n = 33) on the two retired papers. These observations came from separate groups. They do not measure a within-person gap or the performance of anyone on this site's mocks. We excluded the interactive video conditions. The scores cannot support any adjustment to the app's raw marks.

Speech rates divide transcript tokens by [recording time](ielts-listening.md), including internal pauses and excluding preview and review time. The aggregate uses total words over total seconds. Speaker labels and bracketed timecodes are removed. Transcript conventions and numerical expressions make these approximate. Speaking counts use question marks, so the Part 2 count represents the follow-up after a long-turn instruction. General Training Task 1 consists of a letter with three points on all four forms. Three tables and one plan leave Academic process diagrams and some chart formats untested here.

## Reproduction

```sh
node --test tests/form-profile.test.mjs
node scripts/validation/profile.mjs
```

For an independent text count, open the two linked **text** booklets. Export the text of each section to a separate UTF-8 file in reading order. Use PDF pages 2–4, 5–8 and 9–12 for Academic, and 2–5, 6–9 and 10–14 for General Training. Combine the short texts within a section. Retain titles, internal headings, paragraph labels and numbers in running text. Remove folios, section or passage numbering, question-range instructions and blank pages. Keep hyphens within compounds. The tokenizer counts letter and digit sequences, joining internal hyphens and apostrophes. Different extraction tools can split ligatures and line breaks differently. The checker prints differences and exits unsuccessfully on a mismatch. Use private local paths and keep source texts out of Git.

```sh
node scripts/validation/profile.mjs academic /tmp/ac1.txt /tmp/ac2.txt /tmp/ac3.txt
node scripts/validation/profile.mjs general /tmp/gt1.txt /tmp/gt2.txt /tmp/gt3.txt
```

## Interpretation

Treat these values as workload indicators. Do not add or subtract bands, change marks, label a form easier, or infer a candidate's likely result from these counts. [IELTS standards fixing](https://ielts.org/organisations/ielts-for-organisations/how-we-develop-the-test) uses representative candidate groups. A local comparison needs independent candidate outcomes on the specific form version and a credible external measure, with uncertainty reported separately per skill and track.

## Interpreting a raw score

The local results page uses the [IELTS scoring tables](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) for **descriptive comparisons only**. The signed difference is the learner's raw count minus the published typical count at the selected band. Exact thresholds vary by test. The app does not interpolate, extrapolate, predict a band, or write this comparison to the progress record. It suppresses the comparison for earlier versions of revised sections.

| Skill | Published band → typical correct out of 40 |
| --- | --- |
| Listening | 5 → 16, 6 → 23, 7 → 30, 8 → 35 |
| Academic Reading | 5 → 15, 6 → 23, 7 → 30, 8 → 35 |
| General Training Reading | 4 → 15, 5 → 23, 6 → 30, 7 → 35 |

## Matched performance pilot

No public results paired any candidate's attempt at this revision with that person's performance on a reference paper. Running `node scripts/validation/paired.mjs` reports zero pairs for each of the twelve comparisons (four shared Listening papers and eight Reading papers). The [offline audit](../scripts/validation/paired.mjs) accepts a single local JSON array for a controlled study. The content site does not collect or upload learner data.

Use one identified reference paper per skill and track per study. Only use authorised, de-identified first attempts under comparable time limits. Recruit across the intended proficiency range, balance administration order, and verify identity matches and raw marks **before** anonymisation. Do not assign the same reference paper twice to one participant. Exclude any exposure to earlier versions. Supply only the fields below to `node scripts/validation/paired.mjs /path/outside/repository/pairs.json`.

| Field | Meaning |
| --- | --- |
| `participant` | Positive anonymous integer, unique per comparison. No student identifiers or contact details |
| `edition`, `form` | `profile-2026-12`, and one of `a`, `b`, `c`, `d` |
| `skill`, `track` | `listening` with `shared`, or `reading` with `academic` or `general` |
| `mock`, `reference` | The two observed raw counts, integers from 0 to 40. Never reconstruct a count from a reported band |
| `first` | Which paper was taken first, `mock` or `reference` |
| `timed`, `fresh`, `verified` | All three must be true. These are study attestations, which the code cannot independently verify |

The report gives counts and mean paired differences by order, overall mean and mean absolute difference in marks, and sample standard error of the mean paired difference for two or more independent participants. Positive values indicate higher scores here. A single order confounds practice effects with paper difficulty. A convenience sample, an apparent zero gap, or a small standard error alone cannot establish equivalence. Do not combine these groups as independent samples if participants overlap. Reserve a separate cohort to check future revisions and report subgroup uncertainty and item performance before changing any score interpretation.
