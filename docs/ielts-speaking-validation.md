# Speaking evidence from examiner-labelled extracts

On 30 December 2026 the [IELTS score-setting resource](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores) contained 12 Speaking extracts with transcripts, band labels and examiner commentary. We included every transcript in publication order. S01 and S05 are Part 2. The remaining ten are Part 3. Labels range from 5 to 9.

## What could be checked

The [Speaking scorer](../site/ielts/speaking-feedback.mjs) processed the official transcriptions of the candidates' turns. The extraction keeps false starts, repetitions and continuations, passes the examiner turns separately as prompts and excludes the commentary. The scorer never receives the band label. The [reduced records](../site/ielts/evidence-speaking.mjs) preserve the published band and both text-based coaching indicators. No parameter was fitted.

The official source supplies embedded videos. We had no authorised candidate-only audio files for these extracts. No durations were inferred from transcripts. The scorer withheld fluency and the combined score on all 12. Pronunciation also stays unscored. A different read-aloud corpus cannot fill this gap. There are **zero paired combined scores** and no Speaking band error or agreement estimate.

The numeric labels describe Speaking performance. The samples omit other parts of the interview and have no separate numeric vocabulary or grammar labels. The [IELTS scoring description](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) covers four criteria. The app's local index uses only three. A transcript can also miss audible hesitation and repair. Treat the following as checks of how the indicators behave across the supplied examples.

| Indicator | Range | Higher on higher-band extract | Tied | Lower on higher-band extract |
| --- | --- | ---: | ---: | ---: |
| Vocabulary | 7–8 | 29 | 23 | 10 |
| Grammar | 6.5–7.5 | 30 | 21 | 11 |

These are 62 unordered pairs with different published bands, drawn from 12 extracts. The same extract contributes to multiple pairs. The comparison provides no criterion-specific accuracy, independent sample size of 62 or basis for individual predictions. Both indicators span only one point over this set. Use them to choose what to review with a listener.

## Structural sensitivity

With the recorded transcript held fixed, the local formula allows at most 8.5 for fluency before deductions. An optimistic upper bound is the mean of this maximum and the two observed text indicators, rounded to the nearest half point. This bound omits penalties, so the attainable index may be lower. It is never supplied to the app as an observation.

| Extract | Published Speaking band | Optimistic upper bound on local index |
| --- | ---: | ---: |
| S10 | 8 | 7.5 |
| S11 | 8.5 | 8 |
| S12 | 9 | 8 |

These are all extracts where the bound falls below the label. Even perfect fluency under this rule would leave a mismatch. This limits the interpretation of the index. A complete study would pair authorised three-part audio with independent examiner ratings on the same performances, reserve speakers for evaluation before fitting, and report coverage and uncertainty by band.

## Reproduction

From the project root, save the linked IELTS.org HTML page outside the repository for local analysis. Use Node.js 24 and Python 3. No extra Python packages are required. The script itself makes no network requests. It checks a digest over the ordered bands, part identifiers and extracted text to detect changes. A mismatch requires another source review.

```sh
export MASTERY_SPEAKING_HTML=/path/to/private/ielts-score-setting.html
node scripts/validation/speaking.mjs "$MASTERY_SPEAKING_HTML"
node --test tests/speaking-validation.test.mjs
```

Without the environment variable, the tests use the reduced rows and a small synthetic parsing fixture. With it, they rerun the actual comparisons and verify all rows. Raw transcripts, videos and names are excluded from the repository.

For a separate follow-up run, the command also accepts a second argument, a private directory containing authorised candidate-only WAV files named S01.wav through S12.wav. Confirm each identity and extract manually before running. Include the same candidate turns in order and keep natural within-turn pauses. Exclude the examiner and other speech. FFmpeg decodes the input to mono 16 kHz and the app measures it before scoring. Missing files retain null scores. A filename does not verify the speaker, rights or correct segmentation. Clip comparisons would still cover excerpts, with the limitations above.
