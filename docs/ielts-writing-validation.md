# Comparing Writing feedback with examiner bands

On 30 December 2026 we ran the [Writing coach](../site/ielts/writing-feedback.mjs) against every distinct candidate response in four public IELTS booklets. The [23 cases with matched questions](../site/ielts/evidence-writing.mjs) show frequent overestimation. The local index exceeded the published band on 17 responses, matched on two and fell short on four. In W20 it returned 7 for a band 3 letter. A learner should use the feedback to guide revision and seek a qualified human assessment before making a decision about readiness.

## What the comparison measures

Each observation pairs a **single task** with its examiner band. The coach receives only the answer, task, track and prompt. No parameters or thresholds were fitted. We compare the task score before any weighting across tasks. Candidate identities across tasks are unknown. The results do not establish the accuracy of an overall Writing band or of individual criteria.

| Question source | Responses scored | Exact | Within 0.5 | Mean absolute error | Mean signed error |
| --- | ---: | ---: | ---: | ---: | ---: |
| All matched | 23/23 | 2 | 7 | 1.65 | +1.39 |
| Academic | 12/12 | 1 | 4 | 1.42 | +1.00 |
| General Training | 11/11 | 1 | 3 | 1.91 | +1.82 |
| Task 1 | 13/13 | 2 | 4 | 1.46 | +1.31 |
| Task 2 | 10/10 | 0 | 3 | 1.90 | +1.50 |
| Separate sensitivity check with reconstructed topics | 4/4 | 0 | 1 | 1.38 | +0.88 |

Track and task rows split the same 23 observations in different ways. The [agreement function](../site/ielts/validation.mjs) uses local score minus examiner band. The half-band count includes exact matches. A missing prediction would stay visible as `null` and be excluded from error calculations. No response caused an abstention in this run.

The 23 responses span bands 3–8.5 and only nine questions. Published teaching examples cluster around a few prompts. Their distribution need not reflect learners or the full range of test questions. A mean offset on these examples would be an unreliable correction for a new learner.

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
