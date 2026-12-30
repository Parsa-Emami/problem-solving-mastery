# Comparing Writing feedback with examiner bands

On 30 December 2026 we replayed both versions on the same transcriptions of 23 tasks with matched questions. Mean absolute error (MAE) fell from 1.63 to 0.83. We then scored [five additional tasks](ielts-writing-extra.md) from three different questions after freezing the estimator. MAE on these five fell from 2.20 to exactly 0.50. **Neither group met the target below 0.50.**

## What the comparison measures

Each observation pairs one answer with its published task band. The [scorer](../site/ielts/writing-feedback.mjs) receives only answer, task, track and question. We assess individual tasks before weighting. These results cannot establish accuracy for a complete Writing test, individual criteria or a future learner. We used the original comparison to examine model behaviour, so only the five new examples served as a fresh check here.

| Group | Scored | Exact | Within 0.5 | MAE | Mean signed error |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous rules on the 23 matched responses | 23/23 | 3 | 8 | 1.63 | +1.41 |
| New model on the same responses | 23/23 | 6 | 12 | 0.83 | −0.48 |
| Academic | 12/12 | 1 | 6 | 0.92 | −0.50 |
| General Training | 11/11 | 5 | 6 | 0.73 | −0.45 |
| Task 1 | 13/13 | 2 | 7 | 0.85 | −0.23 |
| Task 2 | 10/10 | 4 | 5 | 0.80 | −0.80 |
| Five fresh responses | 5/5 | 2 | 3 | 0.50 | −0.10 |
| All matched, descriptive only | 28/28 | 8 | 15 | 0.77 | −0.41 |
| Separate sensitivity check with reconstructed topics | 4/4 | 0 | 1 | 0.88 | −0.13 |

Track and task rows split the original 23 in different ways. The [comparison](../site/ielts/validation.mjs) uses local score minus examiner band. The half-band count includes exact matches. A missing prediction remains visible and counts against coverage. We exclude it from errors. The [observations](../site/ielts/evidence-writing.mjs) include the prior rules and every new result. The previous release recorded 1.65 on an earlier manual transcription. On the new readings the old scores for W10, W16, W17, W18 and W22 changed by half a point.

The original 23 span bands 3–8.5 across nine questions. The new model overscored five, underscored twelve and matched six. It missed three high-band scripts by two points. It tends to compress extremes. A uniform adjustment risks worsening an individual estimate. Multiple responses share prompts and the published examples may differ from everyday learner submissions. We do not know which tasks share a writer.

## Training and checks

