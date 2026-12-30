# Archive of earlier IELTS listening recordings

These files support historical results and the audio check. See [the current four papers and their sources](ielts-listening.md).

Forms C and D use eight human narrators. Each track contains one reader, including when the text quotes several characters. The passages are edited audiobook excerpts covering stories, instructions, observations and a lecture. Some transitions are abrupt because the recordings contain selected sentences from longer chapters. The questions test what the narrator says. Historical descriptions and advice should be understood in their original context.

These are independent listening exercises. The recordings have a different structure and less running time than an official IELTS test. The totals are 12 minutes 51 seconds of speech for C and 13 minutes 40 seconds for D, excluding time for reading and answering questions.

## Attribution and licence

The recordings and transcripts are adapted from the [LibriSpeech ASR corpus on OpenSLR](https://www.openslr.org/12/), © 2014 Vassil Panayotov, licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The original readers contributed to [LibriVox](https://librivox.org/). The authors, readers, corpus contributors and IELTS partners have no role in scoring or endorsing these exercises.

Corpus reference — Vassil Panayotov, Guoguo Chen, Daniel Povey and Sanjeev Khudanpur, *LibriSpeech: An ASR corpus based on public domain audio books*, ICASSP 2015.

The recordings and transcripts retain their CC BY 4.0 attribution when redistributed with this project. The course joins selected utterances in corpus order and encodes them as mono MP3 at 16 kHz and 40 kbps. C1, C2 and D1 also use FFmpeg loudness normalisation with the filter `loudnorm=I=-19:TP=-2:LRA=9`. The transcripts restore punctuation, paragraph breaks, capitalisation and hyphenation. No voice was synthesised or cloned for these eight files. The chapter links below lead to the original audiobook catalogues. The exact source material for the excerpts is in the corpus archives.

| File | Narrator | Work and excerpt | Corpus subset | Reader and chapter | Included utterances |
| --- | --- | --- | --- | --- | --- |
| c1.mp3 | Kathy Caver | Isabella Beeton, [The Book of Household Management](https://librivox.org/the-book-of-household-management-by-isabella-beeton/), chapter 35, part 1 | dev-clean | 2078-142845 | 2, 4–8, 10–13, 17–19, 26–28 |
| c2.mp3 | Brad Bush | Jules Verne, [A Journey to the Interior of the Earth](https://librivox.org/a-journey-to-the-interior-of-the-earth-by-jules-verne/), chapter 35 | test-clean | 260-123288 | 0–15, 18–21, 24–28 |
| c3.mp3 | E. Tavano | Willa Cather, [Alexander’s Bridge](https://librivox.org/alexanders-bridge-by-willa-cather-version2/), version 2, chapter 2 | dev-clean | 1462-170138 | 0–27 |
| c4.mp3 | Brian von Dedenroth | John Muir, [Steep Trails](https://librivox.org/steep-trails-by-john-muir/), Shasta Rambles and Modoc Memories | dev-clean | 3000-15664 | 0–13, 18–25 |
| d1.mp3 | Michele Fry | Jules Verne, [Twenty Thousand Leagues Under the Sea](https://librivox.org/twenty-thousand-leagues-under-the-sea-by-jules-verne-2/), version 3, translated by F. P. Walter, As Master Wishes | test-clean | 8463-294828 | 0–17, 19–34 |
| d2.mp3 | Julie VW | William Makepeace Thackeray, [The Book of Snobs](https://librivox.org/the-book-of-snobs-by-william-makepeace-thackeray/), Snobbium Gatherum | dev-other | 2506-11278 | 0–35 |
| d3.mp3 | Malone | Jules Verne, [The English at the North Pole](https://librivox.org/the-adventures-of-captain-hatteras-part-1-the-english-at-the-north-pole-by-jules-verne/), Beginning of Revolt | dev-other | 7601-175351 | 0–27 |
| d4.mp3 | David Jenkins | Bertrand Russell, [The Analysis of Mind](https://librivox.org/the-analysis-of-mind-by-bertrand-russell/), Memory, part 1 | test-clean | 8230-279154 | 3–7, 9–19, 24–25, 27–29 |

## How to trace a recording

The three OpenSLR archives are [dev-clean](https://www.openslr.org/resources/12/dev-clean.tar.gz), [test-clean](https://www.openslr.org/resources/12/test-clean.tar.gz) and [dev-other](https://www.openslr.org/resources/12/dev-other.tar.gz). Each range includes both endpoints. For example, utterance 2 of C1 is `LibriSpeech/dev-clean/2078/142845/2078-142845-0002.flac`. Its text is the line with the same ID in `2078-142845.trans.txt` alongside the audio. The archives include `SPEAKERS.TXT`, `CHAPTERS.TXT` and `LICENSE.TXT`.

## Accent descriptions

The [LibriVox volunteer accent table](https://wiki.librivox.org/index.php/Accents_Table) identifies E. Tavano (bublsort, 1462) as having a mild Northeastern US accent, Michele Fry (msfry, 8463) as General American, Julie VW (Julila, 2506) as British English with Received Pronunciation and a slight Flemish accent, and Malone (bropops4, 7601) as Midwestern US from Kansas. Brian von Dedenroth’s [voice profile](https://bunnystudio.com/voice/voice-actor/brian-von-dedenroth-3HI0R0O/) lists American English. These labels describe the readers and may vary in individual performances. For the three other readers the course displays “Not documented” because no specific accent source was established.
