# Five additional examiner-marked Writing tasks

These five handwritten responses form a separate check on three prompts. Four are Academic essays. One is a General Training letter. Each has a published examiner band and a matching question. Candidate text and examiner comments stay in the private replay directory.

## Source map

| Cases | Response pages and private files | Prompt |
| --- | --- | --- |
| X01–X02 | [IDP Academic sample scripts](https://assets.ctfassets.net/unrdeg6se4ke/7psERw70IzWShx61vqpBM8/232a251bfe8224e45abe7e51af904f81/ieltsacademicwritingsamplescript.pdf#page=6) pp. 6 and 7–8, `essay6.txt` and `essay7.txt` | Task 2A, car ownership, [IDP Academic questions](https://assets.ctfassets.net/unrdeg6se4ke/4MiHkWZVFTwdpGDEvaDBPn/2a46211869870a9950601c93c67a9597/IELTS-Academic-Writing.pdf#page=3) p. 3 |
| X03–X04 | Same Academic scripts booklet pp. 9–10 and 11–12, `essay9.txt` and `essay11.txt` | Task 2B, nuclear technology, [Cambridge English classroom activity](https://www.cambridgeenglish.org/Images/ielts-academic-writing-task-2-activity.pdf#page=15) p. 15 |
| X05 | [IDP IELTS Masterclass 2022](https://assets.ctfassets.net/unrdeg6se4ke/1h6XtKiH9rNU3FnJsGzpKE/79ed122be2406af7d14027ee263274d2/IELTS_Masterclass_pack_2022.pdf#page=13) p. 13, `letter13.txt` | Task 1, public transport, same PDF p. 10. Both pages credit Official IELTS Practice Materials 2007. |

We checked topics and responses against the [original 27](ielts-writing-validation.md). Task numbers repeat across editions, so they cannot identify questions on their own. We excluded repeated Academic Task 1 material, counted the car essays only once across IDP publications and skipped the model letter on p. 11. The parser also rejects repeated answers within this set after removing punctuation, spaces and case distinctions.

## Private replay

1. Create a directory outside the repository. Save the Academic scripts as `academic-scripts.pdf`, the IDP Academic questions as `cars.pdf` and the Masterclass pack as `masterclass.pdf`.
2. Copy just the topic from Cambridge p. 15 into `nuclear.txt`, starting after the topic instruction and ending at the question mark. Use UTF-8. The parser normalises whitespace before checking its digest.
3. Transcribe each scan into the file listed above. Use one line per paragraph. Retain candidate titles, spelling, grammar and punctuation. Omit deleted words, page marks, identifying signatures, score labels and examiner comments. Join continuations across pages. Handwriting and paragraph boundaries can be ambiguous.
4. Use Node and Poppler with `DIR` set to the private directory. This check prints only the case identifiers.

   ```sh
   node --input-type=module -e 'import {extra} from "./scripts/validation/writing-extra.mjs"; console.log(extra(process.argv[1]).map(row=>row.id))' "$DIR"
   ```

The [reader](../scripts/validation/writing-extra.mjs) verifies PDF digests, extracts the question and examiner band separately and checks script headings. Pass only the answer, prompt, track and task to the scorer. We checked all five against the development set for overlapping prompts and responses. No retained training row crossed the overlap thresholds. We first scored these tasks after freezing the model. Retain this snapshot as a regression check for future versions.

```sh
node scripts/validation/extra-check.mjs "$DIR"
MASTERY_WRITING_EXTRA="$DIR" node --test tests/writing-validation.test.mjs
```

| Case | Examiner band | Previous | New | Signed difference |
| --- | ---: | ---: | ---: | ---: |
| X01 | 5 | 8 | 6 | +1 |
| X02 | 6 | 8.5 | 6 | 0 |
| X03 | 5 | 7.5 | 5 | 0 |
| X04 | 7 | 8 | 6 | −1 |
| X05 | 6.5 | 8.5 | 6 | −0.5 |

Both systems returned 5/5 estimates. MAE fell from 2.20 to 0.50. Three of five new estimates were within half a point. The target requires strictly less than 0.50.

## Interpretation

These are historical teaching examples in a narrow band range. The same question occurs twice for each essay topic. Candidate identities across tasks are unknown. One band of error on one script shifts the five-case mean absolute error by 0.20. Report individual errors and coverage alongside the mean. The sample cannot establish population accuracy, criterion-level agreement, accuracy on Academic Task 1 or the accuracy of a complete Writing band.
