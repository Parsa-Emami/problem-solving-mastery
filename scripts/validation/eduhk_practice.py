"""Prepare university-labelled Part 2 practice turns locally, never examiner controls."""
import hashlib
import html
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

# Audited allowlist. The three overlaps (7, 22, 31) and the clip of an
# examiner giving instructions instead of the listed response (54) are out.
# The number before ".html" identifies the corpus page, not its media basename.
SOURCE = {
    5: "5.0-M-S1-P2-S2.mp3",
    6: "5.0-M-S4-P2-S3.mp3",
    20: "5.5-M-S16-P2-S3.mp3",
    45: "6.5_S45_M01_P2_S2.mp3",
    53: "7.0_S53_M01_P2_S2.mp3",
    62: "7.5_S63_HKM01_P2_S2.mp3",
    67: "8.0_S67_HKM01_P2_S2.mp3",
    68: "8.0_S68_HKM02_P2_S2.mp3",
}

# SHA-256 over each MP3 digest followed by its canonical aligned JSON.
MATCHES = {
    "P05": "1d12adf0bd9e9121506a0649c510f5a6ad18d75645d0bad5c964fdcafb36f8f5",
    "P06": "978148d4e5c1b125a20135024570890f6f6b2f39b06b9249149d3b24174f3eb7",
    "P20": "7ed83bafd7bdc1bd16349951893c1d0918fe2e51f4ddc3497a9bc8f1775c9505",
    "P45": "41232454638b6a974a1927cc3073779e585bb67a9ffa2b2307158a0c4fd90c24",
    "P53": "2f5452171b14aeefbbccc85557f224cbac2a0f85c0712cb2e50996e9253ebae8",
    "P62": "25e72aadca3e7ed7a99abc925d6da4361d6fb67a2f5c1180722f367cb2b2b083",
    "P67": "13a277d6f34b4c89425d6e013cec905e5043d0cf8b983ea4d0c8ff3e9143234c",
    "P68": "c5b6c4bb1a4197f8c2836ca80dbb698a5a9fb117a903b7759f013ef2dd29ab6a",
}
RATE = 16000
TURN = re.compile(
    r'<b>([SE])</b>\s*:((?:(?!<b>)[\s\S])*?)'
    r'<audio controls=""><source src="\./audio/record/([^"]*\.mp3)"'
)


def clean(fragment):
    text = html.unescape(re.sub(r"<[^>]*>", " ", fragment))
    text = " ".join(re.sub(r"\{[^}]*\}", "", text).split())
    if "{" in text or "}" in text:
        raise ValueError("Unpaired transcript annotation")
    return text


def prepare(root, speaker):
    page = (root / f"{speaker}.html").read_text(encoding="utf8")
    info = clean(page.split("lblPersonalInfo", 1)[1].split("</span>", 1)[0])
    if f"Speaker : {speaker} " not in info or not info.endswith("Session: Part 2"):
        raise ValueError("Unexpected university speaker or part")
    band = float(re.search(r"IELTS Speaking Score : (\d+(?:\.5)?) ", info)[1])
    body = page.split("lblDisplayConversation", 1)[1].split("lblFeature", 1)[0]
    turns = [(role, clean(text), name) for role, text, name in TURN.findall(body)]
    position = max((i for i, t in enumerate(turns) if t[0] == "S"),
                   key=lambda i: len(turns[i][1].split()))
    _, candidate, name = turns[position]
    prompt = " ".join(text for role, text, _ in turns[:position] if role == "E")
    if not prompt or not candidate or name != SOURCE[speaker]:
        raise ValueError("Review the candidate media link and prompt")
    if speaker == 20:
        # The final fragment overlaps an unannotated examiner interjection.
        # Use the sentence boundary before the restart and crop the audio below.
        candidate = candidate.rsplit(", I, I, if,", 1)[0]
    row = dict(id=f"P{speaker:02}", part=2, reference=band, candidate=candidate, prompt=prompt)
    digest = hashlib.sha256((root / name).read_bytes()).digest()
    return row, hashlib.sha256(digest + json.dumps(row, sort_keys=True).encode()).hexdigest()


def render(root):
    aligned = [prepare(root, speaker) for speaker in SOURCE]
    if {row["id"]: digest for row, digest in aligned} != MATCHES:
        raise ValueError("Review changed practice source before scoring")
    data = []
    for speaker, name in SOURCE.items():
        audio = subprocess.check_output([
            "ffmpeg", "-nostdin", "-v", "error", "-f", "mp3", "-i", str(root / name),
            "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"
        ])
        if speaker == 20:
            audio = audio[:116 * RATE * 2]
        if not 60 * RATE * 2 <= len(audio) <= 180 * RATE * 2:
            raise ValueError("Unexpected decoded turn duration")
        data.append(audio)
    for (row, _), pcm in zip(aligned, data):
        with wave.open(str(root / (row["id"] + ".wav")), "wb") as wav:
            wav.setparams((1, 2, RATE, 0, "NONE", ""))
            wav.writeframes(pcm)
            print(row["id"], len(row["candidate"].split()), "tokens", wav.getnframes() / RATE, "seconds")
    (root / "paired.json").write_text(json.dumps([row for row, _ in aligned]), encoding="utf8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 eduhk_practice.py private-practice-directory")
    render(Path(sys.argv[1]).resolve())
