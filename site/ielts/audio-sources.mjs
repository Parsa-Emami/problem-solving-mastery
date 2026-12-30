// Corpus, editing details and exact clip ranges are documented in docs/listening-credits.md.
const accents = 'https://wiki.librivox.org/index.php/Accents_Table'

export const sources = {
  c1: {
    reader: 'Kathy Caver', accent: 'Not documented', evidence: '',
    title: 'Isabella Beeton · The Book of Household Management, chapter 35, part 1',
    source: 'LibriSpeech dev-clean · 2078-142845 · 2, 4–8, 10–13, 17–19, 26–28',
    seconds: 198.216
  },
  c2: {
    reader: 'Brad Bush', accent: 'Not documented', evidence: '',
    title: 'Jules Verne · A Journey to the Interior of the Earth, chapter 35',
    source: 'LibriSpeech test-clean · 260-123288 · 0–15, 18–21, 24–28',
    seconds: 187.956
  },
  c3: {
    reader: 'E. Tavano', accent: 'Mild Northeastern US', evidence: accents,
    title: 'Willa Cather · Alexander’s Bridge, version 2, chapter 2',
    source: 'LibriSpeech dev-clean · 1462-170138 · 0–27',
    seconds: 176.616
  },
  c4: {
    reader: 'Brian von Dedenroth', accent: 'American English',
    evidence: 'https://bunnystudio.com/voice/voice-actor/brian-von-dedenroth-3HI0R0O/',
    title: 'John Muir · Steep Trails, Shasta Rambles and Modoc Memories',
    source: 'LibriSpeech dev-clean · 3000-15664 · 0–13, 18–25',
    seconds: 208.008
  },
  d1: {
    reader: 'Michele Fry', accent: 'General American', evidence: accents,
    title: 'Jules Verne · Twenty Thousand Leagues Under the Sea, version 3, As Master Wishes',
    source: 'LibriSpeech test-clean · 8463-294828 · 0–17, 19–34',
    seconds: 178.740
  },
  d2: {
    reader: 'Julie VW', accent: 'British English (RP with a slight Flemish accent)', evidence: accents,
    title: 'William Makepeace Thackeray · The Book of Snobs, Snobbium Gatherum',
    source: 'LibriSpeech dev-other · 2506-11278 · 0–35',
    seconds: 188.064
  },
  d3: {
    reader: 'Malone', accent: 'Midwestern US (Kansas)', evidence: accents,
    title: 'Jules Verne · The English at the North Pole, Beginning of Revolt',
    source: 'LibriSpeech dev-other · 7601-175351 · 0–27',
    seconds: 224.532
  },
  d4: {
    reader: 'David Jenkins', accent: 'Not documented', evidence: '',
    title: 'Bertrand Russell · The Analysis of Mind, Memory, part 1',
    source: 'LibriSpeech test-clean · 8230-279154 · 3–7, 9–19, 24–25, 27–29',
    seconds: 228.888
  }
}
