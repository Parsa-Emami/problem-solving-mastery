# Speaking evidence from examiner-labelled extracts

On 30 December 2026 the [IELTS score-setting resource](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores) contained 12 Speaking extracts with transcripts, band labels and examiner commentary. We included every transcript in publication order. S01 and S05 are Part 2. The remaining ten are Part 3. Labels range from 5 to 9.

## Audio with published overall bands

We matched 24 edited response windows from two speakers using the [audio provenance checks](ielts-audio-sources.md). We ran the same local audio analysis and part-level scorer used in the browser with the reviewed transcript of the selected words. The input excludes the band. The table compares each excerpt with the published overall band for the speaker. These are different units of assessment.

| Extract | Speech used | Official overall | Previous index | Current index | Difference |
| --- | ---: | ---: | ---: | ---: | ---: |
| S02, IELTS.org | 165 s | 5 | 6.5 | 6.5 | +1.5 |
| H57, IELTS China | 110 s | 7 | 7.5 | 7.5 | +0.5 |

Neither index improved for these speakers. The mean absolute difference is 1.0 for the two excerpts. They cannot establish accuracy for whole interviews, fluency or pronunciation. S02 overlaps the transcript-only study. Editing out examiner turns changes timing. The [read-aloud models](ielts-pronunciation.md) have separate targets and training data.

We also examined eight university-labelled Part 2 turns while developing the revised fluency, lexical and grammatical checks. MAE against those speaker labels fell from 0.8125 to 0.5625 and the within-half count rose from 4 to 6. P62 and P68 got worse. These development cases have no independently verified examiner ratings. The [recorded results](../site/ielts/evidence-audio.mjs) separate them from both official speakers. The study uses reviewed transcripts, so it does not measure end-to-end transcription error.

After preparing the two private directories as described in the audio notes, replay all ten recordings.

```sh
node scripts/validation/audio.mjs "$PART3" "$PART2"
MASTERY_EDUHK="$PART3" MASTERY_EDUHK_PRACTICE="$PART2" node --test tests/ielts-speech.test.mjs
```

## Text-only comparison

The [Speaking scorer](../site/ielts/speaking-feedback.mjs) processed the official transcriptions of the candidates' turns. The extraction keeps false starts, repetitions and continuations, passes the examiner turns separately as prompts and excludes the commentary. The scorer never receives the band label. The [reduced records](../site/ielts/evidence-speaking.mjs) preserve the published band and both text-based coaching indicators. No parameter was fitted.

This check deliberately used no audio. The selected speech for S02 above covers only part of that transcript. No durations were inferred. The scorer withheld fluency, pronunciation and the combined score on all 12.

The numeric labels describe Speaking performance. The samples omit other parts of the interview and have no separate numeric vocabulary or grammar labels. The [IELTS scoring description](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) covers four criteria. The app's local index uses only three. A transcript can also miss audible hesitation and repair. Treat the following as checks of how the indicators behave across the supplied examples.

| Indicator | Range | Higher on higher-band extract | Tied | Lower on higher-band extract |
| --- | --- | ---: | ---: | ---: |
| Vocabulary | 6.5–8 | 40 | 13 | 9 |
| Grammar | 5.5–8.5 | 40 | 9 | 13 |

These are 62 unordered pairs with different published bands, drawn from 12 extracts. The same extract contributes to multiple pairs. The comparison provides no criterion-specific accuracy, independent sample size of 62 or basis for individual predictions. Previously vocabulary had 29 concordant pairs, 23 ties and 10 reversals. Grammar had 30 concordant pairs, 21 ties and 11 reversals. Both comparisons now show more concordant pairs. Grammar also has two more reversals. Use them to choose what to review with a listener.

## Structural sensitivity

With the recorded transcript held fixed, the local formula allows at most 8.5 for fluency before deductions. An optimistic upper bound is the mean of this maximum and the two observed text indicators, rounded to the nearest half point. This bound omits penalties, so the attainable index may be lower. It is never supplied to the app as an observation.

| Extract | Published Speaking band | Optimistic upper bound on local index |
| --- | ---: | ---: |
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
