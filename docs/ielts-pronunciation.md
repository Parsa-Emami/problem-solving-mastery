# Read-aloud pronunciation practice

Choose a sentence and read it once at a natural pace. Check the recording and transcript. Try the suggested phrase or sound, then record the entire sentence again. Ask someone who cannot see the text to write down what they heard. A change of a few tenths between takes is hard to interpret.

This is a 0–10 estimate of the **overall quality of a short reading**, including articulation, fluency and prosody. It predicts the sentence-level `total` field in a separate pronunciation corpus. It has no established conversion to an IELTS band. It does not assess spontaneous answers. It does not enter Speaking, Overall or readiness calculations.

## Reading your own sentence

The twelve fixed prompts have their own reference phone sequences. You can also choose a line of **5 to 10 English words**, including a line from your Speaking transcript. Read that line again as a separate recording. A spontaneous Speaking answer does not receive this pronunciation score.

Use English letters and spaces, with straight or right curly apostrophes in contractions. Commas can separate words. A final period, question mark or exclamation point is optional. Spell out numbers. Hyphens, abbreviations containing periods, mixed scripts and unknown words are rejected. The practice screen accepts up to 140 characters. The underlying customReference API accepts up to 512 characters. The dictionary must be available locally for a custom reading. Fixed prompts still work without it.

