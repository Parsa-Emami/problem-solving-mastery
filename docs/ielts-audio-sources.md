# Real Part 3 recordings and score provenance

On 30 December 2026 we reviewed the [Education University of Hong Kong (EdUHK) corpus](https://corpus.eduhk.hk/english_speaking/index.php/our-ielts-speaking-corpus/) and [Part 3 index](https://corpus.eduhk.hk/english_speaking/index.php/ielts-speaking-corpus-part-3/). Of the 32 playable MP3 segments on the two pages below, we retained 24 across **two speakers**. These are partial responses. Each speaker has a published overall Speaking band. Neither source supplies a pronunciation subscore for the selected turns.

| Case | Audio and turn alignment | Evidence for the overall band |
| --- | --- | --- |
| S02 | [Set 1 audio](https://corpus.eduhk.hk/english_speaking/index.php/part-3-5-0-fluency-and-coherence/) and [EdUHK speaker 8](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=8&partid=3&categoryid=1&displayid=8). The ordered discussion covers fishing, leisure and work in Japan. | **5.0** from the second [IELTS.org examiner-labelled extract](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores). The university independently displays the same label. This is the same speaker as S02 in the text-only comparison. Count once. |
| H57 | [Set 11 audio](https://corpus.eduhk.hk/english_speaking/index.php/part-3-7-0-pronunciation/) and [EdUHK speaker 57](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=57&partid=3&categoryid=1&displayid=57). The sequence covers housing, public services and employment. | **7.0** from the [official IELTS China example archived on 15 July 2015](https://web.archive.org/web/20150715031806/http://www.chinaielts.org:80/guide/band_descriptors_speaking/part/53662.shtml). The university transcript page identifies the same source video and reports the same overall band. |

### How we verified H57

The original IELTS China link on the EdUHK transcript page now redirects to a general scoring guide. Its 2015 archive identifies the example as a Chinese candidate receiving Band 7 in Speaking, shown in Part 3. The archived page and the university transcript embed the same iQIYI video. We checked both public player identifiers in the HTML. The values for `tvid` and `videoid` on the archived page match `tvId` and `vid` on the university page, respectively, with values `345101100` and `fe8779bfb3f1972d5a7df0701cc448a1`. The [9 December 2024 archive](https://web.archive.org/web/20241209070637/http://www.chinaielts.org/guide/band_descriptors_speaking/part/53662.shtml) retains the same official band in the heading after a player change.

This establishes a second official overall label for an interview extract. The analysed audio comes from the university's edited MP3s. We matched those segments to the university transcript by listening. We did not obtain a full interview, individual examiner marks or the original video stream.

## Scope and selection

We listened through both recordings and compared the turns with the published text in order. We excluded turns with substantial examiner overlap, unpaired fragments or unclear boundaries. The language in the published transcriptions occasionally differs from the speech. There are still brief interviewer acknowledgements, natural pauses, restarts and some background noise. The clips do not isolate individual voices perfectly.

- S02 uses the original IELTS.org candidate text for turns 1, 2, 4, 6–11 and 14. The second answer begins two words into the official turn. The university and IELTS split later turns differently. The [script](../scripts/validation/eduhk.py) uses reviewed, zero-based ranges over the official transcription and corresponding examiner prompts. The result is 330 whitespace tokens in approximately 164.84 seconds.
- H57 uses EdUHK transcript turns 1, 2, 4–8, 10, 13, 14 and 16–19. The extractor excludes the inline annotations in braces and keeps the rest of the published text, including its imperfections. This gives 311 whitespace tokens in approximately 110.00 seconds.

FFmpeg decodes each source to 16 kHz mono 16-bit PCM. We concatenate the selected response windows in order with no inserted silence or speed adjustments. This removes examiner questions and turn-taking time, which affects timing metrics. A score based on the result is a diagnostic for an edited extract. It cannot establish agreement for full interviews, validate pronunciation against an examiner or measure speech recognition accuracy. These examples are unsuitable for setting band thresholds.

## Reproduction with locally authorised copies

Keep local copies outside the checkout. The repository contains no redistributed EdUHK speech, candidate transcripts or examiner commentary.

1. Save the source HTML from the official IELTS page and both university transcript links. Use `8.html` and `57.html` for the EdUHK pages. Save the linked 15 July 2015 IELTS China HTML snapshot as `53662.html` in the same directory.
2. In the same private directory as the two university HTML files, retain the following original MP3 resources linked by the university players. Preserve filenames and bytes. The order is significant.
   - Set 1 uses `5-N.mp3` for N = 1, 2, 4, 5, 6, 8, 9, 10, 11, 14.
   - Set 11 uses `7-41-NN.mp3` for NN = 01, 02, 04, 05, 06, 07, 10, 13, 14, 16, 17, 18, 19. Insert `8.mp3` after 07. That is the original filename for turn 8.
3. With Python 3 and FFmpeg available, run the command below from the repository root. No network request is made. The code verifies the ordered clip hashes, selected text, part and label before producing any output.

```sh
python3 scripts/validation/eduhk.py /private/ielts.html /private/eduhk
```

The command creates or replaces local `S02.wav`, `H57.wav` and `paired.json`. Each JSON row contains the matching `id`, `candidate`, `prompt`, `part` and `reference`. Send only the reviewed candidate text, prompt, part and corresponding audio measurements into the scorer. Reserve the label for comparison. Using the entire official transcript with these partial clips would distort the speech rate. If any inputs change, recheck the source and timing before refreshing the recorded fingerprints. Remove temporary media and text after use.

## Separate EdUHK Part 2 practice sample

These eight recordings are university-labelled practice data. We could not establish an independent examiner record or a pronunciation subscore for these speakers. The reported bands describe the speaker, while the local diagnostic covers a single long turn. Do not pool these cases with S02 to estimate agreement with an IELTS examiner.

Among 12 local corpus pages with a timed Part 2 student recording, speakers 7, 22 and 31 had overlapping dialogue in the student turn. For speaker 54 the MP3 labelled as a long answer actually contains examiner instructions and preparation time. We excluded all four before scoring. These exclusions limit the sample to the available, usable recordings. Repeated topics and uneven coverage of bands further limit generalisation.

The [practice preparation script](../scripts/validation/eduhk_practice.py) selects the longest student turn by transcript word count and verifies its media filename, text, band and audio bytes against the reviewed snapshot. It uses only preceding examiner questions for the prompt. Inline annotations in braces are stripped from the text. Pronounced hesitations may be absent in these transcriptions. Noise, accent and microphone differences can affect the measurements. Listening checks at the beginning, middle and end verified the speaker turn against each selected transcript. The original P20 ending included a brief examiner interjection. We cut the clip at 116 seconds and removed the corresponding unfinished fragment from the text. No speed changes were made.

| Corpus page | University band | Local HTML | Linked recording | Seconds used |
| --- | ---: | --- | --- | ---: |
| [P05](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=5&partid=2&categoryid=1&displayid=5) | 5 | `5.html` | `5.0-M-S1-P2-S2.mp3` | 119.85 |
| [P06](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=6&partid=2&categoryid=1&displayid=6) | 5 | `6.html` | `5.0-M-S4-P2-S3.mp3` | 110.91 |
| [P20](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=20&partid=2&categoryid=1&displayid=20) | 5.5 | `20.html` | `5.5-M-S16-P2-S3.mp3` | 116.00 |
| [P45](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=45&partid=2&categoryid=1&displayid=45) | 6.5 | `45.html` | `6.5_S45_M01_P2_S2.mp3` | 126.56 |
| [P53](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=53&partid=2&categoryid=1&displayid=53) | 7 | `53.html` | `7.0_S53_M01_P2_S2.mp3` | 80.62 |
| [P62](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=62&partid=2&categoryid=1&displayid=62) | 7.5 | `62.html` | `7.5_S63_HKM01_P2_S2.mp3` | 107.00 |
| [P67](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=67&partid=2&categoryid=1&displayid=67) | 8 | `67.html` | `8.0_S67_HKM01_P2_S2.mp3` | 109.23 |
| [P68](https://lml-elearning.eduhk.hk/englishspeechcorpus/ViewTaskPart.aspx?id=68&partid=2&categoryid=1&displayid=68) | 8 | `68.html` | `8.0_S68_HKM02_P2_S2.mp3` | 153.62 |

To reproduce, keep the eight source pages and their linked original MP3s in a **separate** private directory using the filenames in the table. The basenames sometimes contain a different historical ID. Use the association in the HTML. The following command writes or replaces `paired.json` and eight 16 kHz mono WAV files in that directory. The format matches the Part 3 preparation above. No caller should provide the label, source page, filename or speaker ID to a scorer.

```sh
python3 scripts/validation/eduhk_practice.py /private/eduhk-practice
```