The [development archive](https://www.kaggle.com/datasets/mazlumi/ielts-writing-scored-essays-dataset) provides weak labels. We cannot independently establish the marker credentials or author identities. No essay, examiner comment, quotation or prompt identifier is stored in the estimator.

- We verified the ZIP digest and restricted training to the first 1,284 alternating reports and essays. The appended block contains commentary and even verdicts inside some answers. Removing two more flagged entries left 1,282. After exact and near-duplicate screening 1,124 remained. The screen treats at least 65% shared sequences of six tokens in a shorter response as duplication.
- We withheld possible overlaps with the original 27 using six-word answer sequences and three-word sequences from the first line of each prompt. We excluded overlap above 15% and 45% respectively relative to the smaller set. This conservative filter also rejects shared boilerplate. It cannot rule out every paraphrase. The separate five-case audit aborts on overlap without changing training membership.
- The final 786 examples comprise 223 Academic reports and 563 essays. **There were no General Training letters in training.** Letters rely on transfer from reports, with separate rule-based feedback about register and requested points.
- Five-fold development validation kept 173 clusters of related questions intact. Normalised prompts sharing a trigram Jaccard similarity of at least 0.5 are connected. Authors could not be grouped. We examined ridge, Huber and linear support vector regression, boosted trees and equal blends. Selection considered both ordinary MAE and mean MAE across half-band bins, pooling sparse tails at 4.5 and 8. The final blend of boosted trees and linear support vector regression downweights common labels within each training fold. It uses [47 features](../site/ielts/writing-features.mjs) including punctuation, repetition, sentence length variation, lexical diversity and spelling signals from a compact CMUdict filter. Membership can produce false positives and missing words may be valid.
- Rounded, out-of-fold estimates on the development labels gave MAE 0.657, mean error −0.039 and 502/786 within half a point. This model selection result excludes production abstentions and evidence ceilings. The official replays above exercise the full task scorer. The four rubric checks remain diagnostic. There are no independently validated criterion predictions.
- We also tried measuring how confidently the local T5 editor reproduced up to five sentences spaced across each response. Adding five token-level reconstruction summaries to a tree-only model improved development MAE from 0.667 to 0.642, but left MAE on the original 23 unchanged at 0.848. We kept T5 optional for sentence editing. A separate linear adjustment of the blended scores held out one of the nine prompts at a time. It left the 23-case MAE at 0.826, so the release applies no adjustment.

To regenerate the checked-in model, prepare the full replay directory below and the [extra directory](ielts-writing-extra.md). Use the original ZIP locally. We used NumPy 2.3.5, scikit-learn 1.8.0 and Node 24. These commands overwrite the two generated modules. The application only downloads the local scoring assets when displaying Writing results.

```sh
node scripts/validation/writing-lexicon.mjs
OPENBLAS_NUM_THREADS=1 MASTERY_WRITING_EXTRA="$EXTRA" python3 scripts/validation/train-writing.py "$ZIP" "$DIR"
git diff --exit-code -- site/ielts/writing-estimator.mjs site/ielts/writing-lexicon.mjs
```

## Source selection and input uncertainty

| Cases | Private filename | Source | Treatment |
| --- | --- | --- | --- |
| W01–W04 | `acd.pdf` | [Academic computer sample responses](https://ielts.org/cdn/computer-delivered-sample-tests-academic-writing/ielts-academic-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments.pdf), pp. 2–5 | Separate sensitivity check |
| W05–W06 | `gtd.pdf` | [GT computer sample responses](https://cdn.ielts.org/computer-delivered-sample-tests-general-training-writing/ielts-general-training-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments.pdf), pp. 2–3 | Matched to GT questions 1A and 2A |
| W07–W18 | `ac.pdf` | [Academic paper booklet](https://ielts.org/cdn/Sample-tests/ielts-academic-writing-sample-tasks-2023.pdf), pp. 9–26 | All 12 handwritten responses |
| W19–W27 | `gt.pdf` | [GT paper booklet](https://ielts.org/cdn/Sample-tests/ielts-general-training-writing-sample-tasks-2023.pdf), pp. 9–15 and 18–24 | Nine additional handwritten responses |

The GT paper booklet also contains the same two scripts as W05 and W06 on pages 8 and 16–17. We checked their identities and kept the digital versions once. The digital labels identify text available in the PDF. They do not establish how the original candidate sat the test.

- **Matched questions.** We extracted question text from Academic pages 3–7 and GT pages 3–6. For Academic Task 1 we represented the two graphs and the process diagram in the coach’s table format. Values are our estimates from the printed charts, with selected time points on the line graph. Rounding and the table representation may affect numeric matching and the usefulness of process feedback.
- **Approximate questions.** The Academic computer response booklet omits the original questions. For W01–W04 the evaluator uses two short topic restatements. It supplies no inferred chart values. These rows have `approximate: true` and are excluded from every primary statistic.
- **Text extraction.** The evaluator reads the examiner’s numeric label from the comment heading, separately from the answer. It restores digital paragraph boundaries, removes page and task headings, and substitutes a neutral token for signatures. Other spelling and grammar remain as published.
- **Handwriting.** We read 21 responses from the scans and marked them `manual: true`. Transcription involves judgement about handwriting, punctuation, crossed-out words and paragraph boundaries. Ambiguity was especially apparent on GT pages 10, 11 and 20. Independent transcriptions may yield different scores. No second-rater transcription agreement was measured.

## Offline replay

Use a private directory **outside the repository**. The [evaluation script](../scripts/validation/writing.mjs) makes no network requests. It verifies each PDF’s SHA-256 before using Poppler’s `pdftotext -layout`. The recorded run used Node 24.24.0 and Poppler 25.03.0. A different PDF edition or text layout requires a fresh review of boundaries, prompt mapping and labels.

1. Save the three linked PDFs `acd.pdf`, `gtd.pdf` and `gt.pdf` in that directory. Set `DIR` to its absolute path. Replay the six text-layer cases and verify them against the snapshot.

   ```sh
   node scripts/validation/writing.mjs "$DIR"
   MASTERY_WRITING_DIR="$DIR" node --test tests/writing-validation.test.mjs
   ```

2. For a full comparison add `ac.pdf`. Privately transcribe each handwritten answer into a UTF-8 file named after its booklet and first page. Use one paragraph per line and join any continuation on the next page. Preserve errors, omit crossed-out material and examiner notes, and anonymise names and signatures.

   | Booklet | Files |
   | --- | --- |
   | Academic | `ac9.txt`, `ac10.txt`, `ac11.txt`, `ac12.txt`, `ac13.txt`, `ac14.txt`, `ac16.txt`, `ac18.txt`, `ac19.txt`, `ac21.txt`, `ac23.txt`, `ac25.txt` |
   | General Training | `gt9.txt`, `gt10.txt`, `gt11.txt`, `gt12.txt`, `gt14.txt`, `gt18.txt`, `gt20.txt`, `gt21.txt`, `gt23.txt` |

   ```sh
   node scripts/validation/writing.mjs "$DIR" --manual
   MASTERY_WRITING_DIR="$DIR" MASTERY_WRITING_MANUAL=1 node --test tests/writing-validation.test.mjs
   ```

The full test checks every row. If a new transcription produces a discrepancy, review the original scan and document the difference. The repository contains only the reduced observations and evaluator. It does not distribute PDFs, candidate text or private transcriptions.