The bundled [Carnegie Mellon Pronouncing Dictionary](https://github.com/cmusphinx/cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690) supplies 124,082 spellings after filtering. It is an American English reference and includes many names. The conversion keeps one pronunciation per spelling and removes lexical stress digits. This loses alternate readings such as the two pronunciations of *read*. Regional accents, contractions, weak forms, proper names and homographs may be misaligned. The suggested sound or word is a drill based on the selected reference. It is not proof of a mistake.

## How the estimate works

1. Match the transcript against the selected sentence in order. Withhold a score below 70% normalised word edit similarity. Transcript errors can suppress an estimate. They never deduct points. The text cannot supply an acoustic score.
2. Require 16 kHz mono samples. Check duration, clipping, signal variability, energy and reading rate. A gate may reject real speech or admit noise. These checks do not authenticate the speaker.
3. Remove leading and trailing low-energy frames. Extract 24 log mel-filter outputs every 10 ms, using 25 ms Hann windows and utterance mean subtraction. A five-layer convolutional network trained with connectionist temporal classification (CTC) predicts a blank symbol or one of 39 English phones every 40 ms. The browser uses quantised weights and a Viterbi alignment to a single reference pronunciation.
4. Combine alignment likelihoods and margins, model confidence, speech duration, internal quiet, zero crossings and spectral change in a gradient-boosted regressor. Its inputs exclude speaker identities, ages, gender, absolute gain, ASR text and human labels. The browser rounds the prediction to one decimal.
5. Use an additional word-ranking model to select a phrase for replay and independent models to estimate pronunciation accuracy, fluency and prosody. The suggested replay time is an approximate location in the recording. Even a perfect reading has a lowest-ranked word. Treat this as a replay cue. It does not establish a substitution, omission or other error. Each fixed reference also has a human-written pronunciation exercise. Custom exercises point to a word containing voiceless th or a word with a longer phone sequence. Alternative accents, reductions and connected speech can all lower support.

## Population and limitations

The corpus contains short English readings by Mandarin first-language speakers, including children. Five independent expert raters contributed scores. The 125 training speakers and 125 test speakers are disjoint. For the age breakdown below we use the supplied age in years and a threshold of 18. Neither age nor gender is given to the model. The score may still reflect accent, speaker characteristics and recording conditions. The data do not establish performance for Persian speakers, different microphones, proficient speakers near the upper end, long responses or other languages. A model trained on such data can regress towards the middle and inherit rater bias.

The acoustic evaluation supplies the reference phone sequences from the corpus. This isolates regression performance. It does not test the transcript recogniser, the transcript gate or the UI. A recogniser may be more likely to fail on precisely the readings that need feedback. Repeated utterances from the same speaker are correlated. The test recordings are not thousands of independent speakers.

## Evaluation against held-out ratings

These figures use the exported network and regression trees on all 2,500 recordings in the official test split. The target is the expert aggregate on a 0–10 scale. MAE is mean absolute error and RMSE is root mean squared error. Pearson correlation measures association, so a high value alone would not establish agreement.

| Sample | Utterances | Speakers | MAE | RMSE | Pearson r | Within 1 point |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full test split | 2,500 | 125 | 0.866 | 1.172 | 0.660 | 69.32% |
| Age 18 or older | 1,220 | 61 | 0.889 | 1.159 | 0.766 | 67.38% |
| Younger than 18 | 1,280 | 64 | 0.845 | 1.185 | 0.502 | 71.17% |
| Passed acoustic checks | 2,480 | 125 | 0.864 | 1.167 | 0.662 | 69.44% |
| Seven or eight words and passed acoustic checks | 670 | 115 | 0.820 | 1.126 | 0.729 | 73.58% |

For the custom-reference path, 2,094 of the 2,113 held-out sentences containing 5–10 words had a supported spelling and dictionary entry for every word. Of these, 2,075 passed the scoring gates, with MAE 0.839 and 69.40% within one point of the expert rating. The corpus text was supplied to the transcript guard, so this excludes recognition errors. To reproduce, pass the corpus directory as a second argument to the dictionary builder. It does not establish performance on learner-chosen text. The table uses the corpus reference phones.

The last two rows use the signal and pace checks on the trimmed recordings. They exclude the raw file duration and ASR checks. Matching the prompt length does not establish performance on the exact sentences in the app. The constant training-mean predictor (7.1812) gave MAE 1.190 and RMSE 1.552 on the full test split. The timing-only model gave MAE 0.930 and RMSE 1.276.

**Individual readings can be far off.** The exported model estimated 8.2 for reference 11 and 8.0 for reference 12. The corresponding human totals were 9 and 5. Across the 330 ratings at or below 5, the model overestimated by 1.37 points on average. Across the 460 ratings of 9 or 10, it underestimated by 1.16 points on average. After subtracting each speaker’s own mean from their ratings and predictions, the correlation fell to 0.273. Do not interpret small gains between recordings as demonstrated learning or use the model to certify a high score.

## Read-aloud detail and replay evaluation

We trained three additional [regressors](../scripts/pronunciation-detail.py) against the independent sentence fields `accuracy`, `fluency` and `prosodic` in SpeechOcean762. Each uses 120 depth-two gradient-boosted trees and the same 30 acoustic and alignment measures as the original total. The total is unchanged. The new estimates neither feed that score nor average to it. The prosody regressor learns associations with human ratings. It cannot identify individual misplaced stresses or provide a pitch trace.

The following [evaluation](../scripts/pronunciation-detail-evaluate.mjs) uses all 2,500 test readings by 125 held-out speakers. The constant comparator is the respective training mean. For a second check we reused the original total as a proxy for each subscore. The app did not previously display these subscores. All absolute errors are in points on the corpus 0–10 scale. The last column gives the 95% percentile interval for the difference in MAE from the constant comparator, resampling whole test speakers 2,000 times. It describes variation among speakers in this corpus with the model fixed.

| Target | MAE | Training mean MAE | Total proxy MAE | RMSE | Pearson r | Within-speaker r | MAE change vs constant |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Accuracy | 0.892 | 1.161 | 0.988 | 1.196 | 0.638 | 0.282 | −0.370 to −0.170 |
| Fluency | 0.758 | 1.096 | 0.957 | 1.003 | 0.712 | 0.348 | −0.439 to −0.239 |
| Prosody | 0.778 | 1.138 | 0.851 | 1.036 | 0.691 | 0.296 | −0.456 to −0.267 |

For the 2,094 test utterances with 5–10 words passing acoustic checks, respective MAEs were 0.861, 0.719 and 0.746. This subset uses corpus phones, not dictionary pronunciations. On adults the three MAEs were 0.939, 0.793 and 0.859, and on children 0.848, 0.725 and 0.700. The improvement in children's accuracy over the constant baseline was uncertain (interval −0.139 to +0.062). The low within-speaker correlations caution against interpreting short-term changes as reliable progress. Prompt 12 illustrates the risk. The model predicted accuracy 8.5, fluency 8.6 and prosody 8.3 for a reading whose expert ratings were 6, 7 and 6 respectively. A listener should review the audio.

### Locating a word for replay

A fourth regressor, trained on 15,844 word positions in 2,495 multiword training readings, estimates each word’s difference from the utterance's mean expert word-accuracy rating. The training target uses expert labels. The [22 inference features](../site/ielts/pronunciation-focus.mjs) include support from the aligned phones, reference phone count, neighbouring support, relative position, spacing of word centres, and utterance-wide acoustic statistics. Neither word names nor phone identities are features of this regressor. The underlying alignment uses the selected pronunciation. The app uses only the rank, keeping the lowest estimate as the replay location. A tie favours lower acoustic support and then the first tied position.

The earlier rule chose the lowest average log support. For the 2,499 multiword held-out readings the mean human accuracy rating at the selected location fell from 8.820 to 8.682 (speaker-bootstrap interval for the paired change −0.204 to −0.071). A lower rating at the selected location means the cue found a word more worth reviewing. This is a small gain. The chosen word often deserves full marks.

To test whether the cue finds a relatively weak word, we defined a review threshold of 5 or less out of 10 on the expert word-accuracy scale. This is an experimental diagnostic threshold. In 683 multiword test readings containing at least one such word, the new cue found one in **464** (67.94%) compared with **409** (59.88%) previously. The speaker-bootstrap interval for the paired change is +4.47 to +11.48 percentage points. This conditional hit rate does not measure the chance that any particular cue represents a mistake. The remaining 1,816 multiword readings had no such word. For the 611 eligible readings containing a weak word, the comparison was 409 against 364. Both systems propose one location even for an excellent reading. This study does not measure the precision of the timestamps.

The app also marks the onset of the longest internal energy dip when it lasts at least 0.4 seconds. The playback buttons begin about 0.6 seconds before the marked location to provide context. An energy dip can be a natural break. The practice suggestion uses a subscore difference of at least one point to prioritise an exercise, otherwise it offers a general word check. That decision rule has no diagnostic validation. No additional scores, timings or word features are saved in the notebook.

## Reproduction

The published model requires no Python or network service at inference. Training is optional. Use Node 24, Python 3.12, NumPy 2.3.5, PyTorch 2.5.1 CPU and scikit-learn 1.8.0 in an isolated environment. Download the [OpenSLR 101 archive](https://www.openslr.org/101/) to a working directory outside the repository. The SHA-256 of the archive used here is `876c34b828c2ebcc35ba2ff1ba5947d50e6b0162fc4a4af91db0942422b3bdd5`. Extract it and set `CORPUS` to the path ending in `speechocean762`. Then, from the repository root, run the following commands. Calibration overwrites the generated weights in the working tree.

```sh
FEATURES="$(mktemp -d)"
node scripts/pronunciation-extract.mjs "$CORPUS" "$FEATURES"
python scripts/pronunciation-phones.py "$FEATURES"
node scripts/pronunciation-align.mjs "$FEATURES"
python scripts/pronunciation-calibrate.py "$FEATURES"
python scripts/pronunciation-detail.py "$FEATURES" "$CORPUS"
node scripts/pronunciation-detail-evaluate.mjs "$FEATURES" "$CORPUS"
node scripts/pronunciation-evaluate.mjs "$FEATURES" "$CORPUS"
MASTERY_SPEECHOCEAN="$CORPUS" node --test tests/ielts-pronunciation.test.mjs
```

All models use only the official training partition. The regressors use in-sample alignments from the trained phone network during fitting, which can be more accurate than alignments on new speakers. All reported test alignments use disjoint speakers. The phone network stops at the 16th epoch on a 28-epoch cosine learning-rate schedule. This checkpoint was fixed for compute cost before evaluating the test recordings. The timing-only baseline uses the same regression settings with seven duration and pause features. The extraction step rejects speaker overlap. Training seeds are fixed, but different numerical libraries, hardware or kernels can change the weights and results. The offline files include derived recordings and metadata. Keep them out of releases. Only the quantised model, small regression trees and the prompts are needed in the browser.

## Rebuilding the offline dictionary

CMUdict is Copyright (C) 1993–2015 Carnegie Mellon University. The complete original [license and notices](https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/LICENSE) are embedded verbatim in the `license` field of the [bundled dictionary](../site/ielts/pronunciation-dictionary.json). The generator verifies both input digests, groups words by their first three letters and stores each remaining suffix before its encoded phone sequence. The resulting file is 1,502,354 bytes. The model uses no external dictionary service.

To rebuild, save [cmudict.dict](https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict) and [LICENSE](https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/LICENSE) together in `CMUDICT` outside the repository. Run `node scripts/pronunciation-dictionary.mjs "$CMUDICT"`. Append `"$CORPUS"` as the second directory argument to repeat the custom-reference evaluation.

## Attribution

[SpeechOcean762](https://www.openslr.org/101/) by Junbo Zhang, Zhiwen Zhang, Yongqing Wang, Zhiyong Yan, Qiong Song, Yukai Huang, Ke Li, Daniel Povey and Yujun Wang, Interspeech 2021. See the [authors’ repository and annotation guide](https://github.com/jimbozhang/speechocean762) and [paper](https://arxiv.org/abs/2104.01378). The dataset is licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

Changes include acoustic feature extraction, removal of stress digits, phone alignment, model fitting and quantisation. Prompts 11 and 12 adapt the text and phone sequences of test utterances `001570212` and `004570256` with new casing, punctuation and practice cues. Their inclusion allows end-to-end checks with the published recordings outside this repository. Neither recording was used to fit the models. No source audio or individual speaker profile is shipped with this feature. The authors have not endorsed this practice tool.

## End-to-end browser check

With the corpus unpacked under `$CORPUS`, the browser test can also verify real recognition, the acoustic model, custom words and the saved log together. It uses the two test utterances above and repeats the first with a custom reference. Run locally after installing Playwright Chromium. To avoid retaining corpus audio on failure, disable tracing.

```sh
MASTERY_SPEECHOCEAN="$CORPUS" MASTERY_ASR=1 npm run test:browser -- ielts --trace off -g 'real read-aloud'
```

Use the cache variables in the [build notes](ielts-feedback.md) to avoid refetching the model files. Without the corpus variable the regular browser suite uses silence and tests input controls independently of the downloads.
