# Local sentence revision for IELTS practice

Choose **بازنویسی با مدل T5** below your Writing task or reviewed Speaking transcript. Select a group of up to three distinct English sentences. Each must have 3–30 words and at most 210 characters. Use a full stop or line break between sentences. **بررسی قاعده‌ای بدون دانلود** runs a small set of local grammar checks immediately. Check any suggestion against your intended meaning, especially names, dates, reported figures and tense.

The model receives only the selected sentences, one at a time. It cannot hear audio, check the question, evaluate an argument, assess pronunciation or assign a band. The Persian notes explain detectable changes using fixed rules. Neither the model nor these notes modify the answer, transcript or practice score. [Full scoring and privacy notes](ielts-feedback.md) describe the separate rubric and browser Prompt API feature.

## Runtime and provenance

- [Unbabel GEC T5-small](https://huggingface.co/Unbabel/gec-t5_small) via the [JonaWhisper INT8 ONNX release](https://huggingface.co/JonaWhisper/jonawhisper-gec-t5-small-onnx/tree/240e0e34d7638690212367d9ecfcd501c9327cc9). Both model cards identify Apache-2.0. A copy of the Apache licence ships at `ielts/asr/LICENSE-Transformers.txt`. The release uses the weights and tokenizer directly. It does not include JonaWhisper's conversion scripts.
- [Model manifest](../scripts/rewrite-assets.json) and [shared runtime manifest](../scripts/whisper-assets.json) pin every asset by SHA-256. The release build verifies the files, including cached copies. The model contributes 96,413,791 bytes. With Transformers.js 2.17.2 and the SIMD WebAssembly runtime, a cold load is roughly 108 MB before transport compression. The speech recognition weights are separate.
- The [worker](../site/ielts/rewrite-worker.mjs) uses a single CPU thread. It downloads static files from the site after opt-in. It never fetches from the model hub or submits learner text. Devices need a module worker, WebAssembly SIMD and sufficient free memory. Slow downloads, blocked assets, unsupported runtimes and a three-minute timeout lead to the rule-based fallback. Cancellation and page navigation terminate the worker. On memory-constrained devices try the offline checks first. A browser tab can close under severe memory pressure.
- The same upstream config is staged under both config filenames expected by Transformers.js. The runtime maps the tokenizer’s newer Metaspace setting to its legacy flag and checks an English round trip. The encoder and decoder keep their original bytes with the filenames the loader expects. The export lacks a decoder cache. Each greedy decoding step supplies the full generated prefix. The worker discards incomplete output, unknown tokens and inputs over 92 model tokens. The browser does not require a separate Chrome-managed model.
- The [filter](../site/ielts/rewrite-check.mjs) compares quantities in order, selected names, negation and modal verbs. It uses a word-level difference to restrict the size and type of edits. It suppresses changes limited to punctuation or capitalization in speech. Conservative filters can miss good corrections and still let a misleading preposition or tense through.

## Local verification

Run `node --test tests/ielts-rewrite.test.mjs` without a browser or model download. For neural inference, install the repository dependencies and Playwright Chromium. Build with `MASTERY_ASR=1 npm run build` and serve the versioned asset directory with `python3 -m http.server 4449 --bind 127.0.0.1 --directory dist/assets/*` from a clean build. The evaluation script expects `/ielts/rewrite-worker.mjs` directly under that server root. To use a preverified model cache, point `MASTERY_REWRITE_CACHE` at the folder containing `gec/`. Use `MASTERY_ASR_CACHE` for the runtime and speech assets.

For the optional noncommercial evaluation obtain the five files `test.src`, `test.ref0`, `test.ref1`, `test.ref2` and `test.ref3` from the pinned [JFLEG test directory](https://github.com/keisks/jfleg/tree/ee06ff806a208aba815ac45313f4e750a48330a5/test) in a separate folder. Keep LF endings. [Napoles, Sakaguchi and Tetreault (2017)](https://aclanthology.org/E17-2037/) provide the corpus under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The [original GUG work](https://aclanthology.org/P14-2029/) is by Heilman et al. (2014). No JFLEG sentences, human references or derived predictions ship in this repository.

```sh
node scripts/rewrite-evaluate.mjs http://127.0.0.1:4449/ /path/to/jfleg/test
```

Set `REWRITE_BROWSER` to an existing Chromium executable if needed. The script checks all corpus hashes, runs six targeted regression cases and processes the first 48 eligible test rows after the first 100. It prints cumulative counts after every three sentences. A crashed renderer can be reopened twice to retry the same group. Run this check separately from other memory-intensive tests. The early rows were reserved for development. The later sample was held out from development of these rules. Upstream model training overlap cannot be independently excluded. Evaluating only shorter, eligible sentences limits generalization.

## What the comparison measures

The script removes spaces before common punctuation and apostrophes. It compares each prediction with all four human revisions, using the smallest case-sensitive token edit distance. Punctuation counts as tokens. Unchanged, rejected and incomplete predictions retain the source sentence for comparison. Exact matches have zero distance to at least one reference. Closer, equal and farther compare changed outputs with the starting sentence. Distance can penalize an equally valid alternative and reward a partial repair. These counts are a diagnostic on a small writing sample, unrelated to an IELTS band or a measure of speech quality.

## Measured results

Chromium 158.0.8127.0 ran the real quantized CPU model. All six targeted regression cases yielded the expected revised sentence, including agreement, tense and the base verb after a modal. These examples had been exercised during development. They are smoke tests and should not be used to estimate accuracy.

The following figures cover **all 48 eligible held-out rows**, corresponding to the script's `Compared 48 of 48` line. Each row had four human revisions. Earlier evaluation runs stopped under memory pressure. The revised runner releases its browser context after each three-sentence batch. It completed all 48 without retries or dropped rows.

| Output | Exact matches | Left unchanged | Changed | Closer | Equal distance | Farther | Total token distance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Source sentences | 9 | 48 | 0 | 0 | 0 | 0 | 128 |
| Raw model | 17 | 9 | 39 | 27 | 4 | 8 | 89 |
| Displayed after filtering | 14 | 35 | 13 | 10 | 1 | 2 | 115 |

The filter withheld 26 changes, including 17 that were closer to a reference. Two displayed changes moved farther from all four references than the source's best match. This tradeoff is why the course never auto-applies a revision. The comparison is too small to infer a general accuracy rate.

In a separate 320 px Chromium UI check, both Writing and Speaking displayed the three expected revisions. The network log showed only same-origin static GET requests, with no model requests before opting in. The deterministic option still worked when the page was put offline.

Firefox 153.0 also ran the real model in a 320 px viewport. It changed “Many people is using the library today.” to “Many people are using the library today.” The check saw 14 same-origin GET requests without request bodies and no pre-click model activity. The offline rule option worked there too. These desktop tests with narrow viewports do not establish performance on a phone.
